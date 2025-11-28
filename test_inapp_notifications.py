#!/usr/bin/env python3
"""
Test script for in-app notification functionality.
Tests SSE connections, real-time notifications, and notification display.
"""

import sys
import os
sys.path.append(os.path.join(os.path.dirname(__file__), 'backend', 'src'))

import asyncio
import json
import aiohttp
from datetime import datetime
from backend.src.services.notification_service import NotificationService
from backend.src.config.settings import get_settings

class InAppNotificationTester:
    """Test class for in-app notification functionality."""

    def __init__(self):
        self.base_url = "http://localhost:8001"
        self.sse_url = f"{self.base_url}/api/realtime/updates"
        self.notification_service = NotificationService()
        self.test_user_id = "test-user-123"
        self.received_notifications = []

    async def test_sse_connection(self):
        """Test SSE connection establishment."""
        print("🔌 Testing SSE Connection...")

        try:
            timeout = aiohttp.ClientTimeout(total=10)
            async with aiohttp.ClientSession(timeout=timeout) as session:
                async with session.get(
                    self.sse_url,
                    params={"client_id": self.test_user_id},
                    headers={"Accept": "text/event-stream"}
                ) as response:
                    if response.status == 200:
                        print("✅ SSE connection established successfully")

                        # Read a few events to verify connection with timeout
                        event_count = 0
                        try:
                            async with asyncio.timeout(5.0):  # 5 second timeout
                                async for line in response.content:
                                    decoded_line = line.decode('utf-8').strip()
                                    if decoded_line.startswith('data: '):
                                        event_count += 1
                                        print(f"📨 Received SSE event {event_count}: {decoded_line[:100]}...")

                                        if event_count >= 1:  # Test first event
                                            break
                        except asyncio.TimeoutError:
                            if event_count > 0:
                                print(f"✅ SSE working (received {event_count} events before timeout)")
                            else:
                                print("⚠️ SSE connected but no events received in 5 seconds")

                        return True
                    else:
                        print(f"❌ SSE connection failed with status: {response.status}")
                        return False

        except Exception as e:
            print(f"❌ SSE connection error: {str(e)}")
            return False

    async def test_notification_trigger(self):
        """Test triggering a notification and verify it's sent via SSE."""
        print("\n🔔 Testing Notification Trigger...")

        try:
            # Create test notification data
            notification_data = {
                "document_id": f"test-inapp-{datetime.now().strftime('%Y%m%d-%H%M%S')}",
                "title": "TEST: In-App Notification Verification",
                "category": "SAFETY",
                "priority": 9,
                "summary": "This is a test notification to verify in-app notification functionality is working correctly.",
                "confidence": 0.95,
                "processed_at": datetime.utcnow().isoformat(),
                "action_url": "/documents/test-inapp"
            }

            # Get notification config
            config = self.notification_service._get_notification_config(notification_data["priority"])

            print(f"📋 Notification Config:")
            print(f"   - Urgency: {config['urgency']}")
            print(f"   - Channels: {config['channels']}")
            print(f"   - Send Email: {config['send_email']}")

            # Send in-app notification
            await self.notification_service._send_in_app_notification(
                self.test_user_id,
                notification_data,
                config
            )

            print("✅ In-app notification triggered successfully")
            return True

        except Exception as e:
            print(f"❌ Failed to trigger notification: {str(e)}")
            return False

    async def test_concurrent_sse_and_notification(self):
        """Test SSE connection while simultaneously sending notifications."""
        print("\n🔄 Testing Concurrent SSE + Notification...")

        notification_received = False

        async def sse_listener():
            """Listen for SSE events."""
            nonlocal notification_received

            try:
                async with aiohttp.ClientSession() as session:
                    async with session.get(
                        self.sse_url,
                        params={"client_id": self.test_user_id},
                        headers={"Accept": "text/event-stream"},
                        timeout=aiohttp.ClientTimeout(total=15)
                    ) as response:

                        print("📡 SSE listener started...")

                        async for line in response.content:
                            decoded_line = line.decode('utf-8').strip()

                            if decoded_line.startswith('data: '):
                                event_data = decoded_line[6:]  # Remove 'data: ' prefix

                                try:
                                    notification = json.loads(event_data)
                                    if notification.get('type') == 'notification':
                                        print(f"🎯 Received notification: {notification.get('title', 'Unknown')}")
                                        self.received_notifications.append(notification)
                                        notification_received = True
                                        break

                                except json.JSONDecodeError:
                                    # Skip non-JSON SSE events (like heartbeats)
                                    continue

            except Exception as e:
                print(f"⚠️ SSE listener error: {str(e)}")

        async def notification_sender():
            """Send notification after short delay."""
            await asyncio.sleep(2)  # Wait for SSE connection to establish

            success = await self.test_notification_trigger()
            return success

        # Run both tasks concurrently
        try:
            sse_task = asyncio.create_task(sse_listener())
            sender_task = asyncio.create_task(notification_sender())

            # Wait for either notification to be received or timeout
            await asyncio.wait_for(
                asyncio.gather(sse_task, sender_task, return_exceptions=True),
                timeout=10.0
            )

            if notification_received:
                print("✅ Real-time notification successfully received via SSE")
                return True
            else:
                print("⚠️ Notification sent but not received via SSE")
                return False

        except asyncio.TimeoutError:
            print("⏰ Test timed out waiting for notification")
            return False
        except Exception as e:
            print(f"❌ Concurrent test error: {str(e)}")
            return False

    async def test_notification_persistence(self):
        """Test that notifications are stored and retrievable."""
        print("\n💾 Testing Notification Persistence...")

        try:
            # Send test notification
            await self.test_notification_trigger()

            # Try to retrieve notifications via API
            async with aiohttp.ClientSession() as session:
                async with session.get(
                    f"{self.base_url}/api/v1/notifications",
                    params={"user_id": self.test_user_id}
                ) as response:

                    if response.status == 200:
                        notifications = await response.json()
                        print(f"📬 Retrieved {len(notifications.get('data', []))} stored notifications")
                        return True
                    else:
                        print(f"❌ Failed to retrieve notifications: {response.status}")
                        return False

        except Exception as e:
            print(f"❌ Persistence test error: {str(e)}")
            return False

    async def run_all_tests(self):
        """Run all in-app notification tests."""
        print("🧪 Starting In-App Notification Tests")
        print("=" * 50)

        settings = get_settings()
        print(f"🔧 Backend URL: {self.base_url}")
        print(f"📡 SSE URL: {self.sse_url}")
        print(f"👤 Test User ID: {self.test_user_id}")
        print()

        test_results = {}

        # Test 1: SSE Connection
        test_results['sse_connection'] = await self.test_sse_connection()

        # Test 2: Notification Trigger
        test_results['notification_trigger'] = await self.test_notification_trigger()

        # Test 3: Concurrent SSE + Notification
        test_results['concurrent_test'] = await self.test_concurrent_sse_and_notification()

        # Test 4: Notification Persistence (if endpoint exists)
        # test_results['persistence'] = await self.test_notification_persistence()

        # Summary
        print("\n📊 In-App Notification Test Summary")
        print("=" * 40)

        all_passed = True
        for test_name, result in test_results.items():
            status = "✅ PASS" if result else "❌ FAIL"
            print(f"{status} {test_name.replace('_', ' ').title()}")
            if not result:
                all_passed = False

        print(f"\n🎯 Overall Result: {'✅ ALL TESTS PASSED' if all_passed else '❌ SOME TESTS FAILED'}")

        if self.received_notifications:
            print(f"\n📨 Notifications Received: {len(self.received_notifications)}")
            for i, notif in enumerate(self.received_notifications, 1):
                print(f"  {i}. {notif.get('title', 'Unknown Title')}")

        return test_results


async def main():
    """Main test function."""
    print("🚀 In-App Notification Test Suite")
    print(f"⏰ Started at: {datetime.now().isoformat()}")
    print()

    tester = InAppNotificationTester()
    results = await tester.run_all_tests()

    print(f"\n⏰ Completed at: {datetime.now().isoformat()}")
    return results


if __name__ == "__main__":
    # Check if backend is running first
    try:
        import requests
        response = requests.get("http://localhost:8001/docs", timeout=5)
        if response.status_code == 200:
            print("✅ Backend is running - starting tests...")
        else:
            print("❌ Backend not accessible - please start the backend first")
            sys.exit(1)
    except:
        print("❌ Backend not running - please start with: python -m uvicorn src.main:app --host 127.0.0.1 --port 8001")
        sys.exit(1)

    # Run the tests
    results = asyncio.run(main())
