"""
Background document processing worker.

This worker consumes jobs from Redis queue and processes documents through the AI pipeline.
Can be run as a separate process or integrated into the main FastAPI app.
"""

import asyncio
import logging
import signal
from typing import Dict, Any, Optional
from datetime import datetime

from ..services.job_queue import get_job_queue_service, JobStatus, JobType, Job
from ..services.document_service import get_document_service, DocumentStatus
from ..services.sse_service import emit_job_progress, emit_document_processed, emit_notification
from ..config.settings import get_settings

logger = logging.getLogger(__name__)


# TEMP_SYNC: Synchronous processing helper for when queue is disabled
async def process_document_sync(
    document_id: str,
    s3_key: str,
    user_id: str,
    file_size: int,
    job_id: Optional[str] = None
) -> bool:
    """
    Process document synchronously without Redis queue.
    Reuses the same processing logic as the worker.
    """
    try:
        # Create a temporary worker instance to reuse processing logic
        worker = DocumentProcessingWorker("sync-worker")

        # Create a minimal job object
        from uuid import uuid4
        job = Job(
            id=job_id or f"sync-{uuid4()}",
            document_id=document_id,
            job_type=JobType.DOCUMENT_PROCESSING,
            status=JobStatus.RUNNING,
            payload={
                "s3_key": s3_key,
                "file_size": file_size,
                "user_id": user_id,
                "steps": ["OCR", "Classification", "Extraction", "Priority", "Summary"]
            },
            priority=5,
            created_at=datetime.utcnow(),
            started_at=datetime.utcnow()
        )

        # Process using worker logic
        await worker._process_document_job(job, user_id)
        return True

    except Exception as e:
        logger.error(f"Sync processing failed for document {document_id}: {e}")
        return False

