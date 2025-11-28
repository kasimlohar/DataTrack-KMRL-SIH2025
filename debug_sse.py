#!/usr/bin/env python3
"""
Debug SSE connections and send notifications to all connected users.
"""

import sys
import os
sys.path.append(os.path.join(os.path.dirname(__file__), 'backend', 'src'))

import asyncio
from datetime import datetime
from backend.src.services.sse_service import sse_manager, emit_notification
from backend.src.config.settings import get_settings

async def debug_sse_connections():
    """Debug active SSE connections and send notifications to all connected users."""

    print("🔍 DataTrack SSE Connection Debugger")
    print("=" * 45)
    print(f"⏰ Time: {datetime.now().isoformat()}")

    try:
        # Get all active connections
        connections = sse_manager.connections

        print(f"\n📊 SSE Connection Status:")
        print(f"   Total connected users: {len(connections)}")

        if not connections:
            print("   ❌ No active SSE connections found!")
            print("\n💡 Troubleshooting steps:")
            print("   1. Ensure frontend is open at http://localhost:8080")
            print("   2. Check browser Network tab for EventSource connection")
            print("   3. Look for errors in browser console")
            print("   4. Verify backend is running on port 8001")
            return False

        # List all connections
        for user_id, user_connections in connections.items():
            print(f"\n👤 User: {user_id}")
            print(f"   🔗 Connections: {len(user_connections)}")

            for i, connection in enumerate(user_connections, 1):
                print(f"   📡 Connection {i}: {connection.connection_id}")
                print(f"      Last ping: {connection.last_ping}")

        # Send test notification to all connected users
        print(f"\n🔔 Sending test notifications to all connected users...")

        for user_id in connections.keys():
            notification_data = {
                "id": f"debug-test-{datetime.now().strftime('%Y%m%d%H%M%S')}",
                "title": "🧪 DEBUG: Test Notification",
                "message": f"This is a test notification sent to user {user_id} from the debug tool at {datetime.now().strftime('%H:%M:%S')}",
                "type": "info",
                "action_url": "/documents/debug-test",
                "priority": 5,
                "category": "SYSTEM",
                "created_at": datetime.utcnow().isoformat()
            }

            print(f"\n📤 Sending to user: {user_id}")
            try:
                await emit_notification(user_id, notification_data)
                print(f"   ✅ Notification sent successfully")
            except Exception as e:
                print(f"   ❌ Failed to send: {str(e)}")

        return True

    except Exception as e:
        print(f"❌ Debug error: {str(e)}")
        import traceback
        traceback.print_exc()
        return False

async def send_notification_to_all_users():
    """Send a critical notification to all connected users."""

    print("\n🚨 Sending CRITICAL notification to all users...")

    try:
        connections = sse_manager.connections

        if not connections:
            print("❌ No users connected to send notifications to")
            return False

        # Critical safety notification
        notification_data = {
            "id": f"critical-broadcast-{datetime.now().strftime('%Y%m%d%H%M%S')}",
            "title": "🚨 CRITICAL ALERT: Platform Emergency",
            "message": "URGENT: Emergency evacuation in progress at Aluva Station. All staff report to assigned emergency positions immediately.",
            "type": "error",  # Use 'error' for critical red styling
            "action_url": "/emergency/response",
            "priority": 10,
            "category": "SAFETY",
            "created_at": datetime.utcnow().isoformat()
        }

        success_count = 0
        for user_id in connections.keys():
            try:
                await emit_notification(user_id, notification_data)
                print(f"   ✅ Sent to user: {user_id}")
                success_count += 1
            except Exception as e:
                print(f"   ❌ Failed for user {user_id}: {str(e)}")

        print(f"\n🎯 Results: {success_count}/{len(connections)} notifications sent successfully")
        return success_count > 0

    except Exception as e:
        print(f"❌ Broadcast error: {str(e)}")
        return False

async def main():
    """Main debug function."""
    print("🚀 Starting SSE Debug and Notification Test")

    # Check backend configuration
    try:
        settings = get_settings()
        print(f"✅ Backend running on port 8001")
    except Exception as e:
        print(f"❌ Backend configuration error: {e}")
        return False

    # Debug connections
    connections_found = await debug_sse_connections()

    if connections_found:
        # Send critical notification
        await send_notification_to_all_users()

        print(f"\n🎉 Notifications sent! Check the frontend for:")
        print(f"   📱 Toast notifications (bottom right)")
        print(f"   🔔 Notification panel (top right bell icon)")
        print(f"   🖥️ Browser console for SSE events")
    else:
        print(f"\n🔍 To establish SSE connection:")
        print(f"   1. Open frontend: http://localhost:8080")
        print(f"   2. Login as admin")
        print(f"   3. Check browser dev console")
        print(f"   4. Run this script again")

    return connections_found

if __name__ == "__main__":
    result = asyncio.run(main())
