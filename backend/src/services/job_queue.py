"""
Redis-based job queue for DataTrack document processing.

This service manages the job queue for processing documents through the AI pipeline.
Jobs are stored in Redis and picked up by worker processes.
"""

import json
import asyncio
import logging
from typing import Dict, Any, Optional, List
from datetime import datetime, timedelta
from uuid import uuid4

import redis.asyncio as redis
from pydantic import BaseModel

from ..config.settings import get_settings
from ..services.supabase_service import get_supabase_service

logger = logging.getLogger(__name__)

class JobStatus:
    """Job status constants."""
    PENDING = "PENDING"
    RUNNING = "RUNNING"
    SUCCESS = "SUCCESS"
    FAILED = "FAILED"
    RETRY = "RETRY"
    DLQ = "DLQ"  # Dead Letter Queue - permanent failure

class JobType:
    """Job type constants."""
    DOCUMENT_PROCESSING = "DOCUMENT_PROCESSING"
    OCR_ONLY = "OCR_ONLY"
    REPROCESS = "REPROCESS"

class Job(BaseModel):
    """Job model for queue processing."""
    id: str
    document_id: str
    job_type: str
    status: str
    payload: Dict[str, Any]
    created_at: datetime
    started_at: Optional[datetime] = None
    finished_at: Optional[datetime] = None
    worker_id: Optional[str] = None
    error_message: Optional[str] = None
    retry_count: int = 0
    max_retries: int = 3

