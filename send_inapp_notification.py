#!/usr/bin/env python3
"""
Send in-app notification to specific connected user.
"""

import sys
import os
sys.path.append(os.path.join(os.path.dirname(__file__), 'backend', 'src'))

import asyncio
from datetime import datetime
from backend.src.services.notification_service import NotificationService
from backend.src.services.sse_service import emit_notification
from backend.src.config.settings import get_settings

async def send_notification_to_user():
    """Send in-app notification to the connected admin user."""

    # User ID from the SSE connection log
    user_id = "e7634139-4a93-4d55-bde4-0d78f5140351"
    user_email = "admin@kmrl.gov.in"

    print(f"🎯 Sending in-app notification to user: {user_email}")
    print(f"📱 User ID: {user_id}")
    print(f"⏰ Time: {datetime.now().isoformat()}")

    try:
        # Import the SSE manager to check connections
        from backend.src.services.sse_service import sse_manager

        # Check if user has active SSE connections
        if user_id in sse_manager.connections:
            connection_count = len(sse_manager.connections[user_id])
            print(f"\n🔗 Found {connection_count} active SSE connection(s) for user")
        else:
            print(f"\n⚠️ No active SSE connections found for user {user_id}")
            print("Available connections:")
            for uid, connections in sse_manager.connections.items():
                print(f"   - User {uid}: {len(connections)} connections")

        # Create critical safety incident notification
        notification_data = {
            "id": f"critical-{datetime.now().strftime('%Y%m%d%H%M%S')}",
            "title": "🚨 CRITICAL: Safety Incident at Aluva Station",
            "message": "Emergency evacuation completed. Fire department on site. Immediate coordination required with all departments.",
            "type": "critical",
            "action_url": "/documents/critical-safety-001",
            "document_id": "safety-incident-20251128",
            "priority": 10,
            "category": "SAFETY",
            "created_at": datetime.utcnow().isoformat()
        }

        print("\n🔔 Notification Details:")
        print(f"   Title: {notification_data['title']}")
        print(f"   Message: {notification_data['message']}")
        print(f"   Type: {notification_data['type']}")
        print(f"   Priority: {notification_data['priority']}/10")
        print(f"   Category: {notification_data['category']}")

        # Send the notification via SSE
        print(f"\n📡 Broadcasting notification to user {user_id}...")
        await emit_notification(user_id, notification_data)

        print("✅ In-app notification sent successfully!")
        print(f"📡 Notification broadcast completed for user: {user_email}")
        print("\n💡 If the notification doesn't appear in the frontend:")
        print("   1. Check browser dev console for SSE events")
        print("   2. Ensure frontend SSE connection is active")
        print("   3. Check Network tab for EventSource connection")

        return True

    except Exception as e:
        print(f"\n❌ Failed to send notification: {str(e)}")
        import traceback
        traceback.print_exc()
        return False

async def send_multiple_notifications():
    """Send multiple test notifications to demonstrate the system."""

    user_id = "e7634139-4a93-4d55-bde4-0d78f5140351"

    notifications = [
        {
            "title": "📄 Document Processed: Engineering Report",
            "message": "Monthly maintenance report has been processed and classified.",
            "type": "success",
            "priority": 5,
            "category": "ENGINEERING"
        },
        {
            "title": "⚠️ HIGH: Compliance Deadline Approaching",
            "message": "Safety audit documentation due in 3 days. Action required.",
            "type": "warning",
            "priority": 8,
            "category": "REGULATORY"
        },
        {
            "title": "🚨 CRITICAL: Platform Emergency",
            "message": "Fire alarm activated at Aluva Station. Emergency protocols active.",
            "type": "critical",
            "priority": 10,
            "category": "SAFETY"
        }
    ]

    print(f"\n🎯 Sending {len(notifications)} notifications to admin@kmrl.gov.in")
    print(f"📱 User ID: {user_id}")

    for i, notif in enumerate(notifications, 1):
        try:
            notification_data = {
                "id": f"test-{i}-{datetime.now().strftime('%Y%m%d%H%M%S')}",
                "title": notif["title"],
                "message": notif["message"],
                "type": notif["type"],
                "action_url": f"/documents/test-{i}",
                "priority": notif["priority"],
                "category": notif["category"],
                "created_at": datetime.utcnow().isoformat()
            }

            print(f"\n📨 Sending notification {i}/3:")
            print(f"   {notif['title']}")

            await emit_notification(user_id, notification_data)

            print(f"   ✅ Sent successfully")

            # Small delay between notifications
            await asyncio.sleep(1)

        except Exception as e:
            print(f"   ❌ Failed: {str(e)}")

    print(f"\n🎉 All notifications sent to admin@kmrl.gov.in!")

async def main():
    """Main function."""
    print("🚀 DataTrack In-App Notification Sender")
    print("=" * 45)

    # Check if backend is running
    try:
        settings = get_settings()
        print(f"✅ Backend configuration loaded")
    except Exception as e:
        print(f"❌ Backend configuration error: {e}")
        return False

    print("\nChoose notification type:")
    print("1. Single critical safety incident notification")
    print("2. Multiple test notifications (demo)")

    # For automation, let's send the critical notification
    choice = "1"

    if choice == "1":
        success = await send_notification_to_user()
    elif choice == "2":
        success = await send_multiple_notifications()
    else:
        print("Invalid choice")
        return False

    if success:
        print(f"\n🎯 Check the frontend dashboard for real-time notifications!")
        print(f"📱 User should see notifications in their notification panel")
        print(f"🌐 Frontend URL: http://localhost:8080")

    return success

if __name__ == "__main__":
    result = asyncio.run(main())
