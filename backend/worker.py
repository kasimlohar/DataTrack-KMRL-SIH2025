#!/usr/bin/env python3
"""
DataTrack Redis Job Worker

Standalone worker process that dequeues jobs from Redis and processes documents
through the AI pipeline.

Usage:
    python worker.py [--worker-id WORKER_ID] [--concurrency N]

Environment:
    Set WORKER_ENV=development to load from worker.env file
"""

import os
import sys
import asyncio
import logging
import signal
import argparse
from datetime import datetime
from typing import Optional
import socket

# Add src directory to path for imports
sys.path.append(os.path.join(os.path.dirname(__file__), 'src'))

from src.config.settings import get_settings
from src.services.job_queue import get_job_queue_service, Job, JobStatus, JobType
from src.services.document_service import get_document_service
from src.models.vision_ocr import get_ocr_service
from src.services.classifier import get_classifier
from src.services.extractor import get_extractor
from src.services.scorer import get_scorer
from src.services.summarizer import get_summarizer
from src.schemas.documents import DocumentStatus

# Set up logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger("datatrack.worker")

class DocumentProcessingWorker:
    """
    Redis-based document processing worker.

    Processes jobs from Redis queue through the AI pipeline:
    1. Dequeue job
    2. Download document from S3
    3. Run OCR, classification, extraction, priority, summary
    4. Update database with results
    5. Mark job as complete
    """

    def __init__(self, worker_id: str, concurrency: int = 1):
        self.worker_id = worker_id
        self.concurrency = concurrency
        self.running = False
        self.tasks = []

        # Services
        self.job_queue = get_job_queue_service()
        self.doc_service = get_document_service()
        self.ocr_service = None
        self.classifier = None
        self.extractor = None
        self.scorer = None
        self.summarizer = None

        logger.info(f"🚀 Worker {worker_id} initialized (concurrency: {concurrency})")

    async def start(self):
        """Start the worker."""
        self.running = True
        logger.info(f"⚡ Starting worker {self.worker_id}")

        # Initialize AI services
        await self._initialize_services()

        # Start worker tasks
        for i in range(self.concurrency):
            task_id = f"{self.worker_id}-{i}"
            task = asyncio.create_task(self._worker_loop(task_id))
            self.tasks.append(task)

        # Start maintenance tasks
        cleanup_task = asyncio.create_task(self._cleanup_loop())
        retry_task = asyncio.create_task(self._retry_loop())

        self.tasks.extend([cleanup_task, retry_task])

        logger.info(f"✅ Worker {self.worker_id} started with {len(self.tasks)} tasks")

        # Wait for all tasks
        try:
            await asyncio.gather(*self.tasks)
        except asyncio.CancelledError:
            logger.info(f"🛑 Worker {self.worker_id} cancelled")

    async def stop(self):
        """Stop the worker gracefully."""
        logger.info(f"🛑 Stopping worker {self.worker_id}")
        self.running = False

        # Cancel all tasks
        for task in self.tasks:
            task.cancel()

        # Wait for tasks to finish
        await asyncio.gather(*self.tasks, return_exceptions=True)

        # Disconnect from Redis
        await self.job_queue.disconnect()

        logger.info(f"✅ Worker {self.worker_id} stopped")

    async def _initialize_services(self):
        """Initialize AI services."""
        try:
            from src.main import get_ocr_service as get_ocr_dep
            from src.main import get_classifier as get_classifier_dep
            from src.main import get_extractor as get_extractor_dep
            from src.main import get_scorer as get_scorer_dep
            from src.main import get_summarizer as get_summarizer_dep

            self.ocr_service = get_ocr_dep()
            self.classifier = get_classifier_dep()
            self.extractor = get_extractor_dep()
            self.scorer = get_scorer_dep()
            self.summarizer = get_summarizer_dep()

            logger.info("✅ AI services initialized")

        except Exception as e:
            logger.error(f"❌ Failed to initialize AI services: {e}")
            raise

    async def _worker_loop(self, task_id: str):
        """Main worker loop for processing jobs."""
        logger.info(f"🔄 Worker task {task_id} started")

        while self.running:
            try:
                # Dequeue job
                job = await self.job_queue.dequeue_job(self.worker_id)

                if job is None:
                    # No jobs available, wait a bit
                    await asyncio.sleep(5)
                    continue

                # Process job
                logger.info(f"📋 Processing job {job.id} (document: {job.document_id})")
                await self._process_job(job)

            except Exception as e:
                logger.error(f"❌ Error in worker loop {task_id}: {e}")
                await asyncio.sleep(10)  # Wait before retrying

    async def _process_job(self, job: Job):
        """Process a single job."""
        start_time = datetime.utcnow()

        try:
            if job.job_type == JobType.DOCUMENT_PROCESSING:
                await self._process_document_job(job)
            elif job.job_type == JobType.OCR_ONLY:
                await self._process_ocr_job(job)
            else:
                raise ValueError(f"Unknown job type: {job.job_type}")

            # Mark job as successful
            processing_time = (datetime.utcnow() - start_time).total_seconds()
            await self.job_queue.complete_job(
                job.id,
                results={"processing_time_seconds": processing_time}
            )

            logger.info(f"✅ Completed job {job.id} in {processing_time:.2f}s")

        except Exception as e:
            logger.error(f"❌ Job {job.id} failed: {e}")
            await self.job_queue.fail_job(job.id, str(e))

    async def _process_document_job(self, job: Job):
        """Process a full document through AI pipeline."""
        document_id = job.document_id
        payload = job.payload

        # Get document details
        document = await self.doc_service.get_document(document_id)
        if not document:
            raise ValueError(f"Document {document_id} not found")

        if not document.s3_key:
            raise ValueError(f"Document {document_id} has no S3 key")

        results = {}
        steps_completed = []

        try:
            # Step 1: OCR (if needed)
            logger.info(f"🔍 Starting OCR for document {document_id}")
            ocr_result = await self.ocr_service.process(
                file_url=f"s3://{get_settings().S3_BUCKET}/{document.s3_key}",
                file_type="pdf"  # Assume PDF for now
            )

            if not ocr_result.text or len(ocr_result.text.strip()) < 10:
                raise ValueError("OCR failed - no text extracted")

            text = ocr_result.text
            results["ocr"] = {
                "text_length": len(text),
                "language": ocr_result.language,
                "confidence": ocr_result.confidence
            }
            steps_completed.append("OCR")
            logger.info(f"✅ OCR completed: {len(text)} characters extracted")

            # Step 2: Classification
            logger.info(f"🏷️ Starting classification for document {document_id}")
            classification_result = await self.classifier.classify(text=text)

            results["classification"] = {
                "category": classification_result.category,
                "subcategory": classification_result.subcategory,
                "confidence": classification_result.confidence
            }
            steps_completed.append("Classification")
            logger.info(f"✅ Classification: {classification_result.category}")

            # Step 3: Entity Extraction
            logger.info(f"🔍 Starting entity extraction for document {document_id}")
            extraction_result = await self.extractor.extract(
                text=text,
                category=classification_result.category
            )

            results["extraction"] = {
                "entity_count": len(extraction_result.entities),
                "key_info": extraction_result.key_information.dict() if extraction_result.key_information else None
            }
            steps_completed.append("Extraction")
            logger.info(f"✅ Extraction: {len(extraction_result.entities)} entities")

            # Step 4: Priority Scoring
            logger.info(f"⚖️ Starting priority scoring for document {document_id}")
            priority_result = await self.scorer.score(
                text=text,
                category=classification_result.category,
                entities=extraction_result.dict()
            )

            results["priority"] = {
                "score": priority_result.priority_score,
                "level": priority_result.priority_level,
                "routing": [r.dict() for r in priority_result.routing_recommendations]
            }
            steps_completed.append("Priority")
            logger.info(f"✅ Priority: {priority_result.priority_score}/10 ({priority_result.priority_level})")

            # Step 5: Summarization
            logger.info(f"📝 Starting summarization for document {document_id}")
            summary_result = await self.summarizer.summarize(
                text=text,
                category=classification_result.category,
                priority=priority_result.priority_score
            )

            results["summary"] = {
                "executive_summary": summary_result.executive_summary[:200] + "..." if len(summary_result.executive_summary) > 200 else summary_result.executive_summary,
                "key_points_count": len(summary_result.key_points),
                "action_items_count": len(summary_result.action_items)
            }
            steps_completed.append("Summary")
            logger.info(f"✅ Summary: {len(summary_result.key_points)} key points")

            # Update document in database
            await self.doc_service.update_processing_results(
                document_id=document_id,
                status=DocumentStatus.PROCESSED,
                category=classification_result.category,
                priority=priority_result.priority_score,
                confidence=classification_result.confidence,
                summary=summary_result.executive_summary,
                extracted_text=text[:1000] + "..." if len(text) > 1000 else text,  # Truncate for storage
                language=ocr_result.language,
                metadata={
                    "steps_completed": steps_completed,
                    "processing_results": results,
                    "worker_id": self.worker_id,
                    "processed_at": datetime.utcnow().isoformat()
                }
            )

            logger.info(f"✅ Document {document_id} processing completed successfully")

        except Exception as e:
            # Update document as failed
            await self.doc_service.update_processing_results(
                document_id=document_id,
                status=DocumentStatus.FAILED,
                error_message=str(e),
                metadata={
                    "steps_completed": steps_completed,
                    "partial_results": results,
                    "worker_id": self.worker_id,
                    "failed_at": datetime.utcnow().isoformat()
                }
            )
            raise

    async def _process_ocr_job(self, job: Job):
        """Process OCR-only job."""
        document_id = job.document_id

        # Get document details
        document = await self.doc_service.get_document(document_id)
        if not document or not document.s3_key:
            raise ValueError(f"Document {document_id} not found or has no S3 key")

        # Run OCR
        ocr_result = await self.ocr_service.process(
            file_url=f"s3://{get_settings().S3_BUCKET}/{document.s3_key}",
            file_type="pdf"
        )

        if not ocr_result.text:
            raise ValueError("OCR failed - no text extracted")

        # Update document with OCR results
        await self.doc_service.update_processing_results(
            document_id=document_id,
            status=DocumentStatus.PROCESSED,
            extracted_text=ocr_result.text,
            language=ocr_result.language,
            metadata={
                "ocr_confidence": ocr_result.confidence,
                "worker_id": self.worker_id,
                "processed_at": datetime.utcnow().isoformat()
            }
        )

        logger.info(f"✅ OCR completed for document {document_id}")

    async def _cleanup_loop(self):
        """Periodically clean up stale jobs."""
        while self.running:
            try:
                await self.job_queue.cleanup_stale_jobs()
                await asyncio.sleep(300)  # Every 5 minutes
            except Exception as e:
                logger.error(f"❌ Error in cleanup loop: {e}")
                await asyncio.sleep(60)

    async def _retry_loop(self):
        """Periodically process job retries."""
        while self.running:
            try:
                await self.job_queue.process_retries()
                await asyncio.sleep(60)  # Every minute
            except Exception as e:
                logger.error(f"❌ Error in retry loop: {e}")
                await asyncio.sleep(60)


