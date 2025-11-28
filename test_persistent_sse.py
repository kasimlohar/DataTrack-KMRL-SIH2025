#!/usr/bin/env python3
"""
Create a persistent SSE connection and test notifications.
"""

import asyncio
import aiohttp
import json
from datetime import datetime

async def persistent_sse_test():
    """Create a persistent SSE connection and test notifications."""

    user_id = "e7634139-4a93-4d55-bde4-0d78f5140351"
    sse_url = f"http://localhost:8001/api/realtime/updates?client_id={user_id}"

    print(f"🚀 Persistent SSE Connection Test")
    print(f"📡 URL: {sse_url}")
    print(f"👤 User ID: {user_id}")

    session = None
    try:
        # Create session that stays open
        session = aiohttp.ClientSession()

        print(f"\n🔗 Establishing persistent connection...")

        async with session.get(sse_url) as response:
            if response.status != 200:
                print(f"❌ Connection failed: {response.status}")
                return False

            print(f"✅ Connection established! Status: {response.status}")
            print(f"📋 Headers: {dict(response.headers)}")

            # Create a task to send notifications while we're connected
            notification_task = asyncio.create_task(send_test_notifications(user_id))

            print(f"\n📨 Listening for SSE events...")
            event_count = 0

            try:
                async for line in response.content:
                    line_str = line.decode('utf-8').strip()

                    if line_str:
                        print(f"📨 [{event_count:2d}] {datetime.now().strftime('%H:%M:%S')} - {line_str}")
                        event_count += 1

                        # Stop after receiving some events to test
                        if event_count >= 20:
                            print(f"\n🎯 Received {event_count} events, stopping test")
                            break

            except asyncio.CancelledError:
                print(f"🔌 Connection cancelled")
            finally:
                notification_task.cancel()

        print(f"\n✅ SSE test completed successfully!")
        print(f"📊 Total events received: {event_count}")
        return True

    except Exception as e:
        print(f"❌ SSE test failed: {e}")
        import traceback
        traceback.print_exc()
        return False
    finally:
        if session:
            await session.close()

async def send_test_notifications(user_id: str):
    """Send test notifications while SSE connection is active."""

    await asyncio.sleep(3)  # Wait for connection to establish

    notifications = [
        {
            "title": "🧪 Test #1: Info Notification",
            "message": f"This is a test info notification sent at {datetime.now().strftime('%H:%M:%S')}",
            "type": "info"
        },
        {
            "title": "🚨 Test #2: Critical Alert",
            "message": "URGENT: Safety system malfunction detected in Station A. Immediate attention required.",
            "type": "error"
        },
        {
            "title": "✅ Test #3: Success Notification",
            "message": "Document processing completed successfully. All systems operational.",
            "type": "success"
        }
    ]

    try:
        async with aiohttp.ClientSession() as session:
            for i, notification in enumerate(notifications, 1):
                print(f"\n📤 Sending notification {i}/{len(notifications)}: {notification['title']}")

                params = {
                    "user_id": user_id,
                    **notification
                }

                async with session.post("http://localhost:8001/api/realtime/test/notification", params=params) as response:
                    if response.status == 200:
                        print(f"   ✅ Notification {i} sent successfully")
                    else:
                        print(f"   ❌ Notification {i} failed: {response.status}")

                await asyncio.sleep(2)  # Wait between notifications

    except Exception as e:
        print(f"❌ Failed to send notifications: {e}")

async def main():
    """Main test function."""

    print(f"🎯 DataTrack SSE Persistent Connection Test")
    print(f"=" * 55)
    print(f"⏰ Started at: {datetime.now().isoformat()}")

    success = await persistent_sse_test()

    print(f"\n📊 Test Result: {'✅ SUCCESS' if success else '❌ FAILED'}")

    if success:
        print(f"💡 The SSE connection and notifications are working!")
        print(f"🔍 If frontend still can't connect, the issue is in:")
        print(f"   1. Frontend SSE client connection logic")
        print(f"   2. Browser CORS/network restrictions")
        print(f"   3. Frontend environment variables")
    else:
        print(f"🔍 Backend SSE service needs investigation")

    return success

if __name__ == "__main__":
    result = asyncio.run(main())
