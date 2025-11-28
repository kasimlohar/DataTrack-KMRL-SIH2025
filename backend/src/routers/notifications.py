"""
Test endpoints for notification system demonstration.
"""

import logging
from typing import Optional
from fastapi import APIRouter, Depends, Query, HTTPException
from pydantic import BaseModel

from ..services.notification_service import get_notification_service
from ..utils.auth import optional_auth

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/notifications", tags=["notifications"])


class TestNotificationRequest(BaseModel):
    """Request model for testing notifications."""
    recipient_email: str
    test_type: str = "critical"  # "critical" or "routine"
    user_id: Optional[str] = None


@router.post("/test/critical")
async def test_critical_notification(
    user_id: str = Query("demo-user-123", description="User ID to send notification to"),
    recipient_email: str = Query("test@kmrl.gov.in", description="Email to send test notification to"),
    current_user: Optional[str] = Depends(optional_auth)
):
    """
    Test endpoint to send a CRITICAL priority notification.
    This simulates a high-priority safety document that triggers immediate alerts.
    """
    try:
        notification_service = get_notification_service()

        # Send critical test notification
        success = await notification_service.send_test_notification(
            user_id=user_id,
            recipient_email=recipient_email,
            test_type="critical"
        )

        return {
            "success": success,
            "message": f"Critical test notification sent to {user_id} ({recipient_email})",
            "details": {
                "type": "CRITICAL SAFETY INCIDENT",
                "priority": 9,
                "channels": ["email", "in_app"],
                "recipients": ["Safety Officer", "Operations Manager", "Managing Director"]
            }
        }

    except Exception as e:
        logger.error(f"Failed to send critical test notification: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to send test notification: {str(e)}")


@router.post("/test/routine")
async def test_routine_notification(
    user_id: str = Query("demo-user-123", description="User ID to send notification to"),
    recipient_email: str = Query("test@kmrl.gov.in", description="Email to send test notification to"),
    current_user: Optional[str] = Depends(optional_auth)
):
    """
    Test endpoint to send a ROUTINE priority notification.
    This simulates a normal document that only triggers in-app notifications.
    """
    try:
        notification_service = get_notification_service()

        # Send routine test notification
        success = await notification_service.send_test_notification(
            user_id=user_id,
            recipient_email=recipient_email,
            test_type="routine"
        )

        return {
            "success": success,
            "message": f"Routine test notification sent to {user_id} ({recipient_email})",
            "details": {
                "type": "ROUTINE MAINTENANCE REPORT",
                "priority": 4,
                "channels": ["in_app"],
                "recipients": ["Engineering Manager"]
            }
        }

    except Exception as e:
        logger.error(f"Failed to send routine test notification: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to send test notification: {str(e)}")


@router.get("/config")
async def get_notification_config(
    current_user: Optional[str] = Depends(optional_auth)
):
    """
    Get current notification configuration and status.
    """
    from ..config.settings import get_settings
    settings = get_settings()

    notification_service = get_notification_service()

    return {
        "email_enabled": bool(settings.RESEND_API_KEY),
        "notification_settings": {
            "enable_email_notifications": settings.ENABLE_EMAIL_NOTIFICATIONS,
            "critical_threshold": settings.CRITICAL_PRIORITY_THRESHOLD,
            "high_threshold": settings.HIGH_PRIORITY_THRESHOLD,
            "from_email": settings.FROM_EMAIL,
            "admin_email": settings.ADMIN_EMAIL
        },
        "routing_rules": {
            "SAFETY": ["Safety Officer", "Operations Manager", "MD (if critical)"],
            "ENGINEERING": ["Engineering Manager", "Technical Lead"],
            "FINANCIAL": ["Finance Officer", "Accounts Manager"],
            "MAINTENANCE": ["Maintenance Supervisor"],
            "HIGH_PRIORITY": ["System Administrator (always included)"]
        },
        "channels": {
            "critical": ["email", "in_app"],
            "high": ["email", "in_app"],
            "normal": ["in_app"]
        }
    }


