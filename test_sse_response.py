#!/usr/bin/env python3
"""
Direct test of SSE response generation.
"""

import sys
import os
import asyncio

# Add backend to path
sys.path.append(os.path.join(os.path.dirname(__file__), 'backend', 'src'))

from backend.src.services.sse_service import sse_manager, create_sse_response, format_sse_event

async def test_sse_response_generation():
    """Test SSE response generation directly."""

    print(f"🧪 SSE Response Generation Test")
    print(f"=" * 40)

    user_id = "test-user-123"

    # Create connection
    connection = sse_manager.add_connection(user_id)
    print(f"✅ Connection created: {connection.connection_id}")

    # Test format_sse_event function
    print(f"\n1️⃣ Testing format_sse_event...")

    test_event = {
        "type": "test_event",
        "data": {"message": "Hello World", "timestamp": "2025-11-28T16:00:00Z"},
        "id": "test-123"
    }

    formatted = format_sse_event(test_event)
    print(f"📤 Formatted event:")
    print(formatted.replace('\n', '\\n'))
    print(f"📤 Raw event:")
    for line in formatted.split('\n'):
        if line.strip():
            print(f"   '{line}'")

    # Test manual event queuing
    print(f"\n2️⃣ Testing manual event queuing...")

    await connection.send_event(test_event)
    print(f"✅ Event queued")

    # Check queue
    if not connection.queue.empty():
        queued_event = await connection.queue.get()
        print(f"✅ Event retrieved from queue: {queued_event}")
    else:
        print(f"❌ No event in queue")

    # Test create_sse_response
    print(f"\n3️⃣ Testing create_sse_response...")

    try:
        sse_response = await create_sse_response(connection)
        print(f"✅ SSE response created: {type(sse_response)}")
        print(f"📋 Media type: {sse_response.media_type}")
        print(f"📋 Headers: {dict(sse_response.headers)}")

        # Try to consume first few events from the generator
        print(f"\n4️⃣ Testing event stream generation...")

        event_generator = sse_response.body_iterator

        # Add an event to the queue first
        await connection.send_event({
            "type": "manual_test",
            "data": {"test": "manual event"}
        })

        events_received = []
        try:
            # Get first few events
            for i in range(3):
                event = await asyncio.wait_for(event_generator.__anext__(), timeout=2.0)
                events_received.append(event)
                # Handle both string and bytes
                if isinstance(event, bytes):
                    event_text = event.decode('utf-8').replace('\n', '\\n')
                else:
                    event_text = str(event).replace('\n', '\\n')
                print(f"📨 Event {i+1}: {event_text}")

        except asyncio.TimeoutError:
            print(f"⏱️ Timeout waiting for events")
        except StopAsyncIteration:
            print(f"🔚 Event stream ended")

        print(f"📊 Total events received: {len(events_received)}")

        return len(events_received) > 0

    except Exception as e:
        print(f"❌ create_sse_response failed: {e}")
        import traceback
        traceback.print_exc()
        return False
    finally:
        # Cleanup
        sse_manager.remove_connection(connection.connection_id)

async def main():
    """Main test function."""

    print(f"🚀 DataTrack SSE Response Test")
    print(f"=" * 35)

    success = await test_sse_response_generation()

    print(f"\n📊 Test Result: {'✅ SUCCESS' if success else '❌ FAILED'}")

    if not success:
        print(f"🔍 SSE response generation has issues")
        print(f"   Check create_sse_response function")
        print(f"   Check event_stream generator")
        print(f"   Check asyncio queue operations")

    return success

if __name__ == "__main__":
    result = asyncio.run(main())
