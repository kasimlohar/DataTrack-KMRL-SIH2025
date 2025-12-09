"""
Tasks API router for DataTrack.
Handles task creation, assignment, status transitions, and queries.
"""

import logging
from typing import Optional, List, Dict, Any
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Depends, Query
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from ..routers.auth import get_current_user, require_role
from ..services.task_service import get_task_service, TaskService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/tasks", tags=["Tasks"])


# =============================================
# REQUEST/RESPONSE MODELS
# =============================================

class CreateTaskRequest(BaseModel):
    """Request model for creating a task."""
    document_id: str = Field(..., description="Associated document ID")
    title: Optional[str] = Field(None, description="Task title (auto-generated if not provided)")
    description: Optional[str] = Field(None, description="Task description")
    priority: int = Field(5, ge=1, le=10, description="Priority 1-10")
    due_date: Optional[str] = Field(None, description="ISO timestamp for due date")
    payload: Optional[Dict[str, Any]] = Field(None, description="Additional metadata")


class AssignTaskRequest(BaseModel):
    """Request model for assigning a task."""
    assignee_email: str = Field(..., description="Email of person to assign task to")
    comment: Optional[str] = Field(None, description="Optional comment about assignment")


class ChangeStatusRequest(BaseModel):
    """Request model for changing task status."""
    to_status: str = Field(..., description="Target status")
    comment: Optional[str] = Field(None, description="Optional comment explaining change")
    payload: Optional[Dict[str, Any]] = Field(None, description="Additional data to merge")


class AddCommentRequest(BaseModel):
    """Request model for adding a comment."""
    comment: str = Field(..., description="Comment text")


class TaskResponse(BaseModel):
    """Standard success response wrapper."""
    success: bool
    data: Any
    message: str


# =============================================
# HELPER FUNCTIONS
# =============================================

def make_success(data: Any, message: str = "Success") -> JSONResponse:
    """Create success response."""
    return JSONResponse(
        status_code=200,
        content={
            "success": True,
            "data": data,
            "message": message
        }
    )


def make_error(status_code: int, message: str) -> HTTPException:
    """Create error response."""
    raise HTTPException(status_code=status_code, detail=message)


def get_user_role(current_user: Dict[str, Any]) -> str:
    """Extract role from current user dict (handles both demo and JWT tokens)."""
    # Demo token format
    if current_user.get("auth_method") == "demo":
        return current_user.get("role", "user")

    # JWT token format (check app_metadata or user_metadata)
    role = (current_user.get("app_metadata") or {}).get("role") or \
           (current_user.get("user_metadata") or {}).get("role")

    return role or "user"


def get_user_email(current_user: Dict[str, Any]) -> str:
    """Extract email from current user dict."""
    return current_user.get("email", "unknown@example.com")


# =============================================
# ENDPOINTS
# =============================================

