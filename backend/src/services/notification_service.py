"""
Email and in-app notification service for DataTrack.
Handles multi-channel notifications based on priority and document type.
"""

import asyncio
import logging
from datetime import datetime
from typing import Dict, List, Optional, Any, Set
from dataclasses import dataclass
from enum import Enum

import httpx
from ..config.settings import get_settings
from .sse_service import emit_notification

logger = logging.getLogger(__name__)


class NotificationType(str, Enum):
    """Notification types."""
    INFO = "info"
    SUCCESS = "success"
    WARNING = "warning"
    ERROR = "error"
    CRITICAL = "critical"


class NotificationChannel(str, Enum):
    """Notification delivery channels."""
    EMAIL = "email"
    IN_APP = "in_app"
    SMS = "sms"  # For future implementation


@dataclass
class NotificationRecipient:
    """Notification recipient information."""
    user_id: str
    email: str
    name: str
    department: str
    role: str


@dataclass
class NotificationTemplate:
    """Email notification template."""
    subject: str
    html_content: str
    text_content: str


class NotificationService:
    """
    Handles email and in-app notifications for document processing.
    Routes notifications based on document category, priority, and KMRL business rules.
    """

    def __init__(self):
        self.settings = get_settings()
        self.resend_client = None

        # Initialize Resend client if API key available
        if self.settings.RESEND_API_KEY:
            self.resend_client = httpx.AsyncClient(
                base_url="https://api.resend.com",
                headers={
                    "Authorization": f"Bearer {self.settings.RESEND_API_KEY}",
                    "Content-Type": "application/json"
                },
                timeout=30.0
            )
            logger.info("✅ Resend email client initialized")
        else:
            logger.warning("⚠️ RESEND_API_KEY not configured - email notifications disabled")

    async def notify_document_processed(
        self,
        document_id: str,
        document_title: str,
        category: str,
        priority: int,
        summary: str,
        user_id: Optional[str] = None,
        confidence: float = 0.0
    ) -> bool:
        """
        Send notifications for a processed document based on priority and routing rules.

        Args:
            document_id: Document ID
            document_title: Document filename/title
            category: Document category (SAFETY, ENGINEERING, etc.)
            priority: Priority score (1-10)
            summary: AI-generated summary
            user_id: Uploader user ID
            confidence: AI confidence score

        Returns:
            bool: True if notifications sent successfully
        """
        try:
            logger.info(f"🔔 Processing notifications for document {document_id}, priority: {priority}")

            # Determine notification urgency and channels based on priority
            notification_config = self._get_notification_config(priority)

            # Get recipients based on category and priority
            recipients = self._get_recipients_for_document(category, priority)

            # Create notification data
            notification_data = {
                "document_id": document_id,
                "title": document_title,
                "category": category,
                "priority": priority,
                "summary": summary,
                "confidence": confidence,
                "processed_at": datetime.utcnow().isoformat(),
                "action_url": f"/documents/{document_id}"
            }

            success = True

            # Send in-app notifications via SSE (always)
            if user_id:
                await self._send_in_app_notification(user_id, notification_data, notification_config)

            # Send to all relevant recipients
            for recipient in recipients:
                await self._send_in_app_notification(recipient.user_id, notification_data, notification_config)

            # Send email notifications for high priority documents
            if (notification_config["send_email"] and
                self.settings.ENABLE_EMAIL_NOTIFICATIONS and
                self.resend_client):

                email_success = await self._send_email_notifications(
                    recipients, notification_data, notification_config
                )
                success = success and email_success

            logger.info(f"✅ Notifications sent for document {document_id} - Success: {success}")
            return success

        except Exception as e:
            logger.error(f"❌ Failed to send notifications for document {document_id}: {e}")
            return False

    def _get_notification_config(self, priority: int) -> Dict[str, Any]:
        """Get notification configuration based on priority level."""
        if priority >= self.settings.CRITICAL_PRIORITY_THRESHOLD:
            return {
                "urgency": "critical",
                "send_email": True,
                "channels": ["email", "in_app", "sms"],
                "retry_interval": 5 * 60,  # 5 minutes
                "notification_type": NotificationType.CRITICAL
            }
        elif priority >= self.settings.HIGH_PRIORITY_THRESHOLD:
            return {
                "urgency": "high",
                "send_email": True,
                "channels": ["email", "in_app"],
                "retry_interval": 30 * 60,  # 30 minutes
                "notification_type": NotificationType.WARNING
            }
        else:
            return {
                "urgency": "normal",
                "send_email": False,
                "channels": ["in_app"],
                "retry_interval": None,
                "notification_type": NotificationType.INFO
            }

    def _get_recipients_for_document(self, category: str, priority: int) -> List[NotificationRecipient]:
        """
        Get notification recipients based on document category and KMRL routing rules.

        For demo purposes, returns mock recipients.
        In production, this would query the user database.
        """
        recipients = []

        # KMRL routing rules
        if category == "SAFETY":
            recipients.extend([
                NotificationRecipient(
                    user_id="safety-officer-001",
                    email="safety.officer@kmrl.gov.in",
                    name="Safety Officer",
                    department="SAFETY",
                    role="OFFICER"
                ),
                NotificationRecipient(
                    user_id="ops-manager-001",
                    email="operations.manager@kmrl.gov.in",
                    name="Operations Manager",
                    department="OPERATIONS",
                    role="MANAGER"
                )
            ])

            # Critical safety issues go to MD
            if priority >= 9:
                recipients.append(NotificationRecipient(
                    user_id="md-kmrl",
                    email="md@kmrl.gov.in",
                    name="Managing Director",
                    department="EXECUTIVE",
                    role="MD"
                ))

        elif category == "ENGINEERING":
            recipients.extend([
                NotificationRecipient(
                    user_id="eng-manager-001",
                    email="engineering.manager@kmrl.gov.in",
                    name="Engineering Manager",
                    department="ENGINEERING",
                    role="MANAGER"
                ),
                NotificationRecipient(
                    user_id="tech-lead-001",
                    email="technical.lead@kmrl.gov.in",
                    name="Technical Lead",
                    department="ENGINEERING",
                    role="LEAD"
                )
            ])

        elif category == "FINANCIAL":
            recipients.extend([
                NotificationRecipient(
                    user_id="finance-officer-001",
                    email="finance.officer@kmrl.gov.in",
                    name="Finance Officer",
                    department="FINANCE",
                    role="OFFICER"
                ),
                NotificationRecipient(
                    user_id="accounts-manager-001",
                    email="accounts.manager@kmrl.gov.in",
                    name="Accounts Manager",
                    department="FINANCE",
                    role="MANAGER"
                )
            ])

        elif category == "MAINTENANCE":
            recipients.extend([
                NotificationRecipient(
                    user_id="maint-supervisor-001",
                    email="maintenance.supervisor@kmrl.gov.in",
                    name="Maintenance Supervisor",
                    department="MAINTENANCE",
                    role="SUPERVISOR"
                )
            ])

        # Always include admin for high priority documents
        if priority >= self.settings.HIGH_PRIORITY_THRESHOLD:
            recipients.append(NotificationRecipient(
                user_id="admin-001",
                email=self.settings.ADMIN_EMAIL,
                name="System Administrator",
                department="IT",
                role="ADMIN"
            ))

        return recipients

    async def _send_in_app_notification(
        self,
        user_id: str,
        notification_data: Dict[str, Any],
        config: Dict[str, Any]
    ):
        """Send in-app notification via SSE."""
        try:
            priority_label = self._get_priority_label(notification_data["priority"])

            await emit_notification(user_id, {
                "title": f"[{priority_label}] Document Processed",
                "message": f"{notification_data['title']} ({notification_data['category']}) - Priority: {notification_data['priority']}/10",
                "type": config["notification_type"].value,
                "action_url": notification_data["action_url"],
                "document_id": notification_data["document_id"],
                "priority": notification_data["priority"],
                "category": notification_data["category"]
            })

            logger.info(f"📱 In-app notification sent to user {user_id}")

        except Exception as e:
            logger.error(f"❌ Failed to send in-app notification to {user_id}: {e}")

    async def _send_email_notifications(
        self,
        recipients: List[NotificationRecipient],
        notification_data: Dict[str, Any],
        config: Dict[str, Any]
    ) -> bool:
        """Send email notifications to all recipients with rate limiting."""
        if not self.resend_client:
            logger.warning("⚠️ Email client not available - skipping email notifications")
            return False

        try:
            # Generate email template
            template = self._generate_email_template(notification_data, config)

            # Send emails with rate limiting (sequential to avoid 429 errors)
            results = []
            for i, recipient in enumerate(recipients):
                if i > 0:  # Add delay between emails to respect rate limits
                    await asyncio.sleep(self.settings.EMAIL_BATCH_DELAY)

                result = await self._send_single_email(recipient, template, notification_data)
                results.append(result)

            # Check results
            success_count = sum(1 for result in results if result is True)
            total_count = len(results)

            logger.info(f"📧 Email notifications: {success_count}/{total_count} sent successfully")

            # Return True if at least some emails were sent (graceful degradation)
            return success_count > 0

        except Exception as e:
            logger.error(f"❌ Failed to send email notifications: {e}")
            return False

    async def _send_single_email(
        self,
        recipient: NotificationRecipient,
        template: NotificationTemplate,
        notification_data: Dict[str, Any]
    ) -> bool:
        """Send email to a single recipient with improved error handling."""
        try:
            email_data = {
                "from": f"DataTrack Notifications <{self.settings.FROM_EMAIL}>",
                "to": [recipient.email],
                "subject": template.subject,
                "html": template.html_content,
                "text": template.text_content,
                "tags": [
                    {"name": "category", "value": notification_data["category"]},
                    {"name": "priority", "value": str(notification_data["priority"])},
                    {"name": "document_id", "value": notification_data["document_id"]}
                ]
            }

            response = await self.resend_client.post("/emails", json=email_data)

            if response.status_code == 200:
                logger.info(f"✅ Email sent to {recipient.email}")
                return True
            elif response.status_code == 429:
                logger.warning(f"⚠️ Rate limit exceeded for {recipient.email} - will retry later")
                # In production, this could be queued for retry
                return False
            elif response.status_code == 403:
                logger.warning(f"⚠️ Domain not verified for {recipient.email} - email skipped")
                # This is expected in demo mode with unverified domains
                return False
            else:
                logger.error(f"❌ Email failed to {recipient.email}: {response.status_code} - {response.text}")
                return False

        except Exception as e:
            logger.error(f"❌ Exception sending email to {recipient.email}: {e}")
            return False

    def _generate_email_template(
        self,
        notification_data: Dict[str, Any],
        config: Dict[str, Any]
    ) -> NotificationTemplate:
        """Generate email template based on notification data."""
        priority_label = self._get_priority_label(notification_data["priority"])
        priority_color = self._get_priority_color(notification_data["priority"])

        subject = f"[KMRL DataTrack] {priority_label} Document: {notification_data['title']}"

        # HTML email template
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <title>DataTrack Notification</title>
        </head>
        <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
            <div style="max-width: 600px; margin: 0 auto; background-color: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">

                <!-- Header -->
                <div style="background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%); color: white; padding: 24px; text-align: center;">
                    <h1 style="margin: 0; font-size: 24px; font-weight: bold;">DataTrack</h1>
                    <p style="margin: 8px 0 0 0; opacity: 0.9;">Kochi Metro Rail Limited</p>
                </div>

                <!-- Priority Badge -->
                <div style="padding: 20px 24px 0 24px;">
                    <div style="display: inline-block; background-color: {priority_color}; color: white; padding: 6px 12px; border-radius: 16px; font-size: 12px; font-weight: bold; text-transform: uppercase;">
                        {priority_label} PRIORITY
                    </div>
                </div>

                <!-- Content -->
                <div style="padding: 20px 24px;">
                    <h2 style="color: #1f2937; margin: 0 0 16px 0; font-size: 20px;">Document Processed Successfully</h2>

                    <div style="background-color: #f8fafc; border-left: 4px solid {priority_color}; padding: 16px; margin: 16px 0; border-radius: 4px;">
                        <p style="margin: 0 0 8px 0; font-weight: bold; color: #374151;">Document Details:</p>
                        <p style="margin: 4px 0; color: #6b7280;"><strong>Title:</strong> {notification_data['title']}</p>
                        <p style="margin: 4px 0; color: #6b7280;"><strong>Category:</strong> {notification_data['category']}</p>
                        <p style="margin: 4px 0; color: #6b7280;"><strong>Priority Score:</strong> {notification_data['priority']}/10</p>
                        <p style="margin: 4px 0; color: #6b7280;"><strong>Confidence:</strong> {notification_data['confidence']:.1%}</p>
                    </div>

                    <div style="background-color: #f0f9ff; border: 1px solid #e0f2fe; padding: 16px; margin: 16px 0; border-radius: 6px;">
                        <p style="margin: 0 0 8px 0; font-weight: bold; color: #0c4a6e;">AI Summary:</p>
                        <p style="margin: 0; color: #374151; line-height: 1.5;">{notification_data['summary']}</p>
                    </div>

                    <div style="margin: 24px 0; text-align: center;">
                        <a href="{self.settings.FRONTEND_URL or 'http://localhost:8080'}{notification_data['action_url']}"
                           style="display: inline-block; background-color: #1e40af; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
                            View Document
                        </a>
                    </div>

                    <hr style="border: 0; height: 1px; background-color: #e5e7eb; margin: 24px 0;">

                    <p style="margin: 0; color: #6b7280; font-size: 12px; text-align: center;">
                        This is an automated notification from DataTrack AI Document Processing System.<br>
                        Processed at: {notification_data['processed_at']}<br>
                        Document ID: {notification_data['document_id']}
                    </p>
                </div>
            </div>
        </body>
        </html>
        """

        # Plain text version
        text_content = f"""
