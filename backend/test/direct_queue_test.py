#!/usr/bin/env python3
"""
Direct job queue test - Test retry/DLQ functionality without database constraints.

This test directly exercises the job queue functionality without needing
valid documents or users in the database.
"""

import os
import sys
import asyncio
import logging
from datetime import datetime
from uuid import uuid4

# Add src directory to path
sys.path.append(os.path.join(os.path.dirname(__file__), 'src'))

from src.services.job_queue import get_job_queue_service, JobType, JobStatus, Job

# Set up logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger("direct_queue_test")

async def direct_queue_test():
    """Test job queue retry/DLQ functionality directly."""

    logger.info("🧪 Direct Job Queue Test Starting...")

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
        # Create a mock job directly in the job queue (bypass database)
        test_document_id = str(uuid4())
        job_id = str(uuid4())

        # Create job object
        job = Job(
            id=job_id,
            document_id=test_document_id,
            job_type=JobType.DOCUMENT_PROCESSING,
            status=JobStatus.PENDING,
            payload={"test": "direct_queue_test"},
            created_at=datetime.utcnow(),
            retry_count=0,
            max_retries=3
        )

        logger.info(f"✅ Created mock job: {job_id}")

        # Add job to Redis queue directly (skip database creation)
        job_data = {
            "job_id": job_id,
            "document_id": test_document_id,
            "job_type": JobType.DOCUMENT_PROCESSING,
            "priority": 5,
            "enqueued_at": datetime.utcnow().isoformat(),
            "payload": {"test": "direct_queue_test"}
        }

        # Add to Redis pending queue
        await job_queue.redis_client.zadd(
            job_queue.pending_queue,
            {f'{{"job_id": "{job_id}", "document_id": "{test_document_id}", "job_type": "DOCUMENT_PROCESSING"}}': 5}
        )
        logger.info("✅ Added job to Redis pending queue")

        # Test job failure scenarios
        logger.info("🔄 Testing job failure scenarios...")

        # Simulate processing the job and failing it multiple times
        for attempt in range(4):  # Exceed max retries (3)
            error_msg = f"Simulated processing failure - attempt {attempt + 1}"

            # Simulate job being picked up and failing
            await job_queue.fail_job(
                job_id,
                error_msg,
                retry=True
            )
            logger.info(f"   Attempt {attempt + 1}: Failed with '{error_msg}'")

            await asyncio.sleep(0.5)  # Small delay between attempts

        # Check queue statistics
        stats = await job_queue.get_queue_stats()
        logger.info(f"📊 Queue stats: {stats}")

        # Check DLQ contents
        dlq_jobs = await job_queue.get_dlq_jobs(limit=10)
        logger.info(f"📊 DLQ contains {len(dlq_jobs)} jobs")

        # Look for our job in DLQ
        our_job_in_dlq = None
        for dlq_job in dlq_jobs:
            if dlq_job.get('job_id') == job_id:
                our_job_in_dlq = dlq_job
                break

        if our_job_in_dlq:
            logger.info(f"✅ Test job found in DLQ: {our_job_in_dlq}")

            # Test requeue from DLQ
            logger.info("🔄 Testing requeue from DLQ...")
            requeue_success = await job_queue.requeue_from_dlq(job_id, reset_retry_count=True)
            logger.info(f"📊 Requeue success: {requeue_success}")

        else:
            logger.warning("⚠️ Test job not found in DLQ")
            # Let's check all queue contents
            logger.info("🔍 Checking all queues for our job...")

            # Check pending queue
            pending_jobs = await job_queue.redis_client.zrange(job_queue.pending_queue, 0, -1)
            logger.info(f"   Pending queue: {len(pending_jobs)} jobs")

            # Check processing set
            processing_jobs = await job_queue.redis_client.zrange(job_queue.processing_set, 0, -1)
            logger.info(f"   Processing set: {len(processing_jobs)} jobs")

            # Check retry queue
            retry_jobs = await job_queue.redis_client.zrange(job_queue.retry_queue, 0, -1)
            logger.info(f"   Retry queue: {len(retry_jobs)} jobs")

            # Check failed queue
            failed_jobs = await job_queue.redis_client.zrange(job_queue.failed_queue, 0, -1)
            logger.info(f"   Failed queue: {len(failed_jobs)} jobs")

        # Print final summary
        print("\n" + "="*50)
        print("🔍 DIRECT QUEUE TEST SUMMARY")
        print("="*50)
        print(f"Job ID: {job_id}")
        print(f"Document ID: {test_document_id}")
        print(f"In DLQ: {'Yes' if our_job_in_dlq else 'No'}")
        print(f"DLQ Size: {len(dlq_jobs)}")
        print(f"Queue Stats: {stats}")
        print("="*50)

        # Test success if job operations worked
        test_passed = our_job_in_dlq is not None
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
    success = asyncio.run(direct_queue_test())
    sys.exit(0 if success else 1)
