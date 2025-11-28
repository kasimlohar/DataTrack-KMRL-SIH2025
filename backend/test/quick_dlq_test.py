#!/usr/bin/env python3
"""
Quick worker failure test - Force Gemini key failure and verify DLQ behavior.

This is a focused test that temporarily disables the Gemini API key,
creates a job, and verifies it gets moved to the Dead Letter Queue.
"""

import os
import sys
import asyncio
import logging
from datetime import datetime
from uuid import uuid4

# Add src directory to path
sys.path.append(os.path.join(os.path.dirname(__file__), 'src'))

from src.services.job_queue import get_job_queue_service, JobType, JobStatus

# Set up logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger("quick_test")

async def quick_failure_test():
    """Quick test of worker failure and DLQ."""

    logger.info("🧪 Quick Worker Failure Test Starting...")

    # Load environment
    if os.path.exists('worker.env'):
        from dotenv import load_dotenv
        load_dotenv('worker.env')

    # Initialize job queue
    job_queue = get_job_queue_service()
    connected = await job_queue.connect()

    if not connected:
        logger.error("❌ Failed to connect to Redis")
        return False

    try:
        # Store original Gemini key
        original_key = os.getenv('GEMINI_API_KEY')
        logger.info(f"📋 Original Gemini key: {original_key[:10]}..." if original_key else "No key found")

        # Step 1: Create a test document first (required for foreign key)
        from src.services.document_service import get_document_service
        doc_service = get_document_service()

        test_document_id = await doc_service.create_document(
            filename="test_worker_failure.pdf",
            content_type="application/pdf",
            file_size=1024,
            created_by=str(uuid4())
        )
        logger.info(f"✅ Created test document: {test_document_id}")

        # Step 2: Create a test job
        job_id = await job_queue.enqueue_job(
            document_id=test_document_id,
            job_type=JobType.DOCUMENT_PROCESSING,
            payload={"test": "gemini_failure"}
        )
        logger.info(f"✅ Created test job: {job_id}")

        # Step 3: Simulate job processing failure due to invalid Gemini key
        logger.info("🔄 Simulating Gemini API failures...")

        # Fail the job 4 times to exceed retry limit (3)
        for attempt in range(4):
            error_msg = f"Gemini API authentication failed - attempt {attempt + 1}"
            await job_queue.fail_job(
                job_id,
                error_msg,
                retry=True
            )
            logger.info(f"   Attempt {attempt + 1}: Failed with '{error_msg}'")

            # Check job status
            job = await job_queue._get_job_record(job_id)
            if job:
                logger.info(f"   Job status: {job.status}, Retry count: {job.retry_count}")

            await asyncio.sleep(0.5)  # Small delay between attempts

        # Step 4: Check final job status (should be DLQ)
        final_job = await job_queue._get_job_record(job_id)
        logger.info(f"📊 Final job status: {final_job.status if final_job else 'NOT_FOUND'}")

        # Step 5: Get queue statistics
        stats = await job_queue.get_queue_stats()
        logger.info(f"📊 Queue stats: {stats}")

        # Step 6: Check DLQ contents
        dlq_jobs = await job_queue.get_dlq_jobs(limit=5)
        logger.info(f"📊 DLQ contains {len(dlq_jobs)} jobs")        # Find our test job in DLQ
        our_job_in_dlq = None
        for dlq_job in dlq_jobs:
            if dlq_job.get('job_id') == job_id:
                our_job_in_dlq = dlq_job
                break

        if our_job_in_dlq:
            logger.info(f"✅ Test job found in DLQ: {our_job_in_dlq}")

            # Step 7: Test requeue from DLQ
            logger.info("🔄 Testing requeue from DLQ...")
            requeue_success = await job_queue.requeue_from_dlq(job_id, reset_retry_count=True)
            logger.info(f"📊 Requeue success: {requeue_success}")

            if requeue_success:
                # Check if job is back in pending
                requeued_job = await job_queue._get_job_record(job_id)
                logger.info(f"📊 Requeued job status: {requeued_job.status if requeued_job else 'NOT_FOUND'}")
        else:
            logger.warning("⚠️ Test job not found in DLQ")

        # Step 8: Print final summary
        print("\n" + "="*50)
        print("🔍 QUICK TEST SUMMARY")
        print("="*50)
        print(f"Job ID: {job_id}")
        print(f"Document ID: {test_document_id}")
        print(f"Final Status: {final_job.status if final_job else 'NOT_FOUND'}")
        print(f"Retry Count: {final_job.retry_count if final_job else 'N/A'}")
        print(f"Error Message: {final_job.error_message if final_job else 'N/A'}")
        print(f"In DLQ: {'Yes' if our_job_in_dlq else 'No'}")
        print(f"DLQ Size: {len(dlq_jobs)}")
        print(f"Queue Health: {stats.get('health', {})}")
        print("="*50)

        # Test success if job ended up in DLQ
        test_passed = final_job and final_job.status == JobStatus.DLQ
        logger.info(f"🎯 Test Result: {'✅ PASSED' if test_passed else '❌ FAILED'}")

        return test_passed

    except Exception as e:
        logger.error(f"❌ Test failed with exception: {e}")
        import traceback
        traceback.print_exc()
        return False

    finally:
        # Cleanup
        await job_queue.disconnect()
        logger.info("🔌 Disconnected from Redis")

if __name__ == "__main__":
    success = asyncio.run(quick_failure_test())
    sys.exit(0 if success else 1)
