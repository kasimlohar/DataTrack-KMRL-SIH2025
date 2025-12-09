"""
Task workflow service for DataTrack.
Handles task creation, assignment, status transitions, and audit trail.
"""

import asyncio
import functools
import logging
from datetime import datetime
from typing import Optional, List, Dict, Any, Tuple
from uuid import uuid4

from supabase import Client

from ..config.settings import get_settings
from ..clients.supabase_client import get_supabase_admin
from .sse_service import emit_notification

# Import notification service for email notifications
try:
    from .notification_service import get_notification_service
    NOTIFICATION_SERVICE_AVAILABLE = True
except ImportError:
    NOTIFICATION_SERVICE_AVAILABLE = False
    logger_temp = logging.getLogger(__name__)
    logger_temp.warning("Notification service not available - email notifications will be skipped")

logger = logging.getLogger(__name__)


# =============================================
# ASYNC HELPER FOR BLOCKING SUPABASE CALLS
# =============================================
async def run_sync(f, *args, **kwargs):
    """Run a synchronous function in a thread to avoid blocking the event loop."""
    return await asyncio.to_thread(functools.partial(f, *args, **kwargs))


# =============================================
# STATUS TRANSITION RULES
# =============================================
STATUS_TRANSITIONS = {
    "todo": ["assigned"],  # Only via assign_task
    "assigned": ["in_progress"],  # Assignee only
    "in_progress": ["submitted"],  # Assignee only
    "submitted": ["approved", "rejected"],  # Manager/officer only
    "rejected": ["in_progress"],  # Allow rework
    "approved": [],  # Terminal state
}

# Roles allowed to approve/reject
APPROVER_ROLES = ["admin", "manager", "officer"]


