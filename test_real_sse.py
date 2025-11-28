#!/usr/bin/env python3
"""
Test the actual HTTP SSE endpoint with notification sending.
"""

import asyncio
import aiohttp
import json

async def test_real_sse_workflow():
    """Test the complete SSE workflow via HTTP."""

    user_id = "e7634139-4a93-4d55-bde4-0d78f5140351"
    base_url = "http://localhost:8001"

    print(f"🚀 Real SSE Workflow Test")
    print(f"👤 User ID: {user_id}")
    print(f"🌐 Base URL: {base_url}")

    # Create two tasks: one for SSE listening, one for notification sending
    sse_task = asyncio.create_task(listen_for_sse_events(user_id, base_url))
    notification_task = asyncio.create_task(send_delayed_notifications(user_id, base_url))

    try:
        # Wait for both tasks to complete or timeout
        await asyncio.wait_for(
            asyncio.gather(sse_task, notification_task),
            timeout=15.0
        )
    except asyncio.TimeoutError:
        print(f"⏱️ Test timeout after 15 seconds")

        # Cancel tasks
        sse_task.cancel()
        notification_task.cancel()

        try:
            await sse_task
        except asyncio.CancelledError:
            pass

        try:
            await notification_task
        except asyncio.CancelledError:
            pass

async def listen_for_sse_events(user_id: str, base_url: str):
    """Listen for SSE events from the backend."""

    sse_url = f"{base_url}/api/realtime/updates?client_id={user_id}"

    print(f"\n📡 Starting SSE listener...")
    print(f"🔗 URL: {sse_url}")

    try:
        timeout = aiohttp.ClientTimeout(total=20)
        async with aiohttp.ClientSession(timeout=timeout) as session:
            async with session.get(sse_url) as response:

                print(f"✅ SSE connection established: {response.status}")

                if response.status != 200:
                    print(f"❌ Bad status: {response.status}")
                    return

                print(f"📨 Listening for events...")
                event_count = 0

                async for line in response.content:
                    line_str = line.decode('utf-8', errors='ignore').strip()

                    if line_str:
                        event_count += 1
                        print(f"📨 [{event_count:2d}] {line_str}")

                        # Parse important events
                        if line_str.startswith("event: connection_established"):
                            print(f"🎉 CONNECTION ESTABLISHED!")

                        elif line_str.startswith("event: notification"):
                            print(f"🔔 NOTIFICATION EVENT RECEIVED!")

                        elif line_str.startswith("data: ") and "notification" not in line_str:
                            try:
                                data_str = line_str[6:]
                                data = json.loads(data_str)
                                if data.get("title"):
                                    print(f"📬 Notification data: {data.get('title')}")
                            except:
                                pass

                        # Stop after receiving several events
                        if event_count >= 20:
                            print(f"🛑 Stopping after {event_count} events")
                            break

    except Exception as e:
        print(f"❌ SSE listener error: {e}")

async def send_delayed_notifications(user_id: str, base_url: str):
    """Send notifications with delays to test real-time delivery."""

    print(f"\n📤 Starting notification sender...")

    # Wait for SSE to establish
    await asyncio.sleep(3)

    notifications = [
        {
            "title": "🧪 Test Notification #1",
            "message": "First test notification - should appear in SSE stream",
            "type": "info"
        },
        {
            "title": "🚨 CRITICAL: Safety Alert",
            "message": "Emergency at Platform B - immediate response required",
            "type": "error"
        },
        {
            "title": "✅ System Status Update",
            "message": "All systems operational - safety checks completed",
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

                notification_url = f"{base_url}/api/realtime/test/notification"

                async with session.post(notification_url, params=params) as response:
                    if response.status == 200:
                        result = await response.json()
                        print(f"   ✅ Sent successfully")
                    else:
                        print(f"   ❌ Failed: {response.status}")

                # Wait between notifications to see them separately
                await asyncio.sleep(2)

        print(f"\n📤 All notifications sent!")

    except Exception as e:
        print(f"❌ Notification sender error: {e}")

async def main():
    """Main test function."""

    print(f"🎯 DataTrack Real SSE Workflow Test")
    print(f"=" * 45)

    await test_real_sse_workflow()

    print(f"\n🏁 Test completed!")
    print(f"💡 If you saw 'CONNECTION ESTABLISHED' and 'NOTIFICATION EVENT', SSE is working!")

if __name__ == "__main__":
    asyncio.run(main())
