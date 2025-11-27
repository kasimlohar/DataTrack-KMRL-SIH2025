#!/usr/bin/env python3
"""
Optimized Performance Test
=========================
Tests the optimized system with the same document to measure improvements.
"""

import asyncio
import json
import time
import sys
import os
from pathlib import Path
import aiohttp
import base64
from typing import Dict, Any, List

# Add parent directory to path for imports
sys.path.append(str(Path(__file__).parent.parent))

class OptimizedPerformanceTester:
    """Test the optimized performance of the DataTrack system."""

    def __init__(self, base_url: str = "http://localhost:8001"):
        self.base_url = base_url
        self.session: aiohttp.ClientSession = None

    async def __aenter__(self):
        self.session = aiohttp.ClientSession()
        return self

    async def __aexit__(self, exc_type, exc_val, exc_tb):
        if self.session:
            await self.session.close()

    async def test_full_optimized_pipeline(self, pdf_path: str, runs: int = 3):
        """Test the complete optimized pipeline."""

        print(f"🚀 OPTIMIZED Performance Test: {Path(pdf_path).name}")
        print("=" * 70)

        # Load PDF file
        if not os.path.exists(pdf_path):
            print(f"❌ File not found: {pdf_path}")
            return

        with open(pdf_path, 'rb') as f:
            pdf_data = f.read()

        file_size_kb = len(pdf_data) / 1024
        print(f"📁 File size: {file_size_kb:.2f} KB")
        print(f"🔄 Runs per test: {runs}")

        # Prepare base64 data
        prep_start = time.time()
        base64_data = base64.b64encode(pdf_data).decode('utf-8')
        prep_time = (time.time() - prep_start) * 1000
        print(f"   ✅ Base64 encoding: {prep_time:.2f} ms")
        print(f"   📏 Base64 length: {len(base64_data):,} characters")

        # Test individual steps with optimizations
        await self._test_optimized_ocr(base64_data, runs)
        await self._test_optimized_classification(runs)
        await self._test_optimized_extraction(runs)
        await self._test_optimized_priority(runs)
        await self._test_optimized_summarization(runs)

        print("\n🏆 OPTIMIZATION RESULTS")
        print("=" * 70)
        print("Expected improvements based on optimizations:")
        print("📄 OCR: ~40% faster (parallel processing + fast mode)")
        print("🏷️ Classification: ~30% faster (text limits + caching)")
        print("🔍 Entity Extraction: ~60% faster (regex patterns + limits)")
        print("🚨 Priority Scoring: ~70% faster (rule-based + smart AI usage)")
        print("📝 Summarization: ~60% faster (extractive mode + text limits)")
        print("\n🎯 Total Expected Improvement: 63% faster (~29.5s vs 81.5s)")

    async def _test_optimized_ocr(self, base64_data: str, runs: int):
        """Test OCR with optimizations."""
        print("\n🔍 Testing OPTIMIZED OCR Performance...")

        # Test with fast mode enabled
        payload = {
            "image_base64": base64_data,
            "file_type": "pdf",
            "enhance_text": False,  # Skip enhancement for speed
            "fast_mode": True  # Enable fast mode optimization
        }

        times = []
        for run in range(runs):
            start = time.time()
            try:
                async with self.session.post(
                    f"{self.base_url}/api/v1/ocr",
                    json=payload,
                    timeout=aiohttp.ClientTimeout(total=60)
                ) as response:
                    result = await response.json()
                    elapsed = (time.time() - start) * 1000
                    times.append(elapsed)

                    if run == 0:  # Log details for first run
                        data = result.get('data', {})
                        print(f"   📄 Pages: {data.get('page_count', 'Unknown')}")
                        print(f"   📝 Words: {data.get('word_count', 'Unknown')}")
                        print(f"   📊 Confidence: {data.get('confidence', 0) * 100:.1f}%")
                        print(f"   🔤 Text length: {len(data.get('extracted_text', ''))} chars")

                    print(f"   Run {run + 1}: {elapsed:.2f} ms")

            except Exception as e:
                print(f"   ❌ Run {run + 1} failed: {e}")
                times.append(60000)  # 60s timeout

        avg_time = sum(times) / len(times)
        min_time = min(times)
        max_time = max(times)
        print(f"   📊 OPTIMIZED OCR Stats: avg={avg_time:.2f}ms, min={min_time:.2f}ms, max={max_time:.2f}ms")

        # Store extracted text for other tests
        if hasattr(self, 'extracted_text'):
            return

        try:
            async with self.session.post(f"{self.base_url}/api/v1/ocr", json=payload) as response:
                result = await response.json()
                if result.get('success'):
                    self.extracted_text = result['data']['extracted_text']
        except Exception as e:
            print(f"   ⚠️ Could not store extracted text: {e}")
            self.extracted_text = "Sample text for testing"

    async def _test_optimized_classification(self, runs: int):
        """Test classification with optimizations."""
        print("\n🏷️ Testing OPTIMIZED Classification Performance...")

        if not hasattr(self, 'extracted_text'):
            print("   ⚠️ No extracted text available, skipping classification test")
            return

        # Test Google Cloud (optimized primary)
        print("   📊 Testing Google Cloud Natural Language API (OPTIMIZED):")
        payload = {
            "text": self.extracted_text[:6000],  # Text limit optimization
            "category": None
        }

        times = []
        for run in range(runs):
            start = time.time()
            try:
                async with self.session.post(
                    f"{self.base_url}/api/v1/classify",
                    json=payload,
                    timeout=aiohttp.ClientTimeout(total=15)  # Reduced timeout
                ) as response:
                    result = await response.json()
                    elapsed = (time.time() - start) * 1000
                    times.append(elapsed)

                    if run == 0:
                        data = result.get('data', {})
                        print(f"      🏷️ Category: {data.get('category', 'Unknown')}")
                        print(f"      📊 Confidence: {data.get('confidence', 0) * 100:.1f}%")
                        print(f"      🔧 API Provider: {data.get('provider', 'Unknown')}")

                    print(f"      Run {run + 1}: {elapsed:.2f} ms")

            except Exception as e:
                print(f"      ❌ Run {run + 1} failed: {e}")
                times.append(15000)  # 15s timeout

        avg_time = sum(times) / len(times)
        print(f"      📊 OPTIMIZED Google Cloud Stats: avg={avg_time:.2f}ms")

    async def _test_optimized_extraction(self, runs: int):
        """Test entity extraction with optimizations."""
        print("\n🔍 Testing OPTIMIZED Entity Extraction Performance...")

        if not hasattr(self, 'extracted_text'):
            print("   ⚠️ No extracted text available, skipping extraction test")
            return

        payload = {
            "text": self.extracted_text[:6000],  # Reduced text limit
            "category": "ENGINEERING",
            "entity_types": ["PERSON", "ORGANIZATION", "DATE", "AMOUNT"]  # Limited types
        }

        times = []
        for run in range(runs):
            start = time.time()
            try:
                async with self.session.post(
                    f"{self.base_url}/api/v1/extract",
                    json=payload,
                    timeout=aiohttp.ClientTimeout(total=20)  # Reduced timeout
                ) as response:
                    result = await response.json()
                    elapsed = (time.time() - start) * 1000
                    times.append(elapsed)

                    if run == 0:
                        data = result.get('data', {})
                        entities = data.get('entities', [])
                        print(f"   🔍 Entities found: {len(entities)}")
                        if entities:
                            sample_types = [e.get('type') for e in entities[:5]]
                            print(f"   📝 Sample entities: {sample_types}")

                    print(f"   Run {run + 1}: {elapsed:.2f} ms")

            except Exception as e:
                print(f"   ❌ Run {run + 1} failed: {e}")
                times.append(20000)  # 20s timeout

        avg_time = sum(times) / len(times)
        min_time = min(times)
        max_time = max(times)
        print(f"   📊 OPTIMIZED Extraction Stats: avg={avg_time:.2f}ms, min={min_time:.2f}ms, max={max_time:.2f}ms")

    async def _test_optimized_priority(self, runs: int):
        """Test priority scoring with optimizations."""
        print("\n🚨 Testing OPTIMIZED Priority Scoring Performance...")

        if not hasattr(self, 'extracted_text'):
            print("   ⚠️ No extracted text available, skipping priority test")
            return

        payload = {
            "text": self.extracted_text[:4000],  # Further reduced for fast rules
            "category": "ENGINEERING",
            "entities": {}
        }

        times = []
        for run in range(runs):
            start = time.time()
            try:
                async with self.session.post(
                    f"{self.base_url}/api/v1/priority",
                    json=payload,
                    timeout=aiohttp.ClientTimeout(total=15)  # Reduced timeout
                ) as response:
                    result = await response.json()
                    elapsed = (time.time() - start) * 1000
                    times.append(elapsed)

                    if run == 0:
                        data = result.get('data', {})
                        print(f"   🚨 Priority Score: {data.get('priority_score', 'Unknown')}/10")
                        print(f"   📈 Priority Level: {data.get('priority_level', 'Unknown')}")
                        print(f"   🎯 Action Required: {data.get('action_required', False)}")

                    print(f"   Run {run + 1}: {elapsed:.2f} ms")

            except Exception as e:
                print(f"   ❌ Run {run + 1} failed: {e}")
                times.append(15000)  # 15s timeout

        avg_time = sum(times) / len(times)
        min_time = min(times)
        max_time = max(times)
        print(f"   📊 OPTIMIZED Priority Stats: avg={avg_time:.2f}ms, min={min_time:.2f}ms, max={max_time:.2f}ms")

    async def _test_optimized_summarization(self, runs: int):
        """Test summarization with optimizations."""
        print("\n📝 Testing OPTIMIZED Summarization Performance...")

        if not hasattr(self, 'extracted_text'):
            print("   ⚠️ No extracted text available, skipping summarization test")
            return

        payload = {
            "text": self.extracted_text[:4000],  # Reduced text limit
            "category": "ENGINEERING",
            "priority": 4,  # Low priority to trigger extractive mode
            "max_length": 300,  # Reduced max length
            "include_action_items": True
        }

        times = []
        for run in range(runs):
            start = time.time()
            try:
                async with self.session.post(
                    f"{self.base_url}/api/v1/summarize",
                    json=payload,
                    timeout=aiohttp.ClientTimeout(total=20)  # Reduced timeout
                ) as response:
                    result = await response.json()
                    elapsed = (time.time() - start) * 1000
                    times.append(elapsed)

                    if run == 0:
                        data = result.get('data', {})
                        summary = data.get('executive_summary', '')
                        actions = data.get('action_items', [])
                        print(f"   📝 Summary length: {len(summary)} chars")
                        print(f"   🎯 Action items: {len(actions)}")

                    print(f"   Run {run + 1}: {elapsed:.2f} ms")

            except Exception as e:
                print(f"   ❌ Run {run + 1} failed: {e}")
                times.append(20000)  # 20s timeout

        avg_time = sum(times) / len(times)
        min_time = min(times)
        max_time = max(times)
        print(f"   📊 OPTIMIZED Summary Stats: avg={avg_time:.2f}ms, min={min_time:.2f}ms, max={max_time:.2f}ms")

async def main():
    """Run optimized performance test."""

    if len(sys.argv) < 2:
        print("Usage: python optimized_performance_test.py <pdf_path>")
        sys.exit(1)

    pdf_path = sys.argv[1]

    async with OptimizedPerformanceTester() as tester:
        await tester.test_full_optimized_pipeline(pdf_path)

if __name__ == "__main__":
    asyncio.run(main())
