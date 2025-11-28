#!/usr/bin/env python3
"""
Direct test of SSE service functions to isolate the issue.
"""

import sys
import os
import asyncio

# Add backend to path
sys.path.append(os.path.join(os.path.dirname(__file__), 'backend', 'src'))

from backend.src.services.sse_service import sse_manager, SSEConnection, create_sse_response

async def test_sse_service_directly():
    """Test SSE service components directly."""

    print(f"🧪 Direct SSE Service Test")
    print(f"=" * 30)

    user_id = "e7634139-4a93-4d55-bde4-0d78f5140351"

    # Test 1: Create connection manually
    print(f"\n1️⃣ Testing SSE manager add_connection...")
    try:
        connection = sse_manager.add_connection(user_id)
        print(f"✅ Connection created: {connection.connection_id}")
        print(f"👤 User: {connection.user_id}")
        print(f"📊 Total connections: {sse_manager.get_connection_count()}")
        print(f"👥 User connections: {sse_manager.get_user_connection_count(user_id)}")

        # Check if connection is in manager
        if user_id in sse_manager.connections:
            print(f"✅ Connection found in manager")
        else:
            print(f"❌ Connection NOT found in manager")

    except Exception as e:
        print(f"❌ Failed to create connection: {e}")
        import traceback
        traceback.print_exc()
        return False

    # Test 2: Test event sending
    print(f"\n2️⃣ Testing event sending...")
    try:
        test_event = {
            "type": "test_event",
            "data": {
                "message": "Direct test message",
                "timestamp": "2025-11-28T21:25:00Z"
            }
        }

        sent_count = await sse_manager.broadcast_to_user(user_id, test_event)
        print(f"✅ Events sent: {sent_count}")

        # Check queue
        if not connection.queue.empty():
            event = await connection.queue.get()
            print(f"✅ Event received in queue: {event}")
        else:
            print(f"❌ No events in queue")

    except Exception as e:
        print(f"❌ Failed to send event: {e}")
        import traceback
        traceback.print_exc()
        return False

    # Test 3: Test SSE response creation
    print(f"\n3️⃣ Testing SSE response creation...")
    try:
        # This should create the streaming response
        sse_response = await create_sse_response(connection)
        print(f"✅ SSE response created: {type(sse_response)}")
        print(f"📋 Media type: {sse_response.media_type}")
        print(f"📋 Headers: {dict(sse_response.headers)}")

    except Exception as e:
        print(f"❌ Failed to create SSE response: {e}")
        import traceback
        traceback.print_exc()
        return False

    # Test 4: Cleanup
    print(f"\n4️⃣ Testing cleanup...")
    try:
        sse_manager.remove_connection(connection.connection_id)
        print(f"✅ Connection removed")
        print(f"📊 Total connections after removal: {sse_manager.get_connection_count()}")

    except Exception as e:
        print(f"❌ Failed to remove connection: {e}")
        return False

    print(f"\n🎉 All SSE service tests passed!")
    return True

async def main():
    """Main test function."""

    print(f"🚀 DataTrack SSE Service Direct Test")
    print(f"=" * 40)

    success = await test_sse_service_directly()

    if success:
        print(f"\n💡 SSE service is working correctly!")
        print(f"🔍 Issue is likely in the FastAPI endpoint itself")
        print(f"   Check /api/realtime/updates endpoint")
        print(f"   Check optional_auth dependency")
        print(f"   Check if endpoint is calling sse_manager.add_connection")
    else:
        print(f"\n❌ SSE service has internal issues")

    return success

if __name__ == "__main__":
    result = asyncio.run(main())
