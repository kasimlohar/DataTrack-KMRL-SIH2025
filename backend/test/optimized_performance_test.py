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
        self.results = {
            "test_info": {},
            "performance_metrics": {},
            "total_stats": {},
            "optimization_summary": {},
            "api_responses": {}
        }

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

        # Store test information
        self.results["test_info"] = {
            "file_name": Path(pdf_path).name,
            "file_path": pdf_path,
            "runs_per_test": runs,
            "test_timestamp": time.strftime("%Y-%m-%d %H:%M:%S"),
            "base_url": self.base_url
        }

        # Load PDF file
        if not os.path.exists(pdf_path):
            print(f"❌ File not found: {pdf_path}")
            return

        with open(pdf_path, 'rb') as f:
            pdf_data = f.read()

        file_size_kb = len(pdf_data) / 1024
        print(f"📁 File size: {file_size_kb:.2f} KB")
        print(f"🔄 Runs per test: {runs}")

        # Store file information
        self.results["test_info"]["file_size_kb"] = file_size_kb

        # Prepare base64 data
        prep_start = time.time()
        base64_data = base64.b64encode(pdf_data).decode('utf-8')
        prep_time = (time.time() - prep_start) * 1000
        print(f"   ✅ Base64 encoding: {prep_time:.2f} ms")
        print(f"   📏 Base64 length: {len(base64_data):,} characters")

        # Store preparation metrics
        self.results["test_info"]["preparation_time_ms"] = prep_time
        self.results["test_info"]["base64_length"] = len(base64_data)

        # Test individual steps with optimizations
        await self._test_optimized_ocr(base64_data, runs)
        await self._test_optimized_classification(runs)
        await self._test_optimized_extraction(runs)
        await self._test_optimized_priority(runs)
        await self._test_optimized_summarization(runs)

        # Calculate and display total statistics
        self._calculate_total_stats()
        self._display_total_stats()

        # Save results to JSON file
        await self._save_results_to_json()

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
                        # Store full API response
                        self.results["api_responses"]["ocr"] = result

                    print(f"   Run {run + 1}: {elapsed:.2f} ms")

            except Exception as e:
                print(f"   ❌ Run {run + 1} failed: {e}")
                times.append(60000)  # 60s timeout

        avg_time = sum(times) / len(times)
        min_time = min(times)
        max_time = max(times)
        print(f"   📊 OPTIMIZED OCR Stats: avg={avg_time:.2f}ms, min={min_time:.2f}ms, max={max_time:.2f}ms")

        # Store OCR metrics
        self.results["performance_metrics"]["ocr"] = {
            "times_ms": times,
            "avg_time_ms": avg_time,
            "min_time_ms": min_time,
            "max_time_ms": max_time,
            "success_rate": len([t for t in times if t < 60000]) / len(times) * 100
        }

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
                        # Store full API response
                        self.results["api_responses"]["classification"] = result

                    print(f"      Run {run + 1}: {elapsed:.2f} ms")

            except Exception as e:
                print(f"      ❌ Run {run + 1} failed: {e}")
                times.append(15000)  # 15s timeout

        avg_time = sum(times) / len(times)
        print(f"      📊 OPTIMIZED Google Cloud Stats: avg={avg_time:.2f}ms")

        # Store classification metrics
        self.results["performance_metrics"]["classification"] = {
            "times_ms": times,
            "avg_time_ms": avg_time,
            "min_time_ms": min(times),
            "max_time_ms": max(times),
            "success_rate": len([t for t in times if t < 15000]) / len(times) * 100
        }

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
                        # Store full API response
                        self.results["api_responses"]["extraction"] = result

                    print(f"   Run {run + 1}: {elapsed:.2f} ms")

            except Exception as e:
                print(f"   ❌ Run {run + 1} failed: {e}")
                times.append(20000)  # 20s timeout

        avg_time = sum(times) / len(times)
        min_time = min(times)
        max_time = max(times)
        print(f"   📊 OPTIMIZED Extraction Stats: avg={avg_time:.2f}ms, min={min_time:.2f}ms, max={max_time:.2f}ms")

        # Store extraction metrics
        self.results["performance_metrics"]["extraction"] = {
            "times_ms": times,
            "avg_time_ms": avg_time,
            "min_time_ms": min_time,
            "max_time_ms": max_time,
            "success_rate": len([t for t in times if t < 20000]) / len(times) * 100
        }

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
                        # Store full API response
                        self.results["api_responses"]["priority"] = result

                    print(f"   Run {run + 1}: {elapsed:.2f} ms")

            except Exception as e:
                print(f"   ❌ Run {run + 1} failed: {e}")
                times.append(15000)  # 15s timeout

        avg_time = sum(times) / len(times)
        min_time = min(times)
        max_time = max(times)
        print(f"   📊 OPTIMIZED Priority Stats: avg={avg_time:.2f}ms, min={min_time:.2f}ms, max={max_time:.2f}ms")

        # Store priority metrics
        self.results["performance_metrics"]["priority"] = {
            "times_ms": times,
            "avg_time_ms": avg_time,
            "min_time_ms": min_time,
            "max_time_ms": max_time,
            "success_rate": len([t for t in times if t < 15000]) / len(times) * 100
        }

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
                        # Store full API response
                        self.results["api_responses"]["summarization"] = result

                    print(f"   Run {run + 1}: {elapsed:.2f} ms")

            except Exception as e:
                print(f"   ❌ Run {run + 1} failed: {e}")
                times.append(20000)  # 20s timeout

        avg_time = sum(times) / len(times)
        min_time = min(times)
        max_time = max(times)
        print(f"   📊 OPTIMIZED Summary Stats: avg={avg_time:.2f}ms, min={min_time:.2f}ms, max={max_time:.2f}ms")

        # Store summarization metrics
        self.results["performance_metrics"]["summarization"] = {
            "times_ms": times,
            "avg_time_ms": avg_time,
            "min_time_ms": min_time,
            "max_time_ms": max_time,
            "success_rate": len([t for t in times if t < 20000]) / len(times) * 100
        }

    def _calculate_total_stats(self):
        """Calculate total statistics across all tests."""
        all_times = []
        all_avg_times = []
        all_min_times = []
        all_max_times = []

        for test_name, metrics in self.results["performance_metrics"].items():
            all_times.extend(metrics["times_ms"])
            all_avg_times.append(metrics["avg_time_ms"])
            all_min_times.append(metrics["min_time_ms"])
            all_max_times.append(metrics["max_time_ms"])

        # Calculate pipeline totals (sum of averages for one complete run)
        pipeline_avg = sum(all_avg_times)
        pipeline_min = sum(all_min_times)
        pipeline_max = sum(all_max_times)

        # Calculate individual operation totals
        total_operations = len(all_times)
        overall_avg = sum(all_times) / len(all_times) if all_times else 0
        overall_min = min(all_times) if all_times else 0
        overall_max = max(all_times) if all_times else 0

        self.results["total_stats"] = {
            "pipeline_performance": {
                "total_avg_time_ms": pipeline_avg,
                "total_min_time_ms": pipeline_min,
                "total_max_time_ms": pipeline_max,
                "total_avg_time_seconds": pipeline_avg / 1000,
                "total_min_time_seconds": pipeline_min / 1000,
                "total_max_time_seconds": pipeline_max / 1000
            },
            "individual_operations": {
                "total_operations": total_operations,
                "overall_avg_time_ms": overall_avg,
                "overall_min_time_ms": overall_min,
                "overall_max_time_ms": overall_max
            },
            "test_summary": {
                "total_tests_run": len(self.results["performance_metrics"]),
                "successful_tests": len([m for m in self.results["performance_metrics"].values() if m["success_rate"] > 50])
            }
        }

        # Add total avg time for full process to api_responses for easy access
        self.results["api_responses"]["total_avg_time_ms"] = pipeline_avg
        self.results["api_responses"]["total_avg_time_seconds"] = pipeline_avg / 1000

        # Add optimization summary
        self.results["optimization_summary"] = {
            "expected_improvements": {
                "ocr": "40% faster",
                "classification": "30% faster",
                "extraction": "60% faster",
                "priority": "70% faster",
                "summarization": "60% faster"
            },
            "total_expected_improvement": "63% faster",
            "baseline_time_estimate_seconds": 81.5,
            "optimized_time_estimate_seconds": 29.5
        }

    def _display_total_stats(self):
        """Display comprehensive total statistics."""
        print("\n" + "="*70)
        print("📊 COMPREHENSIVE PERFORMANCE SUMMARY")
        print("="*70)

        pipeline = self.results["total_stats"]["pipeline_performance"]
        operations = self.results["total_stats"]["individual_operations"]

        print(f"\n🏃‍♂️ FULL PIPELINE PERFORMANCE:")
        print(f"   📈 Average Total Time: {pipeline['total_avg_time_ms']:.2f} ms ({pipeline['total_avg_time_seconds']:.2f}s)")
        print(f"   ⚡ Best Case Time: {pipeline['total_min_time_ms']:.2f} ms ({pipeline['total_min_time_seconds']:.2f}s)")
        print(f"   🐌 Worst Case Time: {pipeline['total_max_time_ms']:.2f} ms ({pipeline['total_max_time_seconds']:.2f}s)")

        print(f"\n🔧 INDIVIDUAL OPERATIONS SUMMARY:")
        print(f"   🔢 Total Operations: {operations['total_operations']}")
        print(f"   📈 Average Operation Time: {operations['overall_avg_time_ms']:.2f} ms")
        print(f"   ⚡ Fastest Operation: {operations['overall_min_time_ms']:.2f} ms")
        print(f"   🐌 Slowest Operation: {operations['overall_max_time_ms']:.2f} ms")

        print(f"\n📋 DETAILED BREAKDOWN BY COMPONENT:")
        for component, metrics in self.results["performance_metrics"].items():
            print(f"   🔹 {component.upper()}:")
            print(f"      Avg: {metrics['avg_time_ms']:.2f}ms | Min: {metrics['min_time_ms']:.2f}ms | Max: {metrics['max_time_ms']:.2f}ms")
            print(f"      Success Rate: {metrics['success_rate']:.1f}%")

    async def _save_results_to_json(self):
        """Save test results to JSON file."""
        timestamp = time.strftime("%Y%m%d_%H%M%S")
        filename = f"optimized_performance_results_{timestamp}.json"

        # folder: tests/performance/testResults (example)
        base_dir = Path(__file__).parent          # current file's folder
        results_dir = base_dir / "testResults"    # your desired folder name
        results_dir.mkdir(parents=True, exist_ok=True)  # create if not exists

        filepath = results_dir / filename

        try:
            with open(filepath, 'w', encoding='utf-8') as f:
                json.dump(self.results, f, indent=2, ensure_ascii=False)

            print(f"\n💾 Results saved to: {filepath}")
            print(f"📁 File size: {filepath.stat().st_size / 1024:.2f} KB")

        except Exception as e:
            print(f"❌ Failed to save results: {e}")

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
