#!/usr/bin/env python3
"""Test task creation directly"""
import asyncio
import sys
sys.path.insert(0, '../backend')

from src.services.task_service import get_task_service

async def test_create_todo():
    task_service = get_task_service()

    print("Testing create_todo method...")
    try:
        task = await task_service.create_todo(
            document_id="d6a6f2a1-252a-408a-9290-bee110e7df27",
            creator_email="admin@kmrl.gov.in",
            title="Direct Test Task",
            description="Testing direct task creation",
            priority=5
        )
        print(f"✅ Task created successfully: {task['id']}")
        print(f"   Title: {task['title']}")
        print(f"   Status: {task['status']}")
    except Exception as e:
        print(f"❌ Task creation failed: {e}")
        import traceback
        traceback.print_exc()

if __name__ == '__main__':
    asyncio.run(test_create_todo())
