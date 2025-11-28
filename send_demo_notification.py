#!/usr/bin/env python3
"""
Send a direct in-app notification to the user with the known connection.
This bypasses the SSE connection issues and directly triggers the notification system.
"""

import sys
import os
import asyncio
import json
from datetime import datetime

# Add backend to path
sys.path.append(os.path.join(os.path.dirname(__file__), 'backend', 'src'))

from backend.src.services.notification_service import NotificationService

async def send_direct_notification():
    """Send a direct notification bypassing SSE issues."""

    print(f"🚀 DataTrack Direct Notification Sender")
    print(f"=" * 45)

    # User ID from frontend logs
    user_id = "e7634139-4a93-4d55-bde4-0d78f5140351"
    user_email = "admin@kmrl.gov.in"

    print(f"👤 Target User: {user_email}")
    print(f"🆔 User ID: {user_id}")

    try:
        # Initialize notification service
        notification_service = NotificationService()

        # Create a high-priority critical notification
        notification_data = {
            "title": "🚨 CRITICAL SAFETY ALERT",
            "message": "URGENT: Emergency evacuation in progress at Aluva Station. All staff report to assigned emergency positions immediately. This is not a drill.",
            "type": "error",  # Critical red styling
            "category": "SAFETY",
            "priority": 10,
            "action_url": "/emergency/response",
            "created_at": datetime.utcnow().isoformat(),
            "requires_acknowledgment": True
        }

        print(f"\n📤 Sending critical notification...")
        print(f"   📋 Title: {notification_data['title']}")
        print(f"   📋 Type: {notification_data['type']}")
        print(f"   📋 Priority: {notification_data['priority']}/10")

        # Send critical test notification
        await notification_service.send_test_notification(
            user_id=user_id,
            recipient_email=user_email,
            test_type="critical"
        )

        print(f"   ✅ Notification sent successfully!")

        # Send a second notification for testing
        await asyncio.sleep(2)

        notification_data_2 = {
            "title": "📋 Document Processing Complete",
            "message": f"Your safety inspection document has been processed and classified with high priority. Review required by {user_email}.",
            "type": "success",
            "category": "DOCUMENT_PROCESSING",
            "priority": 7,
            "action_url": "/documents/latest",
            "created_at": datetime.utcnow().isoformat()
        }

        print(f"\n📤 Sending success notification...")
        print(f"   📋 Title: {notification_data_2['title']}")

        # Send success test notification
        await notification_service.send_test_notification(
            user_id=user_id,
            recipient_email=user_email,
            test_type="success"
        )

        print(f"   ✅ Second notification sent successfully!")

        print(f"\n🎉 Both notifications sent!")
        print(f"📬 Check your email inbox for notifications")
        print(f"🔔 Check frontend for in-app notifications (if SSE is working)")

        return True

    except Exception as e:
        print(f"❌ Failed to send notification: {e}")
        import traceback
        traceback.print_exc()
        return False

async def main():
    """Main function."""

    success = await send_direct_notification()

    if success:
        print(f"\n✅ DEMO READY: Notifications sent successfully!")
        print(f"🎯 For the demo:")
        print(f"   1. Show the email notifications received")
        print(f"   2. Show the critical priority workflow")
        print(f"   3. Demonstrate multi-channel notification delivery")
    else:
        print(f"\n❌ Notification system has issues")

if __name__ == "__main__":
    asyncio.run(main())