class TaskService:
    """Service for task workflow operations."""

    def __init__(self):
        self.settings = get_settings()
        self._supabase: Optional[Client] = None

    @property
    def supabase(self) -> Client:
        """Get or initialize Supabase admin client."""
        if self._supabase is None:
            self._supabase = get_supabase_admin()
        return self._supabase

    # =============================================
    # CORE TASK OPERATIONS
    # =============================================

    async def create_todo(
        self,
        document_id: str,
        creator_email: str,
        title: Optional[str] = None,
        description: Optional[str] = None,
        priority: int = 5,
        due_date: Optional[str] = None,
        payload: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Create a new task in 'todo' status.

        Args:
            document_id: Associated document ID
            creator_email: Email of task creator
            title: Task title (auto-generated if not provided)
            description: Task description
            priority: Priority 1-10 (default 5)
            due_date: ISO timestamp for due date
            payload: Additional metadata

        Returns:
            Dict containing task data

        Raises:
            Exception: If task creation fails
        """
        try:
            task_id = str(uuid4())

            # Auto-generate title if not provided
            if not title:
                # Fetch document title for better task name
                def _get_doc():
                    return self.supabase.table("documents").select("title, filename").eq("id", document_id).single().execute()
                doc_result = await run_sync(_get_doc)
                doc_title = doc_result.data.get("title") or doc_result.data.get("filename") if doc_result.data else "Document"
                title = f"Review: {doc_title}"

            # Insert task record
            task_data = {
                "id": task_id,
                "document_id": document_id,
                "title": title,
                "description": description,
                "creator_email": creator_email,
                "status": "todo",
                "priority": priority,
                "due_date": due_date,
                "payload": payload or {},
                "created_at": datetime.utcnow().isoformat(),
                "updated_at": datetime.utcnow().isoformat()
            }

            def _insert_task():
                return self.supabase.table("tasks").insert(task_data).execute()
            task_result = await run_sync(_insert_task)

            if not task_result.data:
                raise Exception("Failed to create task - no data returned")

            created_task = task_result.data[0]

            # Log initial event
            await self._log_task_event(
                task_id=task_id,
                actor_email=creator_email,
                action="created",
                comment=f"Task created for document {document_id}"
            )

            logger.info(f"Created task {task_id}: {title} by {creator_email}")
            return created_task

        except Exception as e:
            logger.error(f"Error creating task: {e}")
            raise

    async def assign_task(
        self,
        task_id: str,
        actor_email: str,
        actor_role: str,
        assignee_email: str,
        comment: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Assign a task to a user (requires manager role).

        Args:
            task_id: Task ID
            actor_email: Email of person assigning
            actor_role: Role of actor (must be manager/admin)
            assignee_email: Email of person to assign to
            comment: Optional comment

        Returns:
            Dict containing updated task data

        Raises:
            ValueError: If actor lacks permission or invalid transition
            Exception: If assignment fails
        """
        try:
            # RBAC check - only managers/admins can assign
            if actor_role not in ["admin", "manager"]:
                raise ValueError(f"User {actor_email} with role '{actor_role}' cannot assign tasks")

            # Get current task
            task = await self.get_task(task_id)
            if not task:
                raise ValueError(f"Task {task_id} not found")

            current_status = task["status"]

            # Validate transition
            if current_status not in ["todo", "rejected"]:
                raise ValueError(f"Cannot assign task in status '{current_status}'")

            # Update task
            update_data = {
                "assignee_email": assignee_email,
                "status": "assigned",
                "updated_at": datetime.utcnow().isoformat()
            }

            def _update_task():
                return self.supabase.table("tasks").update(update_data).eq("id", task_id).execute()
            result = await run_sync(_update_task)

            if not result.data:
                raise Exception("Failed to update task")

            updated_task = result.data[0]

            # Log event
            await self._log_task_event(
                task_id=task_id,
                actor_email=actor_email,
                action="assigned",
                from_status=current_status,
                to_status="assigned",
                comment=comment or f"Task assigned to {assignee_email}"
            )

            # Notify assignee via SSE (real-time)
            try:
                await emit_notification(
                    user_id=assignee_email,
                    notification_data={
                        "title": "New Task Assigned",
                        "message": f"You have been assigned: {task['title']}",
                        "level": "info",
                        "action_url": f"/tasks/{task_id}",
                        "task_id": task_id
                    }
                )
            except Exception as e:
                logger.warning(f"Failed to send SSE notification: {e}")
            
            # Send email notification (async, non-blocking)
            if NOTIFICATION_SERVICE_AVAILABLE:
                try:
                    notification_service = get_notification_service()
                    # Create a simple in-app notification (email for high priority only)
                    task_priority = task.get('priority', 5)
                    if task_priority >= 7:  # High priority tasks get email
                        asyncio.create_task(
                            notification_service.send_test_email(
                                recipient_email=assignee_email,
                                document_type=f"TASK_ASSIGNED",
                                priority=task_priority
                            )
                        )
                        logger.info(f"📧 Queued email notification for high-priority task assignment to {assignee_email}")
                except Exception as e:
                    logger.warning(f"Failed to queue email notification: {e}")

            logger.info(f"Task {task_id} assigned to {assignee_email} by {actor_email}")
            return updated_task

        except ValueError:
            raise
        except Exception as e:
            logger.error(f"Error assigning task {task_id}: {e}")
            raise

    async def change_status(
        self,
        task_id: str,
        actor_email: str,
        actor_role: str,
        to_status: str,
        comment: Optional[str] = None,
        payload: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Change task status with validation and authorization.

        Status transition rules:
        - todo -> assigned: Only via assign_task
        - assigned -> in_progress: Assignee only
        - in_progress -> submitted: Assignee only
        - submitted -> approved/rejected: Manager/officer only
        - rejected -> in_progress: Assignee only (rework)

        Args:
            task_id: Task ID
            actor_email: Email of person changing status
            actor_role: Role of actor
            to_status: Target status
            comment: Optional comment explaining change
            payload: Optional additional data to merge into task payload

        Returns:
            Dict containing updated task data

        Raises:
            ValueError: If transition not allowed or actor lacks permission
            Exception: If status change fails
        """
        try:
            # Get current task
            task = await self.get_task(task_id)
            if not task:
                raise ValueError(f"Task {task_id} not found")

            from_status = task["status"]
            assignee_email = task.get("assignee_email")

            # Validate transition exists
            if to_status not in STATUS_TRANSITIONS.get(from_status, []):
                raise ValueError(
                    f"Invalid transition from '{from_status}' to '{to_status}'. "
                    f"Allowed: {STATUS_TRANSITIONS.get(from_status, [])}"
                )

            # Authorization checks based on transition
            if to_status == "in_progress":
                # Only assignee can start work
                if actor_email != assignee_email:
                    raise ValueError(f"Only assignee {assignee_email} can move task to 'in_progress'")

            elif to_status == "submitted":
                # Only assignee can submit
                if actor_email != assignee_email:
                    raise ValueError(f"Only assignee {assignee_email} can submit task")

            elif to_status in ["approved", "rejected"]:
                # Only managers/officers can approve/reject
                if actor_role not in APPROVER_ROLES:
                    raise ValueError(
                        f"User {actor_email} with role '{actor_role}' cannot approve/reject tasks. "
                        f"Required roles: {APPROVER_ROLES}"
                    )

            # Prepare update data
            update_data = {
                "status": to_status,
                "updated_at": datetime.utcnow().isoformat()
            }

            # Merge payload if provided
            if payload:
                current_payload = task.get("payload") or {}
                merged_payload = {**current_payload, **payload}
                update_data["payload"] = merged_payload

            # Update task
            def _update_task():
                return self.supabase.table("tasks").update(update_data).eq("id", task_id).execute()
            result = await run_sync(_update_task)

            if not result.data:
                raise Exception("Failed to update task status")

            updated_task = result.data[0]

            # Log event (status change is auto-logged by trigger, but we add comment)
            await self._log_task_event(
                task_id=task_id,
                actor_email=actor_email,
                action="status_changed",
                from_status=from_status,
                to_status=to_status,
                comment=comment
            )

            # Send notifications based on status change
            try:
                if to_status == "submitted":
                    # Notify manager/creator that task is ready for review
                    creator_email = task.get("creator_email")
                    if creator_email:
                        # SSE notification (real-time)
                        await emit_notification(
                            user_id=creator_email,
                            notification_data={
                                "title": "Task Submitted",
                                "message": f"{assignee_email} submitted: {task['title']}",
                                "level": "info",
                                "action_url": f"/tasks/{task_id}",
                                "task_id": task_id
                            }
                        )
                        
                        # Email notification for submission (always send to creator/manager)
                        if NOTIFICATION_SERVICE_AVAILABLE:
                            try:
                                notification_service = get_notification_service()
                                asyncio.create_task(
                                    notification_service.send_test_email(
                                        recipient_email=creator_email,
                                        document_type="TASK_SUBMITTED",
                                        priority=task.get('priority', 5)
                                    )
                                )
                                logger.info(f"📧 Queued email notification for task submission to {creator_email}")
                            except Exception as e:
                                logger.warning(f"Failed to queue email notification: {e}")

                elif to_status == "approved":
                    # Notify assignee of approval
                    if assignee_email:
                        # SSE notification (real-time)
                        await emit_notification(
                            user_id=assignee_email,
                            notification_data={
                                "title": "Task Approved",
                                "message": f"Your task was approved: {task['title']}",
                                "level": "success",
                                "action_url": f"/tasks/{task_id}",
                                "task_id": task_id
                            }
                        )
                        
                        # Email notification for approval (positive feedback)
                        if NOTIFICATION_SERVICE_AVAILABLE:
                            try:
                                notification_service = get_notification_service()
                                asyncio.create_task(
                                    notification_service.send_test_email(
                                        recipient_email=assignee_email,
                                        document_type="TASK_APPROVED",
                                        priority=task.get('priority', 5)
                                    )
                                )
                                logger.info(f"📧 Queued email notification for task approval to {assignee_email}")
                            except Exception as e:
                                logger.warning(f"Failed to queue email notification: {e}")

                elif to_status == "rejected":
                    # Notify assignee of rejection
                    if assignee_email:
                        # SSE notification (real-time)
                        await emit_notification(
                            user_id=assignee_email,
                            notification_data={
                                "title": "Task Rejected",
                                "message": f"Task requires revision: {task['title']}",
                                "level": "warning",
                                "action_url": f"/tasks/{task_id}",
                                "task_id": task_id
                            }
                        )
                        
                        # Email notification for rejection (important - needs action)
                        if NOTIFICATION_SERVICE_AVAILABLE:
                            try:
                                notification_service = get_notification_service()
                                asyncio.create_task(
                                    notification_service.send_test_email(
                                        recipient_email=assignee_email,
                                        document_type="TASK_REJECTED",
                                        priority=max(task.get('priority', 5), 7)  # Bump priority for rejections
                                    )
                                )
                                logger.info(f"📧 Queued email notification for task rejection to {assignee_email}")
                            except Exception as e:
                                logger.warning(f"Failed to queue email notification: {e}")

            except Exception as e:
                logger.warning(f"Failed to send SSE notification: {e}")

            logger.info(f"Task {task_id} status changed: {from_status} -> {to_status} by {actor_email}")
            return updated_task

        except ValueError:
            raise
        except Exception as e:
            logger.error(f"Error changing status for task {task_id}: {e}")
            raise

    async def get_task(self, task_id: str) -> Optional[Dict[str, Any]]:
        """
        Get task by ID.

        Args:
            task_id: Task ID

        Returns:
            Dict containing task data or None if not found
        """
        try:
            def _get_task():
                return self.supabase.table("tasks").select("*").eq("id", task_id).is_("deleted_at", None).single().execute()
            result = await run_sync(_get_task)

            if result.data:
                return result.data
            return None

        except Exception as e:
            logger.error(f"Error getting task {task_id}: {e}")
            return None

    async def list_tasks(
        self,
        user_email: str,
        user_role: str,
        filters: Optional[Dict[str, Any]] = None
    ) -> Tuple[List[Dict[str, Any]], int]:
        """
        List tasks for a user with optional filters.

        Args:
            user_email: User email for filtering
            user_role: User role (admin/manager see all, others see assigned/created)
            filters: Optional filters:
                - status: Filter by status
                - assignee_email: Filter by assignee
                - creator_email: Filter by creator
                - document_id: Filter by document
                - priority_min: Minimum priority
                - priority_max: Maximum priority
                - page: Page number (1-indexed)
                - page_size: Results per page

        Returns:
            Tuple of (tasks list, total count)
        """
        try:
            filters = filters or {}
            page = filters.get("page", 1)
            page_size = filters.get("page_size", 20)

            # Build query
            query = self.supabase.table("tasks").select("*", count="exact")

            # Filter out soft-deleted tasks
            query = query.is_("deleted_at", None)

            # Role-based filtering
            if user_role not in ["admin", "manager"]:
                # Regular users only see tasks they created or are assigned to
                query = query.or_(f"creator_email.eq.{user_email},assignee_email.eq.{user_email}")
            # Admins/managers see all tasks by default

            # Apply filters
            if "status" in filters:
                query = query.eq("status", filters["status"])

            if "assignee_email" in filters:
                query = query.eq("assignee_email", filters["assignee_email"])

            if "creator_email" in filters:
                query = query.eq("creator_email", filters["creator_email"])

            if "document_id" in filters:
                query = query.eq("document_id", filters["document_id"])

            if "priority_min" in filters:
                query = query.gte("priority", filters["priority_min"])

            if "priority_max" in filters:
                query = query.lte("priority", filters["priority_max"])

            # Sorting
            sort_by = filters.get("sort_by", "created_at")
            sort_order = filters.get("sort_order", "desc")
            query = query.order(sort_by, desc=(sort_order == "desc"))

            # Pagination
            offset = (page - 1) * page_size
            query = query.range(offset, offset + page_size - 1)

            # Execute query
            def _execute_query():
                return query.execute()
            result = await run_sync(_execute_query)

            tasks = result.data or []
            total_count = result.count or 0

            logger.info(f"Listed {len(tasks)} tasks for user {user_email} (total: {total_count})")
            return tasks, total_count

        except Exception as e:
            logger.error(f"Error listing tasks: {e}")
            return [], 0

    async def get_task_timeline(self, task_id: str) -> List[Dict[str, Any]]:
        """
        Get full event timeline for a task.

        Args:
            task_id: Task ID

        Returns:
            List of task events ordered by created_at
        """
        try:
            def _get_events():
                return (
                    self.supabase.table("task_events")
                    .select("*")
                    .eq("task_id", task_id)
                    .order("created_at", desc=False)
                    .execute()
                )
            result = await run_sync(_get_events)

            events = result.data or []
            logger.info(f"Retrieved {len(events)} events for task {task_id}")
            return events

        except Exception as e:
            logger.error(f"Error getting task timeline {task_id}: {e}")
            return []

    async def add_comment(
        self,
        task_id: str,
        actor_email: str,
        comment: str
    ) -> Dict[str, Any]:
        """
        Add a comment to a task.

        Args:
            task_id: Task ID
            actor_email: Email of commenter
            comment: Comment text

        Returns:
            Dict containing event data
        """
        try:
            event = await self._log_task_event(
                task_id=task_id,
                actor_email=actor_email,
                action="commented",
                comment=comment
            )

            logger.info(f"Comment added to task {task_id} by {actor_email}")
            return event

        except Exception as e:
            logger.error(f"Error adding comment to task {task_id}: {e}")
            raise

    # =============================================
    # INTERNAL HELPERS
    # =============================================

    async def _log_task_event(
        self,
        task_id: str,
        actor_email: str,
        action: str,
        from_status: Optional[str] = None,
        to_status: Optional[str] = None,
        comment: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Log a task event to audit trail.

        Args:
            task_id: Task ID
            actor_email: Email of actor
            action: Action type (created, assigned, status_changed, commented)
            from_status: Previous status (for status_changed)
            to_status: New status (for status_changed)
            comment: Optional comment
            metadata: Additional event metadata

        Returns:
            Dict containing event data
        """
        try:
            event_data = {
                "id": str(uuid4()),
                "task_id": task_id,
                "actor_email": actor_email,
                "action": action,
                "from_status": from_status,
                "to_status": to_status,
                "comment": comment,
                "metadata": metadata or {},
                "created_at": datetime.utcnow().isoformat()
            }

            def _insert_event():
                return self.supabase.table("task_events").insert(event_data).execute()
            result = await run_sync(_insert_event)

            if not result.data:
                raise Exception("Failed to log task event")

            return result.data[0]

        except Exception as e:
            logger.error(f"Error logging task event: {e}")
            # Don't fail the main operation if event logging fails
            return {}


# =============================================
# SERVICE FACTORY
# =============================================
_task_service_instance: Optional[TaskService] = None


def get_task_service() -> TaskService:
    """Get singleton TaskService instance."""
    global _task_service_instance
    if _task_service_instance is None:
        _task_service_instance = TaskService()
    return _task_service_instance