DataTrack Notification - KMRL

{priority_label} PRIORITY DOCUMENT PROCESSED

Document Details:
- Title: {notification_data['title']}
- Category: {notification_data['category']}
- Priority: {notification_data['priority']}/10
- Confidence: {notification_data['confidence']:.1%}

Summary:
{notification_data['summary']}

View Document: {self.settings.FRONTEND_URL or 'http://localhost:8080'}{notification_data['action_url']}

---
This is an automated notification from DataTrack AI Document Processing System.
Processed at: {notification_data['processed_at']}
Document ID: {notification_data['document_id']}
        """.strip()

        return NotificationTemplate(
            subject=subject,
            html_content=html_content,
            text_content=text_content
        )

    def _get_priority_label(self, priority: int) -> str:
        """Get priority label for given priority score."""
        if priority >= 9:
            return "CRITICAL"
        elif priority >= 7:
            return "HIGH"
        elif priority >= 5:
            return "MEDIUM"
        elif priority >= 3:
            return "LOW"
        else:
            return "ROUTINE"

    def _get_priority_color(self, priority: int) -> str:
        """Get color code for priority level."""
        if priority >= 9:
            return "#dc2626"  # red-600
        elif priority >= 7:
            return "#ea580c"  # orange-600
        elif priority >= 5:
            return "#d97706"  # amber-600
        elif priority >= 3:
            return "#059669"  # emerald-600
        else:
            return "#6b7280"  # gray-500

    async def send_test_notification(
        self,
        user_id: str,
        recipient_email: str,
        test_type: str = "critical"
    ) -> bool:
        """Send a test notification for demonstration purposes."""
        logger.info(f"🧪 Sending test notification to {user_id} ({recipient_email})")

        # Create test document data based on type
        if test_type == "critical":
            test_data = {
                "document_id": "test-critical-001",
                "title": "URGENT: Safety Incident Report - Platform Emergency",
                "category": "SAFETY",
                "priority": 9,
                "summary": "Critical safety incident at Aluva Station requires immediate attention. Platform emergency protocols activated. Multiple departments need immediate coordination.",
                "confidence": 0.96,
                "processed_at": datetime.utcnow().isoformat(),
                "action_url": "/documents/test-critical-001"
            }
        else:
            test_data = {
                "document_id": "test-routine-001",
                "title": "Monthly Engineering Maintenance Report",
                "category": "ENGINEERING",
                "priority": 4,
                "summary": "Routine monthly maintenance activities completed successfully. All systems operational within normal parameters.",
                "confidence": 0.88,
                "processed_at": datetime.utcnow().isoformat(),
                "action_url": "/documents/test-routine-001"
            }

        # Send notifications
        return await self.notify_document_processed(
            document_id=test_data["document_id"],
            document_title=test_data["title"],
            category=test_data["category"],
            priority=test_data["priority"],
            summary=test_data["summary"],
            user_id=user_id,
            confidence=test_data["confidence"]
        )

    async def send_test_email(
        self,
        recipient_email: str,
        document_type: str = "TEST",
        priority: int = 8
    ) -> bool:
        """Send a simple test email directly."""
        logger.info(f"📧 Sending test email to {recipient_email}")

        if not self.resend_client:
            logger.warning("⚠️ Email client not available")
            return False

        try:
            # Create simple test recipient
            test_recipient = NotificationRecipient(
                user_id="test-user",
                email=recipient_email,
                name="Test User",
                department="Testing",
                role="admin"
            )

            # Create test notification data
            notification_data = {
                "document_id": "test-email-001",
                "title": f"Test Email - {document_type} Document",
                "category": document_type,
                "priority": priority,
                "summary": "This is a test email from DataTrack notification system. If you received this, the email service is working correctly!",
                "confidence": 1.0,
                "processed_at": datetime.utcnow().isoformat(),
                "action_url": "/test"
            }

            # Generate template and send
            config = self._get_notification_config(priority)
            template = self._generate_email_template(notification_data, config)
            result = await self._send_single_email(test_recipient, template, notification_data)

            return result

        except Exception as e:
            logger.error(f"❌ Failed to send test email: {e}")
            return False

    async def close(self):
        """Clean up resources."""
        if self.resend_client:
            await self.resend_client.aclose()


# Singleton instance
_notification_service: Optional[NotificationService] = None


def get_notification_service() -> NotificationService:
    """Get notification service singleton."""
    global _notification_service
    if _notification_service is None:
        _notification_service = NotificationService()
    return _notification_service