class JobQueueService:
    """
    Redis-based job queue service.

    Features:
    - Job enqueue/dequeue with Redis lists
    - Job status tracking in database
    - Retry mechanism for failed jobs
    - Worker heartbeat and timeout handling
    """

    def __init__(self):
        self.settings = get_settings()
        self.redis_client: Optional[redis.Redis] = None
        self.supabase = get_supabase_service()

        # Queue names
        self.pending_queue = "jobs:pending"
        self.processing_set = "jobs:processing"
        self.failed_queue = "jobs:failed"
        self.retry_queue = "jobs:retry"
        self.dlq_queue = "jobs:dlq"  # Dead Letter Queue

        # Job timeout (30 minutes)
        self.job_timeout = 1800

        # Retry settings
        self.max_retries = 3
        self.base_retry_delay = 60  # Start with 1 minute
        self.max_retry_delay = 600  # Max 10 minutes

    async def connect(self) -> bool:
        """Connect to Redis."""
        try:
            if self.redis_client is None:
                self.redis_client = redis.from_url(
                    self.settings.REDIS_URL,
                    encoding="utf-8",
                    decode_responses=True,
                    socket_connect_timeout=5,
                    socket_timeout=5
                )

            # Test connection
            await self.redis_client.ping()
            logger.info("✅ Connected to Redis job queue")
            return True

        except Exception as e:
            logger.error(f"❌ Failed to connect to Redis: {e}")
            return False

    async def disconnect(self):
        """Disconnect from Redis."""
        if self.redis_client:
            await self.redis_client.close()
            self.redis_client = None

    async def enqueue_job(
        self,
        document_id: str,
        job_type: str = JobType.DOCUMENT_PROCESSING,
        payload: Optional[Dict[str, Any]] = None,
        priority: int = 5
    ) -> str:
        """
        Enqueue a new job for processing.

        Args:
            document_id: Document UUID
            job_type: Type of job to process
            payload: Additional job data
            priority: Job priority (1-10, higher = more important)

        Returns:
            Job ID
        """
        # TEMP_SYNC: Skip Redis operations if queue disabled
        from ..config.settings import get_settings
        settings = get_settings()
        if not settings.is_queue_enabled:
            from uuid import uuid4
            return f"disabled-{uuid4()}"

        try:
            # Connect if needed
            if not await self.connect():
                raise Exception("Failed to connect to Redis")

            job_id = str(uuid4())
            job = Job(
                id=job_id,
                document_id=document_id,
                job_type=job_type,
                status=JobStatus.PENDING,
                payload=payload or {},
                created_at=datetime.utcnow()
            )

            # Store job in database
            await self._create_job_record(job)

            # Add to Redis queue
            job_data = {
                "job_id": job_id,
                "document_id": document_id,
                "job_type": job_type,
                "priority": priority,
                "enqueued_at": datetime.utcnow().isoformat(),
                "payload": payload or {}
            }

            # Use priority queue (higher priority = lower score)
            queue_score = 10 - priority
            await self.redis_client.zadd(
                self.pending_queue,
                {json.dumps(job_data): queue_score}
            )

            logger.info(f"📋 Enqueued job {job_id} for document {document_id}")
            return job_id

        except Exception as e:
            logger.error(f"❌ Failed to enqueue job: {e}")
            raise

    async def dequeue_job(self, worker_id: str) -> Optional[Job]:
        """
        Dequeue the highest priority job for processing.

        Args:
            worker_id: Unique worker identifier

        Returns:
            Job or None if no jobs available
        """
        try:
            if not await self.connect():
                return None

            # Get highest priority job (lowest score)
            result = await self.redis_client.zrange(
                self.pending_queue, 0, 0, withscores=True
            )

            if not result:
                return None

            job_data_str, score = result[0]
            job_data = json.loads(job_data_str)
            job_id = job_data["job_id"]

            # Remove from pending queue atomically
            removed = await self.redis_client.zrem(self.pending_queue, job_data_str)
            if not removed:
                # Job was taken by another worker
                return None

            # Add to processing set with timeout
            processing_data = {
                **job_data,
                "worker_id": worker_id,
                "started_at": datetime.utcnow().isoformat()
            }

            await self.redis_client.zadd(
                self.processing_set,
                {json.dumps(processing_data): datetime.utcnow().timestamp()}
            )

            # Update job in database
            await self._update_job_status(
                job_id,
                JobStatus.RUNNING,
                worker_id=worker_id,
                started_at=datetime.utcnow()
            )

            # Load full job from database
            job = await self._get_job_record(job_id)
            logger.info(f"🔄 Dequeued job {job_id} by worker {worker_id}")
            return job

        except Exception as e:
            logger.error(f"❌ Failed to dequeue job: {e}")
            return None

    async def complete_job(self, job_id: str, results: Optional[Dict[str, Any]] = None):
        """Mark job as completed successfully."""
        try:
            await self._remove_from_processing(job_id)
            await self._update_job_status(
                job_id,
                JobStatus.SUCCESS,
                finished_at=datetime.utcnow(),
                results=results
            )
            logger.info(f"✅ Completed job {job_id}")

        except Exception as e:
            logger.error(f"❌ Failed to complete job {job_id}: {e}")

    async def fail_job(self, job_id: str, error_message: str, retry: bool = True, fatal: bool = False):
        """Mark job as failed and optionally retry or move to DLQ."""
        try:
            await self._remove_from_processing(job_id)

            job = await self._get_job_record(job_id)
            if not job:
                logger.error(f"Job {job_id} not found")
                return

            # If fatal error or max retries exceeded, move to DLQ
            if fatal or not retry or job.retry_count >= self.max_retries:
                await self._move_to_dlq(job_id, error_message, job.retry_count)
                logger.error(f"💀 Job {job_id} moved to DLQ after {job.retry_count} retries: {error_message}")
                return

            # Check if we should retry
            if job.retry_count < self.max_retries:
                # Calculate exponential backoff with jitter
                import random
                retry_delay = min(
                    self.max_retry_delay,
                    self.base_retry_delay * (2 ** job.retry_count) + random.randint(0, 30)
                )
                retry_at = datetime.utcnow() + timedelta(seconds=retry_delay)

                await self._update_job_status(
                    job_id,
                    JobStatus.RETRY,
                    error_message=error_message,
                    retry_count=job.retry_count + 1,
                    next_retry_at=retry_at
                )

                # Schedule retry with detailed metadata
                retry_data = {
                    "job_id": job_id,
                    "document_id": job.document_id,
                    "job_type": job.job_type,
                    "retry_at": retry_at.timestamp(),
                    "retry_count": job.retry_count + 1,
                    "original_error": error_message,
                    "retry_delay_seconds": retry_delay
                }
                await self.redis_client.zadd(
                    self.retry_queue,
                    {json.dumps(retry_data): retry_at.timestamp()}
                )

                logger.warning(
                    f"⚠️ Job {job_id} failed, scheduled retry #{job.retry_count + 1} "
                    f"in {retry_delay}s: {error_message}"
                )
            else:
                # Move to DLQ
                await self._move_to_dlq(job_id, error_message, job.retry_count)
                logger.error(f"💀 Job {job_id} moved to DLQ: {error_message}")

        except Exception as e:
            logger.error(f"❌ Failed to handle job failure {job_id}: {e}")

    async def get_queue_stats(self) -> Dict[str, Any]:
        """Get queue statistics."""
        try:
            if not await self.connect():
                return {"error": "Redis not connected"}

            pending_count = await self.redis_client.zcard(self.pending_queue)
            processing_count = await self.redis_client.zcard(self.processing_set)
            failed_count = await self.redis_client.zcard(self.failed_queue)
            retry_count = await self.redis_client.zcard(self.retry_queue)
            dlq_count = await self.redis_client.zcard(self.dlq_queue)

            # Get database job stats
            db_stats = await self._get_db_job_stats()

            return {
                "redis": {
                    "pending": pending_count,
                    "processing": processing_count,
                    "failed": failed_count,
                    "retry": retry_count,
                    "dlq": dlq_count
                },
                "database": db_stats,
                "redis_connected": True,
                "health": {
                    "queue_depth": pending_count + retry_count,
                    "error_rate": (failed_count + dlq_count) / max(db_stats.get("total", 1), 1),
                    "retry_rate": retry_count / max(pending_count + processing_count + retry_count, 1)
                }
            }

        except Exception as e:
            logger.error(f"Failed to get queue stats: {e}")
            return {"error": str(e), "redis_connected": False}

    async def _move_to_dlq(self, job_id: str, error_message: str, retry_count: int):
        """Move job to Dead Letter Queue."""
        try:
            # Update job status in database
            await self._update_job_status(
                job_id,
                JobStatus.DLQ,
                finished_at=datetime.utcnow(),
                error_message=f"DLQ after {retry_count} retries: {error_message}"
            )

            # Add to DLQ with metadata
            dlq_data = {
                "job_id": job_id,
                "moved_to_dlq_at": datetime.utcnow().isoformat(),
                "final_error": error_message,
                "retry_count": retry_count,
                "requires_manual_intervention": True
            }

            await self.redis_client.zadd(
                self.dlq_queue,
                {json.dumps(dlq_data): datetime.utcnow().timestamp()}
            )

            logger.error(f"💀 Moved job {job_id} to DLQ: {error_message}")

        except Exception as e:
            logger.error(f"Failed to move job {job_id} to DLQ: {e}")

    async def _get_db_job_stats(self) -> Dict[str, int]:
        """Get job statistics from database."""
        try:
            # Get job counts by status
            result = self.supabase.client.table("jobs").select("status", count="exact").execute()

            stats = {"total": result.count or 0}

            # Count by status
            for job in result.data or []:
                status = job["status"]
                stats[status.lower()] = stats.get(status.lower(), 0) + 1

            return stats

        except Exception as e:
            logger.error(f"Failed to get DB job stats: {e}")
            return {"total": 0}

    async def get_dlq_jobs(self, limit: int = 50) -> List[Dict[str, Any]]:
        """Get jobs from Dead Letter Queue for manual review."""
        try:
            if not await self.connect():
                return []

            dlq_jobs = await self.redis_client.zrevrange(
                self.dlq_queue, 0, limit - 1, withscores=True
            )

            jobs = []
            for job_data_str, score in dlq_jobs:
                job_data = json.loads(job_data_str)
                job_data["dlq_timestamp"] = score
                jobs.append(job_data)

            return jobs

        except Exception as e:
            logger.error(f"Failed to get DLQ jobs: {e}")
            return []

    async def requeue_from_dlq(self, job_id: str, reset_retry_count: bool = True) -> bool:
        """Manually requeue a job from DLQ."""
        try:
            if not await self.connect():
                return False

            # Find job in DLQ
            dlq_jobs = await self.redis_client.zrange(self.dlq_queue, 0, -1)
            job_found = False

            for job_data_str in dlq_jobs:
                job_data = json.loads(job_data_str)
                if job_data["job_id"] == job_id:
                    # Remove from DLQ
                    await self.redis_client.zrem(self.dlq_queue, job_data_str)
                    job_found = True
                    break

            if not job_found:
                logger.error(f"Job {job_id} not found in DLQ")
                return False

            # Get job from database
            job = await self._get_job_record(job_id)
            if not job:
                logger.error(f"Job {job_id} not found in database")
                return False

            # Reset retry count if requested
            if reset_retry_count:
                await self._update_job_status(
                    job_id,
                    JobStatus.PENDING,
                    retry_count=0,
                    error_message=None
                )
            else:
                await self._update_job_status(
                    job_id,
                    JobStatus.PENDING,
                    error_message=None
                )

            # Re-enqueue job
            await self.enqueue_job(
                job.document_id,
                job.job_type,
                job.payload,
                priority=5  # Medium priority for manual requeue
            )

            logger.info(f"✅ Requeued job {job_id} from DLQ")
            return True

        except Exception as e:
            logger.error(f"Failed to requeue job {job_id} from DLQ: {e}")
            return False

    async def cleanup_stale_jobs(self):
        """Clean up jobs that have been processing too long."""
        try:
            if not await self.connect():
                return

            cutoff_time = datetime.utcnow().timestamp() - self.job_timeout

            # Get stale jobs
            stale_jobs = await self.redis_client.zrangebyscore(
                self.processing_set, 0, cutoff_time, withscores=True
            )

            for job_data_str, score in stale_jobs:
                job_data = json.loads(job_data_str)
                job_id = job_data["job_id"]

                # Remove from processing
                await self.redis_client.zrem(self.processing_set, job_data_str)

                # Mark as failed
                await self.fail_job(
                    job_id,
                    f"Job timeout after {self.job_timeout} seconds",
                    retry=True
                )

                logger.warning(f"⚠️ Cleaned up stale job {job_id}")

        except Exception as e:
            logger.error(f"Failed to cleanup stale jobs: {e}")

    async def process_retries(self):
        """Process jobs that are ready for retry."""
        try:
            if not await self.connect():
                return

            current_time = datetime.utcnow().timestamp()

            # Get jobs ready for retry
            ready_jobs = await self.redis_client.zrangebyscore(
                self.retry_queue, 0, current_time
            )

            for job_data_str in ready_jobs:
                job_data = json.loads(job_data_str)
                job_id = job_data["job_id"]

                # Remove from retry queue
                await self.redis_client.zrem(self.retry_queue, job_data_str)

                # Re-enqueue job
                job = await self._get_job_record(job_id)
                if job:
                    await self.enqueue_job(
                        job.document_id,
                        job.job_type,
                        job.payload
                    )
                    logger.info(f"🔄 Retrying job {job_id}")

        except Exception as e:
            logger.error(f"Failed to process retries: {e}")

    # Private methods
    async def _create_job_record(self, job: Job):
        """Create job record in database."""
        try:
            job_data = {
                "id": job.id,
                "document_id": job.document_id,
                "type": job.job_type,
                "status": job.status,
                "payload": job.payload,
                "created_at": job.created_at.isoformat()
            }

            result = self.supabase.client.table("jobs").insert(job_data).execute()
            if not result.data:
                raise Exception("Failed to insert job record")

        except Exception as e:
            logger.error(f"Failed to create job record: {e}")
            raise

    async def _update_job_status(
        self,
        job_id: str,
        status: str,
        worker_id: Optional[str] = None,
        started_at: Optional[datetime] = None,
        finished_at: Optional[datetime] = None,
        error_message: Optional[str] = None,
        retry_count: Optional[int] = None,
        results: Optional[Dict[str, Any]] = None,
        next_retry_at: Optional[datetime] = None
    ):
        """Update job status in database."""
        try:
            # Get existing payload first
            existing_job = await self._get_job_record(job_id)
            payload = existing_job.payload.copy() if existing_job else {}

            update_data = {"status": status}

            if worker_id:
                update_data["worker_id"] = worker_id
            if started_at:
                update_data["started_at"] = started_at.isoformat()
            if finished_at:
                update_data["finished_at"] = finished_at.isoformat()
            if error_message:
                update_data["error_text"] = error_message
                # Add error to history
                if "error_history" not in payload:
                    payload["error_history"] = []
                payload["error_history"].append({
                    "timestamp": datetime.utcnow().isoformat(),
                    "error": error_message,
                    "retry_count": retry_count or 0
                })
            if retry_count is not None:
                payload["retry_count"] = retry_count
            if next_retry_at:
                payload["next_retry_at"] = next_retry_at.isoformat()
            if results:
                payload["results"] = results

            # Always update payload if we have changes
            if payload:
                update_data["payload"] = payload

            result = self.supabase.client.table("jobs").update(update_data).eq("id", job_id).execute()
            if not result.data:
                logger.warning(f"No job found with ID {job_id}")

        except Exception as e:
            logger.error(f"Failed to update job status: {e}")

    async def _get_job_record(self, job_id: str) -> Optional[Job]:
        """Get job record from database."""
        try:
            result = self.supabase.client.table("jobs").select("*").eq("id", job_id).execute()

            if not result.data:
                return None

            job_data = result.data[0]
            return Job(
                id=job_data["id"],
                document_id=job_data["document_id"],
                job_type=job_data["type"],
                status=job_data["status"],
                payload=job_data.get("payload", {}),
                created_at=datetime.fromisoformat(job_data["created_at"]),
                started_at=datetime.fromisoformat(job_data["started_at"]) if job_data.get("started_at") else None,
                finished_at=datetime.fromisoformat(job_data["finished_at"]) if job_data.get("finished_at") else None,
                worker_id=job_data.get("worker_id"),
                error_message=job_data.get("error_text"),
                retry_count=job_data.get("payload", {}).get("retry_count", 0)
            )

        except Exception as e:
            logger.error(f"Failed to get job record: {e}")
            return None

    async def _remove_from_processing(self, job_id: str):
        """Remove job from processing set."""
        try:
            if not await self.connect():
                return

            # Find job in processing set
            processing_jobs = await self.redis_client.zrange(self.processing_set, 0, -1)

            for job_data_str in processing_jobs:
                job_data = json.loads(job_data_str)
                if job_data["job_id"] == job_id:
                    await self.redis_client.zrem(self.processing_set, job_data_str)
                    break

        except Exception as e:
            logger.error(f"Failed to remove job from processing: {e}")

# Singleton instance
_job_queue_service: Optional[JobQueueService] = None

def get_job_queue_service() -> JobQueueService:
    """Get singleton job queue service instance."""
    global _job_queue_service
    if _job_queue_service is None:
        _job_queue_service = JobQueueService()
    return _job_queue_service