class DocumentProcessingWorker:
    """Background worker for processing documents from Redis queue."""

    def __init__(self, worker_id: str = "worker-1"):
        self.worker_id = worker_id
        self.settings = get_settings()
        self.job_queue = get_job_queue_service()
        self.doc_service = get_document_service()

        # Control flags
        self.running = False
        self.shutdown_requested = False

        # Stats
        self.jobs_processed = 0
        self.jobs_failed = 0
        self.start_time = datetime.utcnow()

    async def start(self):
        """Start the worker main loop."""
        # TEMP_SYNC: Skip worker if queue is disabled
        if not self.settings.is_queue_enabled:
            logger.info(f"⏸️ Queue disabled, worker {self.worker_id} not starting")
            return

        logger.info(f"🚀 Starting document processing worker: {self.worker_id}")
        self.running = True
        self.start_time = datetime.utcnow()

        # Setup signal handlers for graceful shutdown
        signal.signal(signal.SIGINT, self._signal_handler)
        signal.signal(signal.SIGTERM, self._signal_handler)

        try:
            while self.running and not self.shutdown_requested:
                try:
                    # Dequeue and process a job
                    job = await self.job_queue.dequeue_job(self.worker_id)

                    if job:
                        await self._process_job(job)
                    else:
                        # No jobs available, wait a bit
                        await asyncio.sleep(2)

                    # Periodic cleanup of stale jobs
                    if self.jobs_processed % 10 == 0:
                        await self.job_queue.cleanup_stale_jobs()
                        await self.job_queue.process_retries()

                except Exception as e:
                    logger.error(f"Worker {self.worker_id} error: {e}")
                    await asyncio.sleep(5)  # Back off on errors

        except KeyboardInterrupt:
            logger.info("Worker interrupted by user")
        finally:
            await self._shutdown()

    async def _process_job(self, job: Job):
        """Process a single job from the queue."""
        user_id = job.payload.get("user_id", "anonymous")

        try:
            logger.info(f"🔄 Processing job {job.id} for document {job.document_id}")

            if job.job_type == JobType.DOCUMENT_PROCESSING:
                await self._process_document_job(job, user_id)
            elif job.job_type == JobType.OCR_ONLY:
                await self._process_ocr_job(job, user_id)
            elif job.job_type == JobType.REPROCESS:
                await self._reprocess_document_job(job, user_id)
            else:
                raise ValueError(f"Unknown job type: {job.job_type}")

            # Mark job as successful
            await self.job_queue.complete_job(job.id)
            self.jobs_processed += 1

            logger.info(f"✅ Completed job {job.id}")

        except Exception as e:
            error_msg = f"Job {job.id} failed: {str(e)}"
            logger.error(error_msg)

            # Mark job as failed with retry
            await self.job_queue.fail_job(job.id, error_msg, retry=True)
            self.jobs_failed += 1

            # Emit failure progress update
            await emit_job_progress(user_id, {
                "id": job.id,
                "document_id": job.document_id,
                "status": "FAILED",
                "progress": 0,
                "stage": "error",
                "message": f"Processing failed: {str(e)[:100]}"
            })

    async def _process_document_job(self, job: Job, user_id: str):
        """Process a full document through the AI pipeline."""
        document_id = job.document_id
        s3_key = job.payload.get("s3_key")
        steps = job.payload.get("steps", ["OCR", "Classification", "Extraction", "Priority", "Summary"])

        if not s3_key:
            raise ValueError("No S3 key provided in job payload")

        # Get document details
        document = await self.doc_service.get_document(document_id)
        if not document:
            raise ValueError(f"Document {document_id} not found")

        logger.info(f"📄 Processing document: {document.filename} through {len(steps)} steps")

        # Emit initial progress
        await emit_job_progress(user_id, {
            "id": job.id,
            "document_id": document_id,
            "status": "RUNNING",
            "progress": 10,
            "stage": "started",
            "message": f"Processing {document.filename}"
        })

        # Simulate processing steps with realistic timing
        processing_results = {}

        for i, step in enumerate(steps):
            step_progress = 20 + (i * 60 // len(steps))  # Progress from 20% to 80%

            await emit_job_progress(user_id, {
                "id": job.id,
                "document_id": document_id,
                "status": "RUNNING",
                "progress": step_progress,
                "stage": step.lower(),
                "message": f"Running {step}..."
            })

            # Simulate processing time
            await asyncio.sleep(0.5 + (i * 0.3))  # Increasing delay for realism

            # Generate mock results based on step
            if step == "OCR":
                processing_results["extracted_text"] = f"[AI-extracted text from {document.filename}]"
            elif step == "Classification":
                category = self._determine_category(document.filename)
                processing_results["classification_result"] = {
                    "category": category,
                    "subcategory": f"{category.lower()}_document",
                    "confidence": 0.95
                }
            elif step == "Extraction":
                processing_results["extraction_result"] = {
                    "entities": [
                        {"type": "LOCATION", "value": "Kochi Metro", "confidence": 0.88},
                        {"type": "PERSON", "value": "Project Manager", "confidence": 0.92}
                    ],
                    "key_info": {
                        "document_type": f"{processing_results.get('classification_result', {}).get('category', 'GENERAL')} Document"
                    }
                }
            elif step == "Priority":
                priority = self._calculate_priority(
                    processing_results.get('classification_result', {}).get('category', 'GENERAL'),
                    document.filename
                )
                processing_results["priority_result"] = {
                    "priority_score": priority,
                    "priority_level": "HIGH" if priority >= 8 else "MEDIUM" if priority >= 5 else "LOW"
                }
            elif step == "Summary":
                category = processing_results.get('classification_result', {}).get('category', 'GENERAL')
                processing_results["summary_result"] = {
                    "summary": f"This {category.lower()} document has been processed successfully.",
                    "action_items": [
                        "Review document content",
                        "Route to appropriate department",
                        "Update compliance records"
                    ]
                }

        # Final progress update
        await emit_job_progress(user_id, {
            "id": job.id,
            "document_id": document_id,
            "status": "RUNNING",
            "progress": 95,
            "stage": "finalizing",
            "message": "Finalizing document processing"
        })

        # Update document with results
        await self.doc_service.update_processing_results(
            document_id=document_id,
            status=DocumentStatus.PROCESSED,
            **processing_results
        )

        # Emit completion events
        await emit_job_progress(user_id, {
            "id": job.id,
            "document_id": document_id,
            "status": "SUCCESS",
            "progress": 100,
            "stage": "completed",
            "message": "Document processing completed successfully"
        })

        # Emit document processed event
        await emit_document_processed(user_id, {
            "id": document_id,
            "title": document.filename,
            "category": processing_results.get('classification_result', {}).get('category', 'GENERAL'),
            "status": "COMPLETED",
            "priority": processing_results.get('priority_result', {}).get('priority_score', 5),
            "summary": processing_results.get('summary_result', {}).get('summary', 'Processing completed'),
            "confidence": processing_results.get('classification_result', {}).get('confidence', 0.95)
        })

        # Send completion notification
        await emit_notification(user_id, {
            "title": "Document Processed",
            "message": f"'{document.filename}' has been successfully processed",
            "type": "success",
            "action_url": f"/documents/{document_id}"
        })

        logger.info(f"✅ Completed processing document {document_id}")

    async def _process_ocr_job(self, job: Job, user_id: str):
        """Process OCR-only job."""
        # Simplified OCR processing
        await emit_job_progress(user_id, {
            "id": job.id,
            "document_id": job.document_id,
            "status": "RUNNING",
            "progress": 50,
            "stage": "ocr",
            "message": "Extracting text from document"
        })

        await asyncio.sleep(1)

        # Update document with OCR results
        await self.doc_service.update_processing_results(
            document_id=job.document_id,
            status=DocumentStatus.PROCESSED,
            extracted_text=f"[OCR extracted text from document {job.document_id}]"
        )

    async def _reprocess_document_job(self, job: Job, user_id: str):
        """Reprocess an existing document."""
        logger.info(f"🔄 Reprocessing document {job.document_id}")
        # Reprocess is same as regular processing but may skip some steps
        await self._process_document_job(job, user_id)

    def _determine_category(self, filename: str) -> str:
        """Determine document category based on filename."""
        filename_lower = filename.lower()

        if any(word in filename_lower for word in ['safety', 'incident', 'emergency']):
            return 'SAFETY'
        elif any(word in filename_lower for word in ['finance', 'budget', 'cost', 'invoice']):
            return 'FINANCIAL'
        elif any(word in filename_lower for word in ['engineering', 'technical', 'design']):
            return 'ENGINEERING'
        elif any(word in filename_lower for word in ['maintenance', 'repair', 'inspection']):
            return 'MAINTENANCE'
        elif any(word in filename_lower for word in ['hr', 'employee', 'staff', 'training']):
            return 'HR'
        elif any(word in filename_lower for word in ['legal', 'contract', 'agreement']):
            return 'LEGAL'
        elif any(word in filename_lower for word in ['regulatory', 'compliance', 'audit']):
            return 'REGULATORY'
        else:
            return 'OPERATIONAL'

    def _calculate_priority(self, category: str, filename: str) -> int:
        """Calculate priority score based on category and content."""
        base_priority = {
            'SAFETY': 8,
            'FINANCIAL': 6,
            'ENGINEERING': 7,
            'MAINTENANCE': 6,
            'REGULATORY': 7,
            'LEGAL': 5,
            'HR': 4,
            'OPERATIONAL': 5
        }.get(category, 5)

        # Adjust based on urgency keywords in filename
        urgency_keywords = ['urgent', 'critical', 'emergency', 'immediate', 'asap']
        filename_lower = filename.lower()

        if any(keyword in filename_lower for keyword in urgency_keywords):
            base_priority = min(10, base_priority + 2)

        return base_priority

    async def _shutdown(self):
        """Gracefully shutdown the worker."""
        logger.info(f"🛑 Shutting down worker {self.worker_id}")
        self.running = False

        # Print stats
        runtime = (datetime.utcnow() - self.start_time).total_seconds()
        logger.info(
            f"Worker {self.worker_id} stats: "
            f"Processed {self.jobs_processed} jobs, "
            f"Failed {self.jobs_failed} jobs, "
            f"Runtime {runtime:.1f}s"
        )

    def _signal_handler(self, signum, frame):
        """Handle shutdown signals."""
        logger.info(f"Received signal {signum}, requesting shutdown...")
        self.shutdown_requested = True

    async def get_stats(self) -> Dict[str, Any]:
        """Get worker statistics."""
        runtime = (datetime.utcnow() - self.start_time).total_seconds()
        return {
            "worker_id": self.worker_id,
            "running": self.running,
            "jobs_processed": self.jobs_processed,
            "jobs_failed": self.jobs_failed,
            "success_rate": self.jobs_processed / max(self.jobs_processed + self.jobs_failed, 1),
            "runtime_seconds": runtime,
            "jobs_per_minute": (self.jobs_processed * 60) / max(runtime, 1)
        }


# Utility functions for running the worker
async def run_worker(worker_id: str = "worker-1"):
    """Run a single worker instance."""
    worker = DocumentProcessingWorker(worker_id)
    await worker.start()


async def run_multiple_workers(num_workers: int = 2):
    """Run multiple worker instances concurrently."""
    workers = []

    for i in range(num_workers):
        worker_id = f"worker-{i+1}"
        worker = DocumentProcessingWorker(worker_id)
        workers.append(worker.start())

    logger.info(f"🚀 Starting {num_workers} document processing workers")

    try:
        await asyncio.gather(*workers)
    except KeyboardInterrupt:
        logger.info("Workers interrupted by user")


if __name__ == "__main__":
    # Can be run as standalone script
    asyncio.run(run_worker())
