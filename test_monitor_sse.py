#!/usr/bin/env python3
"""
Run SSE connection while monitoring active connections.
"""

import asyncio
import aiohttp
import sys
import os

# Add backend to path for debugging
sys.path.append(os.path.join(os.path.dirname(__file__), 'backend', 'src'))

from backend.src.services.sse_service import sse_manager

async def monitor_and_connect():
    """Monitor SSE connections while maintaining a connection."""

    user_id = "e7634139-4a93-4d55-bde4-0d78f5140351"
    sse_url = f"http://localhost:8001/api/realtime/updates?client_id={user_id}"

    print(f"🔍 SSE Connection Monitor")
    print(f"📡 URL: {sse_url}")

    # Start connection monitoring
    monitor_task = asyncio.create_task(monitor_connections())

    try:
        async with aiohttp.ClientSession() as session:
            print(f"\n🔗 Starting SSE connection...")

            async with session.get(sse_url) as response:
                print(f"✅ Response: {response.status}")

                # Keep connection alive for monitoring
                print(f"📊 Keeping connection alive for 15 seconds...")

                try:
                    await asyncio.wait_for(
                        consume_sse_stream(response),
                        timeout=15.0
                    )
                except asyncio.TimeoutError:
                    print(f"⏱️ 15 second timeout reached")

    except Exception as e:
        print(f"❌ Connection error: {e}")
    finally:
        monitor_task.cancel()
        print(f"🔌 Connection monitoring stopped")

async def consume_sse_stream(response):
    """Consume SSE stream and print events."""
    event_count = 0

    async for line in response.content:
        line_str = line.decode('utf-8').strip()
        if line_str:
            print(f"📨 Event {event_count}: {line_str}")
            event_count += 1

async def monitor_connections():
    """Monitor active SSE connections."""

    print(f"\n📊 Starting connection monitoring...")

    for i in range(20):  # Monitor for 20 seconds
        try:
            connections = sse_manager.connections
            total = len(sse_manager.connection_lookup)

            print(f"🔍 [{i:2d}s] Active connections: {total}")

            if connections:
                for user_id, user_connections in connections.items():
                    print(f"   👤 User {user_id}: {len(user_connections)} connections")
                    for connection in list(user_connections):
                        print(f"      🔗 {connection.connection_id} (ping: {connection.last_ping})")
            else:
                print(f"   ❌ No connections found")

        except Exception as e:
            print(f"   ❌ Monitor error: {e}")

        await asyncio.sleep(1)

async def main():
    """Main function."""
    print(f"🧪 SSE Connection and Monitoring Test")
    print(f"=" * 45)

    await monitor_and_connect()

if __name__ == "__main__":
    asyncio.run(main())
