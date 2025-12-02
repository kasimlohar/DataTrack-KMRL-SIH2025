"""
Simple synchronous job processing (replaces Redis job queue).
"""

import asyncio
import logging
from typing import Dict, Any, Optional
from enum import Enum

logger = logging.getLogger(__name__)


class JobStatus(Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


class JobType(Enum):
    DOCUMENT_PROCESSING = "document_processing"


class Job:
    def __init__(self, job_id: str, job_type: JobType, data: Dict[str, Any]):
        self.id = job_id
        self.type = job_type
        self.data = data
        self.status = JobStatus.PENDING


class JobQueueService:
    """
    Simplified synchronous job processing service.
    Processes jobs immediately without queue.
    """
    
    def __init__(self):
        self.jobs: Dict[str, Job] = {}
        logger.info("Synchronous job processing service initialized")
    
    async def enqueue_job(self, job_type: JobType, data: Dict[str, Any]) -> str:
        """Enqueue job (processes immediately)."""
        import uuid
        job_id = str(uuid.uuid4())
        
        job = Job(job_id, job_type, data)
        self.jobs[job_id] = job
        
        # Process immediately
        if job_type == JobType.DOCUMENT_PROCESSING:
            from ..services.processing_worker import process_document_sync
            asyncio.create_task(self._process_job_async(job))
        
        return job_id
    
    async def _process_job_async(self, job: Job):
        """Process job asynchronously."""
        try:
            job.status = JobStatus.PROCESSING
            
            if job.type == JobType.DOCUMENT_PROCESSING:
                from ..services.processing_worker import process_document_sync
                
                success = await process_document_sync(
                    document_id=job.data.get('document_id'),
                    s3_key=job.data.get('s3_key'),
                    user_id=job.data.get('user_id'),
                    file_size=job.data.get('file_size', 0),
                    job_id=job.id
                )
                
                job.status = JobStatus.COMPLETED if success else JobStatus.FAILED
        
        except Exception as e:
            logger.error(f"Job {job.id} failed: {e}")
            job.status = JobStatus.FAILED
    
    async def get_queue_stats(self) -> Dict[str, Any]:
        """Get queue statistics."""
        return {
            "total_jobs": len(self.jobs),
            "pending": sum(1 for j in self.jobs.values() if j.status == JobStatus.PENDING),
            "processing": sum(1 for j in self.jobs.values() if j.status == JobStatus.PROCESSING),
            "completed": sum(1 for j in self.jobs.values() if j.status == JobStatus.COMPLETED),
            "failed": sum(1 for j in self.jobs.values() if j.status == JobStatus.FAILED),
            "queue_type": "synchronous"
        }
    
    async def cleanup_stale_jobs(self):
        """Cleanup completed jobs (keep last 100)."""
        completed_jobs = [j for j in self.jobs.values() if j.status in [JobStatus.COMPLETED, JobStatus.FAILED]]
        if len(completed_jobs) > 100:
            # Remove oldest completed jobs
            for job in completed_jobs[:-100]:
                del self.jobs[job.id]
    
    async def process_retries(self):
        """Process retry logic (simplified)."""
        pass


# Singleton instance
_job_queue_service: Optional[JobQueueService] = None


def get_job_queue_service() -> JobQueueService:
    """Get or create job queue service instance."""
    global _job_queue_service
    if _job_queue_service is None:
        _job_queue_service = JobQueueService()
    return _job_queue_service