async def main():
    """Main worker entry point."""
    parser = argparse.ArgumentParser(description="DataTrack Redis Job Worker")
    parser.add_argument("--worker-id", default=socket.gethostname(), help="Worker ID")
    parser.add_argument("--concurrency", type=int, default=1, help="Number of concurrent jobs")

    args = parser.parse_args()

    # Load worker environment if specified
    if os.environ.get("WORKER_ENV") == "development":
        from dotenv import load_dotenv
        load_dotenv("worker.env")
        logger.info("📁 Loaded worker.env configuration")

    worker = DocumentProcessingWorker(
        worker_id=args.worker_id,
        concurrency=args.concurrency
    )

    # Handle shutdown signals
    def signal_handler():
        logger.info("🛑 Received shutdown signal")
        asyncio.create_task(worker.stop())

    # Set up signal handlers for graceful shutdown
    loop = asyncio.get_event_loop()
    for sig in [signal.SIGTERM, signal.SIGINT]:
        loop.add_signal_handler(sig, signal_handler)

    try:
        await worker.start()
    except KeyboardInterrupt:
        logger.info("🛑 Keyboard interrupt received")
    except Exception as e:
        logger.error(f"❌ Worker error: {e}")
    finally:
        await worker.stop()


if __name__ == "__main__":
    asyncio.run(main())
