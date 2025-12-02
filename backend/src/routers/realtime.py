# realtime.py
"""
Real-time SSE endpoints for document processing updates (simplified).
- Keeps public SSE subscription: GET /api/realtime/updates
- Keeps status endpoint: GET /api/realtime/status
- Replaces multiple test endpoints with a single admin-only:
    POST /api/internal/realtime/test-event
  which can emit a document_processed or notification event to a target user.
"""
import logging
from fastapi import APIRouter, Depends, HTTPException, Query, Body
from fastapi.responses import StreamingResponse
from typing import Optional, Dict, Any

from ..utils.auth import optional_auth, AuthUser
from ..services.sse_service import sse_manager, create_sse_response, emit_document_processed, emit_notification

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/realtime", tags=["realtime"])


@router.get("/updates")
async def realtime_updates(
    user: Optional[AuthUser] = Depends(optional_auth),
    client_id: Optional[str] = Query(None, description="Optional client identifier")
) -> StreamingResponse:
    """
    Subscribe to real-time updates via Server-Sent Events (SSE).
    If an authenticated user exists, events are scoped to that user; otherwise client_id may be used for demo.
    """
    effective_user_id = user.id if user else (client_id or "anonymous")

    try:
        connection = sse_manager.add_connection(effective_user_id)
        logger.info(f"New SSE subscription user={effective_user_id} connection={connection.connection_id}")
        return await create_sse_response(connection)
    except Exception as e:
        logger.exception("Failed to establish SSE connection")
        raise HTTPException(status_code=500, detail="Failed to establish real-time connection")


@router.get("/status")
async def realtime_status(user: Optional[AuthUser] = Depends(optional_auth)):
    """Return basic statistics about SSE connections (safe, lightweight)."""
    total = sse_manager.get_connection_count()
    user_connections = sse_manager.get_user_connection_count(user.id) if user else 0
    return {"total_connections": total, "user_connections": user_connections, "user_id": user.id if user else "anonymous"}


# -------------------------
# Admin-only internal test event endpoint
# -------------------------
class TestEventRequest(Dict[str, Any]):
    """
    Expected JSON body:
      {
        "event_type": "document_processed" | "notification",
        "user_id": "target-user-id",
        "payload": { ... event payload ... }
      }
    """
    pass

@router.post("/internal/test-event")
async def internal_test_event(
    body: Dict[str, Any] = Body(..., description="Test event payload"),
    current_user = Depends(lambda: None)  # we'll resolve optional_auth inside
):
    """
    Admin-only endpoint to emit test SSE events.
    Use only in dev/demo. Requires an admin-authenticated user.
    """
    # resolve optional auth
    user = await optional_auth()
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    # require admin role
    role = getattr(user, "role", None) or getattr(user, "app_role", None) or "user"
    if role != "admin":
        raise HTTPException(status_code=403, detail="Admin role required for internal test endpoint")

    event_type = body.get("event_type")
    target_user = body.get("user_id")
    payload = body.get("payload", {})

    if not event_type or not target_user:
        raise HTTPException(status_code=400, detail="Both 'event_type' and 'user_id' are required")

    try:
        if event_type == "document_processed":
            # payload should be a document dict — service will broadcast
            await emit_document_processed(target_user, payload)
            return {"success": True, "message": "document_processed event emitted", "user_id": target_user}
        elif event_type == "notification":
            await emit_notification(target_user, payload)
            return {"success": True, "message": "notification event emitted", "user_id": target_user}
        else:
            raise HTTPException(status_code=400, detail="Unsupported event_type")
    except Exception as e:
        logger.exception("Failed to emit test event")
        raise HTTPException(status_code=500, detail=f"Failed to emit test event: {str(e)}")