@router.post("", response_model=TaskResponse, summary="Create a new task")
async def create_task(
    request: CreateTaskRequest,
    task_service: TaskService = Depends(get_task_service),
    current_user: Dict = Depends(get_current_user)
):
    """
    Create a new task associated with a document.

    The task will be created in 'todo' status and can later be assigned to a user.
    """
    try:
        creator_email = get_user_email(current_user)

        task = await task_service.create_todo(
            document_id=request.document_id,
            creator_email=creator_email,
            title=request.title,
            description=request.description,
            priority=request.priority,
            due_date=request.due_date,
            payload=request.payload
        )

        return make_success(task, "Task created successfully")

    except Exception as e:
        logger.error(f"Error creating task: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.patch("/{task_id}/assign", response_model=TaskResponse, summary="Assign a task to a user")
async def assign_task(
    task_id: str,
    request: AssignTaskRequest,
    task_service: TaskService = Depends(get_task_service),
    current_user: Dict = Depends(require_role(["admin", "manager"]))
):
    """
    Assign a task to a user (requires manager or admin role).

    Changes task status from 'todo' to 'assigned' and notifies the assignee.
    """
    try:
        actor_email = get_user_email(current_user)
        actor_role = get_user_role(current_user)

        task = await task_service.assign_task(
            task_id=task_id,
            actor_email=actor_email,
            actor_role=actor_role,
            assignee_email=request.assignee_email,
            comment=request.comment
        )

        return make_success(task, f"Task assigned to {request.assignee_email}")

    except ValueError as e:
        # Permission or validation errors
        raise HTTPException(status_code=403, detail=str(e))
    except Exception as e:
        logger.error(f"Error assigning task {task_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.patch("/{task_id}/status", response_model=TaskResponse, summary="Change task status")
async def change_task_status(
    task_id: str,
    request: ChangeStatusRequest,
    task_service: TaskService = Depends(get_task_service),
    current_user: Dict = Depends(get_current_user)
):
    """
    Change task status with automatic validation and authorization.

    Status transitions:
    - assigned -> in_progress: Assignee only
    - in_progress -> submitted: Assignee only
    - submitted -> approved/rejected: Manager/officer only
    - rejected -> in_progress: Assignee only (rework)
    """
    try:
        actor_email = get_user_email(current_user)
        actor_role = get_user_role(current_user)

        task = await task_service.change_status(
            task_id=task_id,
            actor_email=actor_email,
            actor_role=actor_role,
            to_status=request.to_status,
            comment=request.comment,
            payload=request.payload
        )

        return make_success(task, f"Task status changed to {request.to_status}")

    except ValueError as e:
        # Permission or validation errors
        raise HTTPException(status_code=403, detail=str(e))
    except Exception as e:
        logger.error(f"Error changing status for task {task_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("", response_model=TaskResponse, summary="List tasks")
async def list_tasks(
    status: Optional[str] = Query(None, description="Filter by status"),
    assignee: Optional[str] = Query(None, description="Filter by assignee ('me' for current user)"),
    creator: Optional[str] = Query(None, description="Filter by creator ('me' for current user)"),
    document_id: Optional[str] = Query(None, description="Filter by document ID"),
    priority_min: Optional[int] = Query(None, ge=1, le=10, description="Minimum priority"),
    priority_max: Optional[int] = Query(None, ge=1, le=10, description="Maximum priority"),
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(20, ge=1, le=100, description="Results per page"),
    sort_by: Optional[str] = Query("created_at", description="Sort field"),
    sort_order: Optional[str] = Query("desc", description="Sort order (asc/desc)"),
    task_service: TaskService = Depends(get_task_service),
    current_user: Dict = Depends(get_current_user)
):
    """
    List tasks with optional filters.

    Regular users see tasks they created or are assigned to.
    Managers and admins see all tasks.

    Use assignee=me to filter tasks assigned to you.
    Use creator=me to filter tasks you created.
    """
    try:
        user_email = get_user_email(current_user)
        user_role = get_user_role(current_user)

        # Build filters dict
        filters = {
            "page": page,
            "page_size": page_size,
            "sort_by": sort_by,
            "sort_order": sort_order
        }

        if status:
            filters["status"] = status

        # Handle 'me' shorthand for assignee
        if assignee == "me":
            filters["assignee_email"] = user_email
        elif assignee:
            filters["assignee_email"] = assignee

        # Handle 'me' shorthand for creator
        if creator == "me":
            filters["creator_email"] = user_email
        elif creator:
            filters["creator_email"] = creator

        if document_id:
            filters["document_id"] = document_id

        if priority_min is not None:
            filters["priority_min"] = priority_min

        if priority_max is not None:
            filters["priority_max"] = priority_max

        # Get tasks from service
        tasks, total_count = await task_service.list_tasks(
            user_email=user_email,
            user_role=user_role,
            filters=filters
        )

        # Build response with pagination
        has_more = total_count > (page * page_size)
        response_data = {
            "tasks": tasks,
            "total": total_count,
            "page": page,
            "page_size": page_size,
            "has_more": has_more
        }

        return make_success(response_data, f"Found {total_count} tasks")

    except Exception as e:
        logger.error(f"Error listing tasks: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{task_id}", response_model=TaskResponse, summary="Get task details with timeline")
async def get_task(
    task_id: str,
    task_service: TaskService = Depends(get_task_service),
    current_user: Dict = Depends(get_current_user)
):
    """
    Get task details including full event timeline.

    Returns the task data along with all events (creation, assignment, status changes, comments).
    """
    try:
        user_email = get_user_email(current_user)
        user_role = get_user_role(current_user)

        # Get task
        task = await task_service.get_task(task_id)
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")

        # Authorization check - only creator, assignee, or admins/managers can view
        if user_role not in ["admin", "manager"]:
            if task.get("creator_email") != user_email and task.get("assignee_email") != user_email:
                raise HTTPException(status_code=403, detail="Not authorized to view this task")

        # Get timeline
        events = await task_service.get_task_timeline(task_id)

        response_data = {
            "task": task,
            "events": events,
            "event_count": len(events)
        }

        return make_success(response_data, "Task retrieved successfully")

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting task {task_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{task_id}/comments", response_model=TaskResponse, summary="Add comment to task")
async def add_comment(
    task_id: str,
    request: AddCommentRequest,
    task_service: TaskService = Depends(get_task_service),
    current_user: Dict = Depends(get_current_user)
):
    """
    Add a comment to a task.

    Users involved in the task (creator, assignee) can add comments.
    Managers and admins can comment on any task.
    """
    try:
        user_email = get_user_email(current_user)
        user_role = get_user_role(current_user)

        # Check if user has access to this task
        task = await task_service.get_task(task_id)
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")

        # Authorization check
        if user_role not in ["admin", "manager"]:
            if task.get("creator_email") != user_email and task.get("assignee_email") != user_email:
                raise HTTPException(status_code=403, detail="Not authorized to comment on this task")

        # Add comment
        event = await task_service.add_comment(
            task_id=task_id,
            actor_email=user_email,
            comment=request.comment
        )

        return make_success(event, "Comment added successfully")

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error adding comment to task {task_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))
