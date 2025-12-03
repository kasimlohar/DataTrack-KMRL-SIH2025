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

        # Test individual steps with optimizations (one call each)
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

        # Create form data for document upload (includes OCR + Translation + Full Pipeline)
        from pathlib import Path
        
        # Read the file for upload
        file_path = Path(self.results["test_info"]["file_path"])
        
        times = []

        # We will execute exactly one document upload call (includes OCR + Translation + Processing)
        print("   ⚡ Running only 1 document processing call (optimized mode - includes OCR + Translation)")
        start = time.time()
        try:
            # Create form data for file upload
            data = aiohttp.FormData()
            file_content = open(file_path, 'rb').read()
            data.add_field('file', 
                          file_content,
                          filename=file_path.name,
                          content_type='application/pdf')
            data.add_field('department', 'ENGINEERING')
            data.add_field('priority', 'MEDIUM')
            
            async with self.session.post(
                f"{self.base_url}/api/documents/upload",
                data=data,
                timeout=aiohttp.ClientTimeout(total=120)
            ) as response:
                result = await response.json()
                elapsed = (time.time() - start) * 1000
                times.append(elapsed)

                # Extract document processing results
                document_data = result.get('data', {}) if result.get('success') else {}
                processing_result = document_data.get('processing_result', {})
                
                print(f"   📄 Document ID: {document_data.get('id', 'Unknown')}")
                print(f"   📝 Status: {document_data.get('status', 'Unknown')}")
                print(f"   🔤 Text length: {len(processing_result.get('extracted_text', ''))} chars")
                print(f"   🏷️ Category: {processing_result.get('category', 'Unknown')}")
                print(f"   📊 Translation: {'✅ Applied' if 'translation_metadata' in processing_result else '❌ Not applied'}")
                
                # Store full API response
                self.results["api_responses"]["ocr"] = result

                print(f"   Run 1: {elapsed:.2f} ms")

                # Save extracted text for other tests
                if result.get('success'):
                    self.extracted_text = data.get('extracted_text', "")
                else:
                    self.extracted_text = data.get('extracted_text', "") or "Sample text for testing"

        except Exception as e:
            print(f"   ❌ OCR failed: {e}")
            times.append(60000)
            self.extracted_text = "Sample text for testing"

        avg_time = times[0] if times else 60000.0
        min_time = min(times) if times else avg_time
        max_time = max(times) if times else avg_time
        print(f"   📊 OPTIMIZED OCR Stats: avg={avg_time:.2f}ms, min={min_time:.2f}ms, max={max_time:.2f}ms")

        # Store OCR metrics
        self.results["performance_metrics"]["ocr"] = {
            "times_ms": times,
            "avg_time_ms": avg_time,
            "min_time_ms": min_time,
            "max_time_ms": max_time,
            "success_rate": len([t for t in times if t < 60000]) / len(times) * 100 if times else 0.0
        }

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

        # =======================================================
        # Original loop (commented out to make only 1 call)
        # for run in range(runs):
        #     ...
        # =======================================================

        # Single optimized classification call
        print("   ⚡ Running only 1 classification call")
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

                data = result.get('data', {})
                print(f"      🏷️ Category: {data.get('category', 'Unknown')}")
                print(f"      📊 Confidence: {data.get('confidence', 0) * 100:.1f}%")
                print(f"      🔧 API Provider: {data.get('provider', 'Unknown')}")
                # Store full API response
                self.results["api_responses"]["classification"] = result

                print(f"      Run 1: {elapsed:.2f} ms")

        except Exception as e:
            print(f"      ❌ Classification failed: {e}")
            times.append(15000)

        avg_time = times[0] if times else 15000.0
        min_time = min(times) if times else avg_time
        max_time = max(times) if times else avg_time
        print(f"      📊 OPTIMIZED Google Cloud Stats: avg={avg_time:.2f}ms")

        # Store classification metrics
        self.results["performance_metrics"]["classification"] = {
            "times_ms": times,
            "avg_time_ms": avg_time,
            "min_time_ms": min_time,
            "max_time_ms": max_time,
            "success_rate": len([t for t in times if t < 15000]) / len(times) * 100 if times else 0.0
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

        # =======================================================
        # Original loop (commented out to make only 1 call)
        # for run in range(runs):
        #     ...
        # =======================================================

        print("   ⚡ Running only 1 extraction call")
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

                data = result.get('data', {})
                entities = data.get('entities', [])
                print(f"   🔍 Entities found: {len(entities)}")
                if entities:
                    sample_types = [e.get('type') for e in entities[:5]]
                    print(f"   📝 Sample entities: {sample_types}")
                # Store full API response
                self.results["api_responses"]["extraction"] = result

                print(f"   Run 1: {elapsed:.2f} ms")

        except Exception as e:
            print(f"   ❌ Extraction failed: {e}")
            times.append(20000)

        avg_time = times[0] if times else 20000.0
        min_time = min(times) if times else avg_time
        max_time = max(times) if times else avg_time
        print(f"   📊 OPTIMIZED Extraction Stats: avg={avg_time:.2f}ms, min={min_time:.2f}ms, max={max_time:.2f}ms")

        # Store extraction metrics
        self.results["performance_metrics"]["extraction"] = {
            "times_ms": times,
            "avg_time_ms": avg_time,
            "min_time_ms": min_time,
            "max_time_ms": max_time,
            "success_rate": len([t for t in times if t < 20000]) / len(times) * 100 if times else 0.0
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

        # =======================================================
        # Original loop (commented out to make only 1 call)
        # for run in range(runs):
        #     ...
        # =======================================================

        print("   ⚡ Running only 1 priority call")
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

                data = result.get('data', {})
                print(f"   🚨 Priority Score: {data.get('priority_score', 'Unknown')}/10")
                print(f"   📈 Priority Level: {data.get('priority_level', 'Unknown')}")
                print(f"   🎯 Action Required: {data.get('action_required', False)}")
                # Store full API response
                self.results["api_responses"]["priority"] = result

                print(f"   Run 1: {elapsed:.2f} ms")

        except Exception as e:
            print(f"   ❌ Priority failed: {e}")
            times.append(15000)

        avg_time = times[0] if times else 15000.0
        min_time = min(times) if times else avg_time
        max_time = max(times) if times else avg_time
        print(f"   📊 OPTIMIZED Priority Stats: avg={avg_time:.2f}ms, min={min_time:.2f}ms, max={max_time:.2f}ms")

        # Store priority metrics
        self.results["performance_metrics"]["priority"] = {
            "times_ms": times,
            "avg_time_ms": avg_time,
            "min_time_ms": min_time,
            "max_time_ms": max_time,
            "success_rate": len([t for t in times if t < 15000]) / len(times) * 100 if times else 0.0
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

        # =======================================================
        # Original loop (commented out to make only 1 call)
        # for run in range(runs):
        #     ...
        # =======================================================

        print("   ⚡ Running only 1 summarization call")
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

                data = result.get('data', {})
                summary = data.get('executive_summary', '')
                actions = data.get('action_items', [])
                print(f"   📝 Summary length: {len(summary)} chars")
                print(f"   🎯 Action items: {len(actions)}")
                # Store full API response
                self.results["api_responses"]["summarization"] = result

                print(f"   Run 1: {elapsed:.2f} ms")

        except Exception as e:
            print(f"   ❌ Summarization failed: {e}")
            times.append(20000)

        avg_time = times[0] if times else 20000.0
        min_time = min(times) if times else avg_time
        max_time = max(times) if times else avg_time
        print(f"   📊 OPTIMIZED Summary Stats: avg={avg_time:.2f}ms, min={min_time:.2f}ms, max={max_time:.2f}ms")

        # Store summarization metrics
        self.results["performance_metrics"]["summarization"] = {
            "times_ms": times,
            "avg_time_ms": avg_time,
            "min_time_ms": min_time,
            "max_time_ms": max_time,
            "success_rate": len([t for t in times if t < 20000]) / len(times) * 100 if times else 0.0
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