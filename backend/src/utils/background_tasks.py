"""
Background Tasks for DataTrack.
Handles periodic tasks like deadline reminders using asyncio.
"""

import asyncio
import logging
from datetime import datetime
from typing import Optional

from ..services.deadline_reminder_service import DeadlineReminderService

logger = logging.getLogger(__name__)


class BackgroundTaskManager:
    """
    Manages background tasks that run periodically.
    Uses asyncio tasks instead of external schedulers.
    """

    def __init__(self):
        self.deadline_service = DeadlineReminderService()
        self.tasks = []
        self.running = False

    async def start(self):
        """Start all background tasks."""
        if self.running:
            logger.warning("Background tasks already running")
            return

        self.running = True
        logger.info("🚀 Starting background tasks...")

        # Start deadline reminder task (check every hour)
        deadline_task = asyncio.create_task(
            self._run_periodic_task(
                self._deadline_reminder_task,
                interval_seconds=3600,  # 1 hour
                task_name="deadline_reminders"
            )
        )
        self.tasks.append(deadline_task)

        logger.info(f"✅ Started {len(self.tasks)} background task(s)")

    async def stop(self):
        """Stop all background tasks."""
        logger.info("🛑 Stopping background tasks...")
        self.running = False

        # Cancel all tasks
        for task in self.tasks:
            task.cancel()

        # Wait for all tasks to complete
        await asyncio.gather(*self.tasks, return_exceptions=True)

        self.tasks.clear()
        logger.info("✅ All background tasks stopped")

    async def _run_periodic_task(
        self,
        task_func,
        interval_seconds: int,
        task_name: str
    ):
        """
        Run a task periodically at specified interval.

        Args:
            task_func: Async function to run
            interval_seconds: Interval between runs in seconds
            task_name: Name for logging
        """
        logger.info(f"📋 Starting periodic task: {task_name} (interval: {interval_seconds}s)")

        while self.running:
            try:
                logger.info(f"⏰ Running task: {task_name}")
                start_time = datetime.utcnow()

                # Run the task
                await task_func()

                # Calculate execution time
                execution_time = (datetime.utcnow() - start_time).total_seconds()
                logger.info(f"✅ Task {task_name} completed in {execution_time:.2f}s")

            except asyncio.CancelledError:
                logger.info(f"🛑 Task {task_name} cancelled")
                break
            except Exception as e:
                logger.error(f"❌ Error in task {task_name}: {e}", exc_info=True)

            # Wait for next interval
            try:
                await asyncio.sleep(interval_seconds)
            except asyncio.CancelledError:
                logger.info(f"🛑 Task {task_name} sleep cancelled")
                break

        logger.info(f"📋 Periodic task stopped: {task_name}")

    async def _deadline_reminder_task(self):
        """Periodic task to check and send deadline reminders."""
        try:
            result = await self.deadline_service.check_and_send_reminders()

            if result["success"]:
                logger.info(
                    f"📧 Deadline reminders: {result['reminders_sent']} sent, "
                    f"{result['failed']} failed, {result['total_checked']} checked"
                )
            else:
                logger.error(f"❌ Deadline reminder task failed: {result.get('error')}")

        except Exception as e:
            logger.error(f"❌ Exception in deadline reminder task: {e}", exc_info=True)

    async def run_deadline_check_now(self):
        """Manually trigger deadline reminder check (for testing/admin)."""
        logger.info("🔔 Manual deadline reminder check triggered")
        await self._deadline_reminder_task()


# Singleton instance
_task_manager: Optional[BackgroundTaskManager] = None


def get_task_manager() -> BackgroundTaskManager:
    """Get background task manager singleton."""
    global _task_manager
    if _task_manager is None:
        _task_manager = BackgroundTaskManager()
    return _task_manager
