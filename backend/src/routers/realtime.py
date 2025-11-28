"""
Real-time SSE endpoints for document processing updates.
"""

import logging
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from typing import Optional

from ..utils.auth import optional_auth, AuthUser
from ..services.sse_service import sse_manager, create_sse_response

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/realtime", tags=["realtime"])

@router.get("/updates")
async def realtime_updates(
    user: Optional[AuthUser] = Depends(optional_auth),
    client_id: Optional[str] = Query(None, description="Optional client identifier")
) -> StreamingResponse:
    """
    Subscribe to real-time updates via Server-Sent Events (SSE).

    Events emitted:
    - document_processed: When a document finishes processing
    - job_progress: Progress updates during document processing
    - notification: System notifications for the user
    """

    # For demo/testing, use client_id as user identifier if no auth
    # In production, you'd validate the client_id against the authenticated user
    effective_user_id = user.id if user else (client_id or "anonymous")

    try:
        # Create new SSE connection
        connection = sse_manager.add_connection(effective_user_id)

        logger.info(
            f"New SSE subscription: user={effective_user_id}, "
            f"connection={connection.connection_id}, client={client_id}"
        )

        # Return streaming response
        return await create_sse_response(connection)

    except Exception as e:
        logger.error(f"Failed to create SSE connection for user {effective_user_id}: {e}")
        raise HTTPException(
            status_code=500,
            detail="Failed to establish real-time connection"
        )

@router.get("/status")
async def realtime_status(
    user: Optional[AuthUser] = Depends(optional_auth)
):
    """Get status of real-time connections."""

    total_connections = sse_manager.get_connection_count()
    user_connections = 0

    if user:
        user_connections = sse_manager.get_user_connection_count(user.id)

    return {
        "total_connections": total_connections,
        "user_connections": user_connections,
        "user_id": user.id if user else "anonymous"
    }

@router.post("/test/document-processed")
async def test_document_processed(
    user_id: str = Query(..., description="User ID to send test event to"),
    current_user: Optional[AuthUser] = Depends(optional_auth)
):
    """
    Test endpoint to emit a sample document_processed event.
    For development/testing purposes only.
    """

    from ..services.sse_service import emit_document_processed

    # Sample document data
    test_document = {
        "id": "test-doc-123",
        "title": "Test Safety Inspection Report",
        "category": "SAFETY",
        "status": "COMPLETED",
        "priority": 8,
        "summary": "Test document processing completed successfully. All safety systems operational.",
        "confidence": 0.95
    }

    await emit_document_processed(user_id, test_document)

    return {
        "message": "Test document_processed event sent",
        "user_id": user_id,
        "document": test_document
    }

@router.post("/test/job-progress")
async def test_job_progress(
    user_id: str = Query(..., description="User ID to send test event to"),
    progress: int = Query(50, description="Progress percentage (0-100)"),
    stage: str = Query("processing", description="Current processing stage"),
    current_user: Optional[AuthUser] = Depends(optional_auth)
):
    """
    Test endpoint to emit a sample job_progress event.
    For development/testing purposes only.
    """

    from ..services.sse_service import emit_job_progress

    # Sample job data
    test_job = {
        "id": "job-456",
        "document_id": "doc-789",
        "status": "RUNNING",
        "progress": progress,
        "stage": stage,
        "message": f"Processing document: {stage} ({progress}% complete)"
    }

    await emit_job_progress(user_id, test_job)

    return {
        "message": "Test job_progress event sent",
        "user_id": user_id,
        "job": test_job
    }

@router.post("/test/notification")
async def test_notification(
    user_id: str = Query(..., description="User ID to send test event to"),
    title: str = Query("Test Notification", description="Notification title"),
    message: str = Query("This is a test notification", description="Notification message"),
    type: str = Query("info", description="Notification type: info, success, warning, error"),
    current_user: Optional[AuthUser] = Depends(optional_auth)
):
    """
    Test endpoint to emit a sample notification event.
    For development/testing purposes only.
    """

    from ..services.sse_service import emit_notification

    # Sample notification data
    test_notification = {
        "title": title,
        "message": message,
        "type": type,
        "action_url": "/documents"
    }

    await emit_notification(user_id, test_notification)

    return {
        "message": "Test notification event sent",
        "user_id": user_id,
        "notification": test_notification
    }
