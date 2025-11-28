#!/usr/bin/env python3
"""
Test SSE endpoint with comprehensive debugging.
"""

import asyncio
import aiohttp
import json

async def test_sse_with_debugging():
    """Test SSE with detailed debugging."""

    user_id = "e7634139-4a93-4d55-bde4-0d78f5140351"
    base_url = "http://localhost:8001"
    sse_url = f"{base_url}/api/realtime/updates?client_id={user_id}"
    status_url = f"{base_url}/api/realtime/status"

    print(f"🧪 Comprehensive SSE Test")
    print(f"📡 SSE URL: {sse_url}")
    print(f"📊 Status URL: {status_url}")

    try:
        async with aiohttp.ClientSession() as session:

            # Step 1: Check status before connection
            print(f"\n1️⃣ Checking status before connection...")
            async with session.get(status_url) as response:
                status_before = await response.json()
                print(f"   📊 Before: {status_before}")

            # Step 2: Start SSE connection
            print(f"\n2️⃣ Starting SSE connection...")

            try:
                async with session.get(sse_url) as response:
                    print(f"   ✅ Response status: {response.status}")
                    print(f"   📋 Headers: {dict(response.headers)}")

                    if response.status != 200:
                        text = await response.text()
                        print(f"   ❌ Error response: {text}")
                        return False

                    # Step 3: Check status after connection start
                    print(f"\n3️⃣ Checking status after connection start...")
                    async with aiohttp.ClientSession() as status_session:
                        async with status_session.get(status_url) as status_response:
                            status_after = await status_response.json()
                            print(f"   📊 After: {status_after}")

                    # Step 4: Try to read some events
                    print(f"\n4️⃣ Reading SSE events for 10 seconds...")

                    event_count = 0
                    timeout = 10  # seconds

                    try:
                        async for line in response.content:
                            line_str = line.decode('utf-8').strip()

                            if line_str:
                                print(f"   📨 [{event_count:2d}] {line_str}")
                                event_count += 1

                                # Parse connection_established event
                                if line_str.startswith("event: connection_established"):
                                    print(f"   🎉 Connection established event detected!")

                                # Parse data lines
                                if line_str.startswith("data: "):
                                    try:
                                        data_str = line_str[6:]  # Remove "data: "
                                        data = json.loads(data_str)
                                        print(f"   📦 Parsed data: {data}")
                                    except:
                                        print(f"   📦 Raw data: {data_str}")

                                # Stop after some events for testing
                                if event_count >= 10:
                                    print(f"   🛑 Stopping after {event_count} events")
                                    break

                    except asyncio.TimeoutError:
                        print(f"   ⏱️ Timeout after {timeout} seconds")

                    print(f"\n📊 Events received: {event_count}")

                    # Step 5: Send test notification while connected
                    print(f"\n5️⃣ Sending test notification...")

                    notification_url = f"{base_url}/api/realtime/test/notification"
                    params = {
                        "user_id": user_id,
                        "title": "Test Notification",
                        "message": "Testing from comprehensive debug tool",
                        "type": "info"
                    }

                    async with aiohttp.ClientSession() as notif_session:
                        async with notif_session.post(notification_url, params=params) as notif_response:
                            notif_result = await notif_response.json()
                            print(f"   📤 Notification sent: {notif_result}")

                    # Step 6: Check for notification event
                    print(f"\n6️⃣ Checking for notification events...")

                    try:
                        # Read a few more lines to see if notification comes through
                        additional_events = 0
                        async for line in response.content:
                            line_str = line.decode('utf-8').strip()

                            if line_str:
                                print(f"   🔔 [{additional_events:2d}] {line_str}")
                                additional_events += 1

                                if additional_events >= 5:
                                    break

                    except asyncio.TimeoutError:
                        print(f"   ⏱️ No additional events within timeout")

                    print(f"\n✅ SSE test completed successfully!")
                    return True

            except Exception as e:
                print(f"   ❌ SSE connection failed: {e}")
                import traceback
                traceback.print_exc()
                return False

    except Exception as e:
        print(f"❌ Test setup failed: {e}")
        import traceback
        traceback.print_exc()
        return False

async def main():
    """Main test function."""

    print(f"🚀 DataTrack Comprehensive SSE Test")
    print(f"=" * 45)

    success = await test_sse_with_debugging()

    print(f"\n📋 Test Result: {'✅ SUCCESS' if success else '❌ FAILED'}")

    return success

if __name__ == "__main__":
    result = asyncio.run(main())
