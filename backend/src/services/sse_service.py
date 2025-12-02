"""
Server-Sent Events (SSE) service for real-time updates.
Manages client connections and event broadcasting.
"""

import asyncio
import json
import logging
from typing import Dict, Set, Optional, Any
from datetime import datetime
from fastapi import Request
from fastapi.responses import StreamingResponse
import uuid

logger = logging.getLogger(__name__)

class SSEConnection:
    """Represents an active SSE connection."""

    def __init__(self, user_id: str, connection_id: str):
        self.user_id = user_id
        self.connection_id = connection_id
        self.queue: asyncio.Queue = asyncio.Queue()
        self.connected_at = datetime.utcnow()
        self.last_ping = datetime.utcnow()

    async def send_event(self, event: Dict[str, Any]) -> bool:
        """Send an event to this connection. Returns False if connection is closed."""
        try:
            await self.queue.put(event)
            return True
        except Exception as e:
            logger.error(f"Failed to send event to connection {self.connection_id}: {e}")
            return False

class SSEManager:
    """Manages all SSE connections and event broadcasting."""

    def __init__(self):
        # user_id -> set of connections
        self.connections: Dict[str, Set[SSEConnection]] = {}
        self.connection_lookup: Dict[str, SSEConnection] = {}

    def add_connection(self, user_id: str) -> SSEConnection:
        """Add a new SSE connection for a user."""
        connection_id = str(uuid.uuid4())
        connection = SSEConnection(user_id, connection_id)

        if user_id not in self.connections:
            self.connections[user_id] = set()

        self.connections[user_id].add(connection)
        self.connection_lookup[connection_id] = connection

        logger.info(f"New SSE connection: {connection_id} for user {user_id}")
        return connection

    def remove_connection(self, connection_id: str):
        """Remove an SSE connection."""
        if connection_id not in self.connection_lookup:
            return

        connection = self.connection_lookup[connection_id]
        user_id = connection.user_id

        # Remove from user's connections
        if user_id in self.connections:
            self.connections[user_id].discard(connection)
            if not self.connections[user_id]:
                del self.connections[user_id]

        del self.connection_lookup[connection_id]
        logger.info(f"Removed SSE connection: {connection_id} for user {user_id}")

    async def broadcast_to_user(self, user_id: str, event: Dict[str, Any]) -> int:
        """Broadcast an event to all connections for a specific user."""
        if user_id not in self.connections:
            logger.debug(f"No SSE connections for user {user_id}")
            return 0

        sent_count = 0
        failed_connections = []

        for connection in self.connections[user_id].copy():
            success = await connection.send_event(event)
            if success:
                sent_count += 1
            else:
                failed_connections.append(connection.connection_id)

        # Clean up failed connections
        for connection_id in failed_connections:
            self.remove_connection(connection_id)

        logger.debug(f"Broadcasted event to {sent_count} connections for user {user_id}")
        return sent_count

    async def broadcast_to_all(self, event: Dict[str, Any]) -> int:
        """Broadcast an event to all connected users."""
        total_sent = 0

        for user_id in list(self.connections.keys()):
            sent = await self.broadcast_to_user(user_id, event)
            total_sent += sent

        return total_sent

    def get_connection_count(self) -> int:
        """Get total number of active connections."""
        return len(self.connection_lookup)

    def get_user_connection_count(self, user_id: str) -> int:
        """Get number of connections for a specific user."""
        return len(self.connections.get(user_id, set()))

# Global SSE manager instance
sse_manager = SSEManager()

