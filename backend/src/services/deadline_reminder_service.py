"""
Deadline Reminder Service for DataTrack.
Monitors document deadlines and sends proactive email notifications to users.
"""

import logging
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
from dataclasses import dataclass

from ..clients.supabase_client import get_supabase_admin
from .notification_service import NotificationService, NotificationRecipient

logger = logging.getLogger(__name__)


@dataclass
class DeadlineDocument:
    """Document with approaching deadline."""
    id: str
    title: str
    filename: str
    category: str
    priority: int
    deadline: datetime
    reminder_days_before: int
    created_by: str
    created_at: datetime
    summary: Optional[str] = None


class DeadlineReminderService:
    """
    Service to check and send deadline reminders for documents.
    Runs as a background task to notify users about upcoming deadlines.
    """

    def __init__(self):
        self.notification_service = NotificationService()
        self.supabase = get_supabase_admin()

    async def check_and_send_reminders(self) -> Dict[str, Any]:
        """
        Check all documents with approaching deadlines and send reminders.

        Returns:
            Statistics about reminders sent
        """
        try:
            logger.info("🔔 Starting deadline reminder check...")

            # Get documents with upcoming deadlines
            upcoming_documents = self._get_documents_with_upcoming_deadlines()

            if not upcoming_documents:
                logger.info("✅ No documents with upcoming deadlines found")
                return {
                    "success": True,
                    "total_checked": 0,
                    "reminders_sent": 0,
                    "failed": 0
                }

            logger.info(f"📋 Found {len(upcoming_documents)} documents with upcoming deadlines")

            # Send reminders for each document
            sent_count = 0
            failed_count = 0

            for doc in upcoming_documents:
                try:
                    success = await self._send_deadline_reminder(doc)
                    if success:
                        sent_count += 1
                        # Mark reminder as sent in database
                        self._mark_reminder_sent(doc.id)
                    else:
                        failed_count += 1
                except Exception as e:
                    logger.error(f"❌ Failed to send reminder for document {doc.id}: {e}")
                    failed_count += 1

            result = {
                "success": True,
                "total_checked": len(upcoming_documents),
                "reminders_sent": sent_count,
                "failed": failed_count,
                "checked_at": datetime.utcnow().isoformat()
            }

            logger.info(f"✅ Deadline reminder check complete: {result}")
            return result

        except Exception as e:
            logger.error(f"❌ Deadline reminder check failed: {e}")
            return {
                "success": False,
                "error": str(e),
                "total_checked": 0,
                "reminders_sent": 0,
                "failed": 0
            }

    def _get_documents_with_upcoming_deadlines(self) -> List[DeadlineDocument]:
        """
        Query database for documents with deadlines approaching.

        Returns:
            List of documents needing reminders
        """
        try:
            current_time = datetime.utcnow()

            # Query documents with:
            # 1. Deadline is set (not null)
            # 2. Deadline is in the future
            # 3. Reminder not yet sent
            # 4. Current time is within reminder window

            response = self.supabase.table("documents").select(
                "id, title, filename, category, priority, deadline, "
                "reminder_days_before, reminder_sent, created_by, created_at, summary"
            ).not_.is_("deadline", "null").eq("reminder_sent", False).execute()

            if not response.data:
                return []

            # Filter documents where we should send reminder now
            documents_to_remind = []

            for doc_data in response.data:
                try:
                    deadline = datetime.fromisoformat(doc_data["deadline"].replace("Z", "+00:00"))
                    reminder_days = doc_data.get("reminder_days_before", 3)

                    # Calculate reminder date
                    reminder_date = deadline - timedelta(days=reminder_days)

                    # Check if we should send reminder now
                    # Send if current time is past reminder date and before deadline
                    if reminder_date <= current_time < deadline:
                        documents_to_remind.append(DeadlineDocument(
                            id=doc_data["id"],
                            title=doc_data.get("title") or doc_data["filename"],
                            filename=doc_data["filename"],
                            category=doc_data.get("category", "UNKNOWN"),
                            priority=doc_data.get("priority", 5),
                            deadline=deadline,
                            reminder_days_before=reminder_days,
                            created_by=doc_data["created_by"],
                            created_at=datetime.fromisoformat(doc_data["created_at"].replace("Z", "+00:00")),
                            summary=doc_data.get("summary")
                        ))
                except Exception as e:
                    logger.warning(f"⚠️ Failed to parse document {doc_data.get('id')}: {e}")
                    continue

            return documents_to_remind

        except Exception as e:
            logger.error(f"❌ Failed to query documents with deadlines: {e}")
            return []

    async def _send_deadline_reminder(self, document: DeadlineDocument) -> bool:
        """
        Send deadline reminder notification for a document.

        Args:
            document: Document with approaching deadline

        Returns:
            True if reminder sent successfully
        """
        try:
            logger.info(f"📧 Sending deadline reminder for document: {document.id}")

            # Get recipients (document owner + relevant department)
            recipients = self._get_recipients_for_deadline(document)

            if not recipients:
                logger.warning(f"⚠️ No recipients found for document {document.id}")
                return False

            # Calculate days until deadline
            days_until_deadline = (document.deadline - datetime.utcnow()).days

            # Send email notifications
            success = await self.notification_service.send_deadline_reminder_email(
                recipients=recipients,
                document_id=document.id,
                document_title=document.title,
                category=document.category,
                priority=document.priority,
                deadline=document.deadline,
                days_until_deadline=days_until_deadline,
                summary=document.summary
            )

            if success:
                logger.info(f"✅ Deadline reminder sent for document {document.id} to {len(recipients)} recipients")

            return success

        except Exception as e:
            logger.error(f"❌ Failed to send deadline reminder for {document.id}: {e}")
            return False

    def _get_recipients_for_deadline(self, document: DeadlineDocument) -> List[NotificationRecipient]:
        """
        Get list of users who should receive deadline reminder.

        Args:
            document: Document with deadline

        Returns:
            List of notification recipients
        """
        recipients = []

        try:
            # 1. Get document owner/creator
            creator_response = self.supabase.table("users").select(
                "id, email, name, department, role"
            ).eq("id", document.created_by).eq("status", "active").execute()

            if creator_response.data:
                user = creator_response.data[0]
                recipients.append(NotificationRecipient(
                    user_id=user["id"],
                    email=user["email"],
                    name=user.get("name", "Unknown"),
                    department=user.get("department", "UNKNOWN"),
                    role=user.get("role", "user")
                ))

            # 2. Get department managers/supervisors for the document category
            if document.category:
                department_map = {
                    "SAFETY": ["SAFETY", "OPERATIONS"],
                    "ENGINEERING": ["ENGINEERING"],
                    "FINANCIAL": ["FINANCE"],
                    "MAINTENANCE": ["MAINTENANCE"],
                    "HR": ["HR"],
                    "LEGAL": ["LEGAL"],
                    "OPERATIONAL": ["OPERATIONS"],
                }

                target_departments = department_map.get(document.category, [])

                if target_departments:
                    dept_response = self.supabase.table("users").select(
                        "id, email, name, department, role"
                    ).in_("department", target_departments).in_(
                        "role", ["manager", "supervisor", "admin"]
                    ).eq("status", "active").execute()

                    if dept_response.data:
                        for user in dept_response.data:
                            # Avoid duplicates
                            if not any(r.user_id == user["id"] for r in recipients):
                                recipients.append(NotificationRecipient(
                                    user_id=user["id"],
                                    email=user["email"],
                                    name=user.get("name", "Unknown"),
                                    department=user.get("department", "UNKNOWN"),
                                    role=user.get("role", "manager")
                                ))

            # 3. For high priority documents, include executives
            if document.priority >= 8:
                exec_response = self.supabase.table("users").select(
                    "id, email, name, department, role"
                ).or_(
                    "designation.ilike.%Director%,designation.ilike.%MD%"
                ).eq("status", "active").execute()

                if exec_response.data:
                    for user in exec_response.data:
                        if not any(r.user_id == user["id"] for r in recipients):
                            recipients.append(NotificationRecipient(
                                user_id=user["id"],
                                email=user["email"],
                                name=user.get("name", "Unknown"),
                                department=user.get("department", "EXECUTIVE"),
                                role=user.get("role", "admin")
                            ))

            logger.info(f"📧 Found {len(recipients)} recipients for deadline reminder")
            return recipients

        except Exception as e:
            logger.error(f"❌ Failed to get recipients for deadline: {e}")
            return recipients

    def _mark_reminder_sent(self, document_id: str) -> bool:
        """
        Mark reminder as sent in database to avoid duplicate reminders.

        Args:
            document_id: Document ID

        Returns:
            True if updated successfully
        """
        try:
            self.supabase.table("documents").update({
                "reminder_sent": True,
                "updated_at": datetime.utcnow().isoformat()
            }).eq("id", document_id).execute()

            logger.info(f"✅ Marked reminder as sent for document {document_id}")
            return True

        except Exception as e:
            logger.error(f"❌ Failed to mark reminder as sent for {document_id}: {e}")
            return False

    async def get_upcoming_deadlines(
        self,
        days_ahead: int = 7,
        user_id: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """
        Get list of upcoming deadlines for display in dashboard.

        Args:
            days_ahead: Number of days to look ahead
            user_id: Optional user ID to filter documents

        Returns:
            List of documents with upcoming deadlines
        """
        try:
            current_time = datetime.utcnow()
            future_time = current_time + timedelta(days=days_ahead)

            query = self.supabase.table("documents").select(
                "id, title, filename, category, priority, deadline, "
                "reminder_days_before, created_by, summary"
            ).not_.is_("deadline", "null").gte(
                "deadline", current_time.isoformat()
            ).lte(
                "deadline", future_time.isoformat()
            )

            # Filter by user if specified
            if user_id:
                query = query.eq("created_by", user_id)

            response = query.order("deadline", desc=False).execute()

            if not response.data:
                return []

            # Format response
            upcoming = []
            for doc in response.data:
                deadline = datetime.fromisoformat(doc["deadline"].replace("Z", "+00:00"))
                days_until = (deadline - current_time).days

                upcoming.append({
                    "document_id": doc["id"],
                    "title": doc.get("title") or doc["filename"],
                    "category": doc.get("category", "UNKNOWN"),
                    "priority": doc.get("priority", 5),
                    "deadline": deadline.isoformat(),
                    "days_until_deadline": days_until,
                    "is_overdue": days_until < 0,
                    "summary": doc.get("summary")
                })

            return upcoming

        except Exception as e:
            logger.error(f"❌ Failed to get upcoming deadlines: {e}")
            return []
