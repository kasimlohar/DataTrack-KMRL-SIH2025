#!/usr/bin/env python3
"""
Simple worker launcher for document processing.
Uses the new processing_worker service.
"""

import asyncio
import sys
import os
from pathlib import Path

# Add src directory to path
sys.path.insert(0, str(Path(__file__).parent / "src"))

from src.services.processing_worker import run_worker

if __name__ == "__main__":
    worker_id = sys.argv[1] if len(sys.argv) > 1 else "worker-1"
    print(f"🚀 Starting document processing worker: {worker_id}")
    asyncio.run(run_worker(worker_id))