@router.post("/test/upload-and-notify")
async def test_upload_and_notify(
    document_title: str = Query("URGENT Safety Incident Report.pdf", description="Document title to simulate"),
    category: str = Query("SAFETY", description="Document category"),
    priority: int = Query(9, ge=1, le=10, description="Priority score (1-10)"),
    user_id: str = Query("demo-user-123", description="User ID"),
    current_user: Optional[str] = Depends(optional_auth)
):
    """
    Simulate a complete document upload and processing workflow with notifications.
    This endpoint simulates the entire pipeline without actually processing a document.
    """
    try:
        notification_service = get_notification_service()

        # Simulate document processing completion
        document_id = f"test-doc-{category.lower()}-{priority}"

        success = await notification_service.notify_document_processed(
            document_id=document_id,
            document_title=document_title,
            category=category,
            priority=priority,
            summary=f"Simulated {category.lower()} document processed with priority {priority}/10. This is a test of the complete notification workflow including email alerts and in-app notifications.",
            user_id=user_id,
            confidence=0.92
        )

        # Also send SSE events to simulate real processing
        from ..services.sse_service import emit_document_processed, emit_job_progress

        # Simulate job completion
        await emit_job_progress(user_id, {
            "id": f"job-{document_id}",
            "document_id": document_id,
            "status": "SUCCESS",
            "progress": 100,
            "stage": "completed",
            "message": "Test document processing completed"
        })

        # Emit document processed event
        await emit_document_processed(user_id, {
            "id": document_id,
            "title": document_title,
            "category": category,
            "status": "COMPLETED",
            "priority": priority,
            "summary": f"Test {category.lower()} document processed successfully",
            "confidence": 0.92
        })

        return {
            "success": success,
            "document_id": document_id,
            "message": f"Simulated processing of {document_title}",
            "processing_results": {
                "title": document_title,
                "category": category,
                "priority": priority,
                "confidence": 0.92,
                "notifications_sent": success
            },
            "routing_applied": notification_service._get_recipients_for_document(category, priority),
            "notification_config": notification_service._get_notification_config(priority)
        }

    except Exception as e:
        logger.error(f"Failed to simulate document processing: {e}")
        raise HTTPException(status_code=500, detail=f"Simulation failed: {str(e)}")


@router.post("/test/email-only")
async def test_email_only(
    recipient_email: str = Query("safety.officer@kmrl.gov.in", description="Recipient email"),
    document_type: str = Query("SAFETY", description="Document type"),
    priority: int = Query(9, ge=1, le=10, description="Priority level"),
    current_user: Optional[str] = Depends(optional_auth)
):
    """
    Test email notifications only (no SSE/in-app).
    Useful for verifying email templates and delivery.
    """
    try:
        from ..services.notification_service import NotificationService, NotificationRecipient
        from datetime import datetime

        notification_service = get_notification_service()

        # Create test recipient
        recipient = NotificationRecipient(
            user_id="test-user",
            email=recipient_email,
            name="Test User",
            department=document_type,
            role="OFFICER"
        )

        # Create test notification data
        notification_data = {
            "document_id": f"test-email-{datetime.utcnow().isoformat()}",
            "title": f"Test {document_type} Document - Priority {priority}",
            "category": document_type,
            "priority": priority,
            "summary": f"This is a test email notification for a {document_type} document with priority level {priority}. The notification system is working correctly.",
            "confidence": 0.95,
            "processed_at": datetime.utcnow().isoformat(),
            "action_url": "/documents/test-email"
        }

        # Get notification config
        config = notification_service._get_notification_config(priority)

        # Send email only
        if notification_service.resend_client:
            success = await notification_service._send_email_notifications(
                [recipient], notification_data, config
            )
        else:
            success = False

        return {
            "success": success,
            "message": f"Email test sent to {recipient_email}",
            "email_client_available": bool(notification_service.resend_client),
            "notification_data": notification_data,
            "config": config
        }

    except Exception as e:
        logger.error(f"Failed to send test email: {e}")
        raise HTTPException(status_code=500, detail=f"Email test failed: {str(e)}")