async def create_sse_response(connection: SSEConnection) -> StreamingResponse:
    """Create an SSE streaming response for a connection."""

    async def event_stream():
        """Generate SSE events for this connection."""
        try:
            # Send initial connection event
            event_data = format_sse_event({
                "type": "connection_established",
                "data": {
                    "connection_id": connection.connection_id,
                    "timestamp": datetime.utcnow().isoformat()
                }
            })
            yield event_data.encode('utf-8')

            # Keep connection alive with periodic pings
            ping_task = asyncio.create_task(send_ping_events(connection))

            try:
                while True:
                    # Wait for events with timeout for ping
                    try:
                        event = await asyncio.wait_for(connection.queue.get(), timeout=30.0)
                        event_data = format_sse_event(event)
                        yield event_data.encode('utf-8')
                        connection.last_ping = datetime.utcnow()
                    except asyncio.TimeoutError:
                        # Send ping to keep connection alive
                        ping_data = format_sse_event({
                            "type": "ping",
                            "data": {"timestamp": datetime.utcnow().isoformat()}
                        })
                        yield ping_data.encode('utf-8')

            except asyncio.CancelledError:
                logger.info(f"SSE connection {connection.connection_id} cancelled")
            finally:
                ping_task.cancel()

        except Exception as e:
            logger.error(f"SSE stream error for connection {connection.connection_id}: {e}")
        finally:
            sse_manager.remove_connection(connection.connection_id)

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",  # Nginx buffering disable
        }
    )

async def send_ping_events(connection: SSEConnection):
    """Send periodic ping events to keep connection alive."""
    try:
        while True:
            await asyncio.sleep(25)  # Ping every 25 seconds
            await connection.send_event({
                "type": "ping",
                "data": {"timestamp": datetime.utcnow().isoformat()}
            })
    except asyncio.CancelledError:
        pass

def format_sse_event(event: Dict[str, Any]) -> str:
    """Format an event as SSE message."""
    event_type = event.get("type", "message")
    event_data = event.get("data", {})
    event_id = event.get("id")

    lines = []

    if event_id:
        lines.append(f"id: {event_id}")

    lines.append(f"event: {event_type}")
    lines.append(f"data: {json.dumps(event_data)}")
    lines.append("")  # Empty line to end event

    return "\n".join(lines) + "\n"

# Event helper functions for common events
async def emit_document_processed(user_id: str, document_data: Dict[str, Any]):
    """Emit a document_processed event to user."""
    event = {
        "type": "document_processed",
        "data": {
            "document_id": document_data.get("id"),
            "title": document_data.get("title"),
            "category": document_data.get("category"),
            "status": document_data.get("status"),
            "priority": document_data.get("priority"),
            "summary": document_data.get("summary"),
            "confidence": document_data.get("confidence"),
            "processed_at": datetime.utcnow().isoformat()
        },
        "id": str(uuid.uuid4())
    }

    await sse_manager.broadcast_to_user(user_id, event)
    logger.info(f"Emitted document_processed event to user {user_id}: {document_data.get('title')}")

async def emit_processing_progress(user_id: str, progress_data: Dict[str, Any]):
    """Emit a processing_progress event to user."""
    event = {
        "type": "processing_progress",
        "data": {
            "document_id": progress_data.get("document_id"),
            "status": progress_data.get("status"),
            "progress": progress_data.get("progress", 0),
            "stage": progress_data.get("stage"),
            "message": progress_data.get("message"),
            "updated_at": datetime.utcnow().isoformat()
        },
        "id": str(uuid.uuid4())
    }

    await sse_manager.broadcast_to_user(user_id, event)
    logger.debug(f"Emitted job_progress event to user {user_id}: {job_data.get('stage')}")

async def emit_notification(user_id: str, notification_data: Dict[str, Any]):
    """Emit a notification event to user."""
    event = {
        "type": "notification",
        "data": {
            "id": notification_data.get("id", str(uuid.uuid4())),
            "title": notification_data.get("title"),
            "message": notification_data.get("message"),
            "type": notification_data.get("type", "info"),  # info, success, warning, error
            "action_url": notification_data.get("action_url"),
            "created_at": datetime.utcnow().isoformat()
        },
        "id": str(uuid.uuid4())
    }

    await sse_manager.broadcast_to_user(user_id, event)
    logger.info(f"Emitted notification to user {user_id}: {notification_data.get('title')}")
