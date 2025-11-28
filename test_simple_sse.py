#!/usr/bin/env python3
"""
Simple in-app notification test - focused on direct SSE testing.
"""

import sys
import os
sys.path.append(os.path.join(os.path.dirname(__file__), 'backend', 'src'))

import asyncio
import json
import aiohttp
from datetime import datetime

async def test_sse_with_notification():
    """Test SSE connection and trigger notification via API."""

    print("🧪 Simple In-App Notification Test")
    print("=" * 40)

    base_url = "http://localhost:8001"
    sse_url = f"{base_url}/api/realtime/updates"
    test_user_id = "test-user-456"

    print(f"👤 Test User ID: {test_user_id}")
    print(f"📡 SSE URL: {sse_url}")

    notification_received = False
    notifications = []

    async def sse_listener():
        """Listen for SSE notifications."""
        nonlocal notification_received, notifications

        try:
            timeout = aiohttp.ClientTimeout(total=15)
            async with aiohttp.ClientSession(timeout=timeout) as session:
                print("🔌 Connecting to SSE...")

                async with session.get(
                    sse_url,
                    params={"client_id": test_user_id},
                    headers={"Accept": "text/event-stream"}
                ) as response:

                    if response.status != 200:
                        print(f"❌ SSE connection failed: {response.status}")
                        return False

                    print("✅ SSE connected, listening for events...")

                    async for line in response.content:
                        decoded_line = line.decode('utf-8').strip()
                        print(f"📡 SSE Raw: {decoded_line}")

                        if decoded_line.startswith('data: '):
                            event_data = decoded_line[6:]  # Remove 'data: ' prefix

                            try:
                                notification = json.loads(event_data)
                                print(f"📨 Parsed notification: {json.dumps(notification, indent=2)}")

                                if notification.get('type') == 'notification':
                                    print("🎯 Received notification event!")
                                    notifications.append(notification)
                                    notification_received = True
                                    return True

                            except json.JSONDecodeError as e:
                                print(f"⚠️ Failed to parse JSON: {e}")
                                continue

        except asyncio.TimeoutError:
            print("⏰ SSE listener timed out")
            return False
        except Exception as e:
            print(f"❌ SSE listener error: {e}")
            return False

    async def trigger_notification():
        """Trigger a test notification via backend API."""
        await asyncio.sleep(3)  # Wait for SSE connection

        try:
            print("\n🔔 Triggering test notification...")

            # Use the backend's test endpoint
            async with aiohttp.ClientSession() as session:
                # Use query parameters as expected by the endpoint
                params = {
                    "user_id": test_user_id,
                    "recipient_email": "test@example.com"
                }

                async with session.post(
                    f"{base_url}/api/notifications/test/critical",
                    params=params
                ) as response:

                    if response.status == 200:
                        result = await response.json()
                        print(f"✅ Test notification triggered: {result.get('message', 'Success')}")
                        return True
                    else:
                        print(f"❌ Failed to trigger notification: {response.status}")
                        error_text = await response.text()
                        print(f"Error details: {error_text}")
                        return False

        except Exception as e:
            print(f"❌ Error triggering notification: {e}")
            return False

    # Run both tasks
    try:
        print("🚀 Starting SSE listener and notification trigger...")

        sse_task = asyncio.create_task(sse_listener())
        trigger_task = asyncio.create_task(trigger_notification())

        # Wait with timeout
        done, pending = await asyncio.wait(
            [sse_task, trigger_task],
            timeout=20.0,
            return_when=asyncio.FIRST_COMPLETED
        )

        # Cancel pending tasks
        for task in pending:
            task.cancel()

        print(f"\n📊 Test Results:")
        print(f"   SSE Connection: {'✅ SUCCESS' if sse_task.done() else '⏰ TIMEOUT'}")
        print(f"   Notification Triggered: {'✅ SUCCESS' if trigger_task.done() else '⏰ TIMEOUT'}")
        print(f"   Notification Received: {'✅ YES' if notification_received else '❌ NO'}")
        print(f"   Total Notifications: {len(notifications)}")

        if notifications:
            for i, notif in enumerate(notifications, 1):
                print(f"      {i}. {notif.get('data', {}).get('title', 'Unknown')}")

        return notification_received

    except Exception as e:
        print(f"❌ Test error: {e}")
        return False

async def main():
    """Main test function."""
    print("🚀 Starting Simple In-App Notification Test")
    print(f"⏰ Time: {datetime.now().isoformat()}\n")

    # Check backend
    try:
        import requests
        response = requests.get("http://localhost:8001/docs", timeout=5)
        if response.status_code != 200:
            print("❌ Backend not accessible")
            return False
    except:
        print("❌ Backend not running - start with: python -m uvicorn src.main:app --host 127.0.0.1 --port 8001")
        return False

    result = await test_sse_with_notification()

    print(f"\n🎯 Final Result: {'✅ SUCCESS' if result else '❌ FAILED'}")
    print(f"⏰ Completed: {datetime.now().isoformat()}")

    return result

if __name__ == "__main__":
    asyncio.run(main())
