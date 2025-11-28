#!/usr/bin/env python3
"""
Test backend SSE endpoint directly to verify it's working.
"""

import asyncio
import aiohttp
import sys

async def test_backend_sse():
    """Test if the backend SSE endpoint is accessible."""

    user_id = "e7634139-4a93-4d55-bde4-0d78f5140351"
    sse_url = f"http://localhost:8001/api/realtime/updates?client_id={user_id}"

    print(f"🧪 Testing Backend SSE Endpoint")
    print(f"📡 URL: {sse_url}")
    print(f"👤 User ID: {user_id}")

    try:
        timeout = aiohttp.ClientTimeout(total=10)  # 10 second timeout

        async with aiohttp.ClientSession(timeout=timeout) as session:
            print(f"\n🔗 Attempting connection...")

            async with session.get(sse_url) as response:
                print(f"✅ Response Status: {response.status}")
                print(f"📋 Headers: {dict(response.headers)}")

                if response.status != 200:
                    print(f"❌ Bad response status: {response.status}")
                    return False

                # Read first few events
                line_count = 0
                print(f"\n📨 SSE Events (first 10):")

                async for line in response.content:
                    line_str = line.decode('utf-8').strip()

                    if line_str:
                        print(f"   {line_count:2d}: {line_str}")
                        line_count += 1

                        if line_count >= 10:
                            print(f"   ... (stopping after 10 lines)")
                            break

                print(f"\n✅ SSE connection successful! Received {line_count} events.")
                return True

    except asyncio.TimeoutError:
        print(f"⏱️ Connection timeout - backend may not be running on port 8001")
        return False
    except aiohttp.ClientConnectorError as e:
        print(f"🔌 Connection failed - backend not accessible: {e}")
        return False
    except Exception as e:
        print(f"❌ Unexpected error: {e}")
        import traceback
        traceback.print_exc()
        return False

async def test_notification_endpoint():
    """Test the notification test endpoint."""

    user_id = "e7634139-4a93-4d55-bde4-0d78f5140351"
    notification_url = f"http://localhost:8001/api/realtime/test/notification"

    params = {
        "user_id": user_id,
        "title": "Backend Test Notification",
        "message": "Testing notification from Python script",
        "type": "info"
    }

    print(f"\n🔔 Testing Notification Endpoint")
    print(f"📡 URL: {notification_url}")
    print(f"📋 Params: {params}")

    try:
        async with aiohttp.ClientSession() as session:
            async with session.post(notification_url, params=params) as response:
                print(f"✅ Response Status: {response.status}")

                if response.status == 200:
                    result = await response.json()
                    print(f"📦 Response: {result}")
                    return True
                else:
                    text = await response.text()
                    print(f"❌ Error Response: {text}")
                    return False

    except Exception as e:
        print(f"❌ Notification test failed: {e}")
        return False

async def main():
    """Main test function."""

    print(f"🚀 Backend SSE Connection Tester")
    print(f"=" * 50)

    # Test 1: Check if SSE endpoint is accessible
    sse_working = await test_backend_sse()

    # Test 2: Check if notification endpoint works
    notification_working = await test_notification_endpoint()

    print(f"\n📊 Test Results:")
    print(f"   SSE Endpoint:          {'✅ Working' if sse_working else '❌ Failed'}")
    print(f"   Notification Endpoint: {'✅ Working' if notification_working else '❌ Failed'}")

    if sse_working and notification_working:
        print(f"\n🎉 Backend SSE is fully functional!")
        print(f"💡 If frontend still can't connect, check:")
        print(f"   1. Frontend NEXT_PUBLIC_API_URL environment variable")
        print(f"   2. Browser console for CORS or network errors")
        print(f"   3. Browser network tab for failed requests")
        return True
    else:
        print(f"\n❌ Backend SSE has issues - check backend server")
        return False

if __name__ == "__main__":
    result = asyncio.run(main())
    sys.exit(0 if result else 1)
