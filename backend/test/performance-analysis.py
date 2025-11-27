#!/usr/bin/env python3
"""
Performance Analysis Suite - Individual Process Step Testing
================================================================
This script tests each process step separately to identify bottlenecks
and measure exact latency for optimization.

Usage:
    python performance-analysis.py [pdf_path]

Default test file: engineering/saction_order.pdf
"""

import os
import sys
import json
import base64
import time
import statistics
from pathlib import Path
from typing import Dict, List, Tuple

# Try to import requests, fall back to httpx if available
try:
    import requests
    HTTP_CLIENT = "requests"
except ImportError:
    try:
        import httpx
        HTTP_CLIENT = "httpx"
    except ImportError:
        print("❌ Error: Neither 'requests' nor 'httpx' is installed.")
        sys.exit(1)

# Configuration
API_BASE_URL = "http://localhost:8001"
TIMEOUT_SECONDS = 60
RUNS_PER_TEST = 3  # Number of runs for averaging

# Test file path
DEFAULT_TEST_FILE = "d:/SIH 2025/KMRL Project/DataTrack-KMRL-SIH2025/data/sample-documents/engineering/saction_order.pdf"


class PerformanceTester:
    """Performance testing suite for DataTrack AI Service."""

    def __init__(self, test_file_path: str):
        self.test_file = Path(test_file_path)
        self.base64_content = None
        self.extracted_text = None
        self.results = {}

        if not self.test_file.exists():
            raise FileNotFoundError(f"Test file not found: {self.test_file}")

        print(f"🔧 Performance Analysis for: {self.test_file.name}")
        print(f"📁 File size: {self.test_file.stat().st_size / 1024:.2f} KB")
        print(f"🔄 Runs per test: {RUNS_PER_TEST}")
        print()

    def prepare_test_data(self):
        """Prepare test data (base64 encoding)."""
        print("📦 Preparing test data...")
        start_time = time.time()

        with open(self.test_file, "rb") as f:
            file_bytes = f.read()

        self.base64_content = base64.b64encode(file_bytes).decode("utf-8")

        prep_time = (time.time() - start_time) * 1000
        print(f"   ✅ Base64 encoding: {prep_time:.2f} ms")
        print(f"   📏 Base64 length: {len(self.base64_content):,} characters")
        print()

    def make_request(self, endpoint: str, payload: dict) -> Tuple[dict, float]:
        """Make HTTP request and measure response time."""
        start_time = time.time()

        if HTTP_CLIENT == "requests":
            response = requests.post(
                f"{API_BASE_URL}{endpoint}",
                json=payload,
                timeout=TIMEOUT_SECONDS
            )
            response_data = response.json()
        else:  # httpx
            with httpx.Client(timeout=TIMEOUT_SECONDS) as client:
                response = client.post(
                    f"{API_BASE_URL}{endpoint}",
                    json=payload
                )
                response_data = response.json()

        response_time = (time.time() - start_time) * 1000
        return response_data, response_time

    def test_ocr_performance(self) -> Dict[str, float]:
        """Test OCR performance in isolation."""
        print("🔍 Testing OCR Performance...")
        times = []

        payload = {
            "image_base64": self.base64_content,
            "file_type": "pdf",
            "enhance_text": True,
            "language_hints": ["en"]
        }

        for run in range(RUNS_PER_TEST):
            try:
                response, response_time = self.make_request("/api/v1/ocr", payload)

                if response.get("success"):
                    times.append(response_time)

                    # Store extracted text for later tests
                    if run == 0:
                        ocr_data = response.get("data", {})
                        self.extracted_text = ocr_data.get("extracted_text", "")

                        print(f"   📄 Pages: {ocr_data.get('page_count', 0)}")
                        print(f"   📝 Words: {ocr_data.get('word_count', 0)}")
                        print(f"   📊 Confidence: {ocr_data.get('confidence', 0):.1%}")
                        print(f"   🔤 Text length: {len(self.extracted_text):,} chars")

                print(f"   Run {run + 1}: {response_time:.2f} ms")

            except Exception as e:
                print(f"   ❌ Run {run + 1} failed: {e}")

        if not times:
            print("   ❌ All OCR tests failed!")
            return {}

        stats = {
            "min": min(times),
            "max": max(times),
            "avg": statistics.mean(times),
            "median": statistics.median(times)
        }

        print(f"   📊 OCR Stats: avg={stats['avg']:.2f}ms, min={stats['min']:.2f}ms, max={stats['max']:.2f}ms")
        print()
        return stats

    def test_classification_performance(self) -> Dict[str, float]:
        """Test classification performance (Google Cloud vs Gemini)."""
        if not self.extracted_text:
            print("   ⚠️ No extracted text available for classification test")
            return {}

        print("🏷️ Testing Classification Performance...")
        results = {}

        # Test Google Cloud Natural Language API (primary)
        print("   📊 Testing Google Cloud Natural Language API:")
        times_gc = []

        payload_gc = {
            "text": self.extracted_text,
            "language_hint": "en",
            "include_reasoning": True
        }

        for run in range(RUNS_PER_TEST):
            try:
                response, response_time = self.make_request("/api/v1/classify", payload_gc)

                if response.get("success"):
                    times_gc.append(response_time)

                    if run == 0:
                        data = response.get("data", {})
                        print(f"      🏷️ Category: {data.get('category', 'N/A')}")
                        print(f"      📊 Confidence: {data.get('confidence', 0):.1%}")
                        print(f"      🔧 API Provider: {data.get('api_provider', 'N/A')}")

                print(f"      Run {run + 1}: {response_time:.2f} ms")

            except Exception as e:
                print(f"      ❌ Run {run + 1} failed: {e}")

        if times_gc:
            results["google_cloud"] = {
                "min": min(times_gc),
                "max": max(times_gc),
                "avg": statistics.mean(times_gc),
                "median": statistics.median(times_gc)
            }
            print(f"      📊 Google Cloud Stats: avg={results['google_cloud']['avg']:.2f}ms")

        # Test Gemini fallback
        print("   🧠 Testing Gemini Classification:")
        times_gemini = []

        for run in range(RUNS_PER_TEST):
            try:
                response, response_time = self.make_request("/api/v1/classify/gemini", payload_gc)

                if response.get("success"):
                    times_gemini.append(response_time)

                    if run == 0:
                        data = response.get("data", {})
                        print(f"      🏷️ Category: {data.get('category', 'N/A')}")
                        print(f"      📊 Confidence: {data.get('confidence', 0):.1%}")

                print(f"      Run {run + 1}: {response_time:.2f} ms")

            except Exception as e:
                print(f"      ❌ Run {run + 1} failed: {e}")

        if times_gemini:
            results["gemini"] = {
                "min": min(times_gemini),
                "max": max(times_gemini),
                "avg": statistics.mean(times_gemini),
                "median": statistics.median(times_gemini)
            }
            print(f"      📊 Gemini Stats: avg={results['gemini']['avg']:.2f}ms")

        print()
        return results

    def test_extraction_performance(self) -> Dict[str, float]:
        """Test entity extraction performance."""
        if not self.extracted_text:
            print("   ⚠️ No extracted text available for extraction test")
            return {}

        print("🔍 Testing Entity Extraction Performance...")
        times = []

        payload = {
            "text": self.extracted_text,
            "category": "ENGINEERING",
            "entity_types": ["PERSON", "ORGANIZATION", "DATE", "MONEY"],
            "include_summary": True
        }

        for run in range(RUNS_PER_TEST):
            try:
                response, response_time = self.make_request("/api/v1/extract", payload)

                if response.get("success"):
                    times.append(response_time)

                    if run == 0:
                        data = response.get("data", {})
                        entities = data.get("entities", [])
                        print(f"   🔍 Entities found: {len(entities)}")
                        if entities:
                            print(f"   📝 Sample entities: {[e.get('type') for e in entities[:5]]}")

                print(f"   Run {run + 1}: {response_time:.2f} ms")

            except Exception as e:
                print(f"   ❌ Run {run + 1} failed: {e}")

        if not times:
            return {}

        stats = {
            "min": min(times),
            "max": max(times),
            "avg": statistics.mean(times),
            "median": statistics.median(times)
        }

        print(f"   📊 Extraction Stats: avg={stats['avg']:.2f}ms, min={stats['min']:.2f}ms, max={stats['max']:.2f}ms")
        print()
        return stats

    def test_priority_performance(self) -> Dict[str, float]:
        """Test priority scoring performance."""
        if not self.extracted_text:
            print("   ⚠️ No extracted text available for priority test")
            return {}

        print("🚨 Testing Priority Scoring Performance...")
        times = []

        payload = {
            "text": self.extracted_text,
            "category": "ENGINEERING",
            "entities": {},
            "deadline_context": None
        }

        for run in range(RUNS_PER_TEST):
            try:
                response, response_time = self.make_request("/api/v1/priority", payload)

                if response.get("success"):
                    times.append(response_time)

                    if run == 0:
                        data = response.get("data", {})
                        print(f"   🚨 Priority Score: {data.get('priority_score', 0)}/10")
                        print(f"   📈 Priority Level: {data.get('priority_level', 'N/A')}")
                        print(f"   🎯 Action Required: {data.get('action_required', False)}")

                print(f"   Run {run + 1}: {response_time:.2f} ms")

            except Exception as e:
                print(f"   ❌ Run {run + 1} failed: {e}")

        if not times:
            return {}

        stats = {
            "min": min(times),
            "max": max(times),
            "avg": statistics.mean(times),
            "median": statistics.median(times)
        }

        print(f"   📊 Priority Stats: avg={stats['avg']:.2f}ms, min={stats['min']:.2f}ms, max={stats['max']:.2f}ms")
        print()
        return stats

    def test_summarization_performance(self) -> Dict[str, float]:
        """Test summarization performance."""
        if not self.extracted_text:
            print("   ⚠️ No extracted text available for summarization test")
            return {}

        print("📝 Testing Summarization Performance...")
        times = []

        payload = {
            "text": self.extracted_text,
            "category": "ENGINEERING",
            "priority": 7,
            "max_summary_length": 500,
            "include_action_items": True
        }

        for run in range(RUNS_PER_TEST):
            try:
                response, response_time = self.make_request("/api/v1/summarize", payload)

                if response.get("success"):
                    times.append(response_time)

                    if run == 0:
                        data = response.get("data", {})
                        summary = data.get("summary", "")
                        action_items = data.get("action_items", [])
                        print(f"   📝 Summary length: {len(summary)} chars")
                        print(f"   🎯 Action items: {len(action_items)}")

                print(f"   Run {run + 1}: {response_time:.2f} ms")

            except Exception as e:
                print(f"   ❌ Run {run + 1} failed: {e}")

        if not times:
            return {}

        stats = {
            "min": min(times),
            "max": max(times),
            "avg": statistics.mean(times),
            "median": statistics.median(times)
        }

        print(f"   📊 Summary Stats: avg={stats['avg']:.2f}ms, min={stats['min']:.2f}ms, max={stats['max']:.2f}ms")
        print()
        return stats

    def run_full_analysis(self):
        """Run complete performance analysis."""
        print("🚀 Starting Performance Analysis")
        print("=" * 70)

        # Prepare test data
        self.prepare_test_data()

        # Run individual tests
        ocr_stats = self.test_ocr_performance()
        classification_stats = self.test_classification_performance()
        extraction_stats = self.test_extraction_performance()
        priority_stats = self.test_priority_performance()
        summary_stats = self.test_summarization_performance()

        # Compile results
        self.results = {
            "file_info": {
                "name": self.test_file.name,
                "size_kb": round(self.test_file.stat().st_size / 1024, 2),
                "base64_chars": len(self.base64_content) if self.base64_content else 0,
                "text_length": len(self.extracted_text) if self.extracted_text else 0
            },
            "performance": {
                "ocr": ocr_stats,
                "classification": classification_stats,
                "extraction": extraction_stats,
                "priority": priority_stats,
                "summarization": summary_stats
            }
        }

        self.analyze_results()

    def analyze_results(self):
        """Analyze results and provide optimization recommendations."""
        print("📊 PERFORMANCE ANALYSIS RESULTS")
        print("=" * 70)

        perf = self.results["performance"]
        file_info = self.results["file_info"]

        print(f"📁 Test File: {file_info['name']} ({file_info['size_kb']} KB)")
        print(f"📝 Extracted Text: {file_info['text_length']:,} characters")
        print()

        # Individual step analysis
        steps = []

        if perf.get("ocr"):
            steps.append(("OCR", perf["ocr"]["avg"]))
            print(f"📄 OCR Average: {perf['ocr']['avg']:.2f} ms")

        if perf.get("classification"):
            if "google_cloud" in perf["classification"]:
                gc_avg = perf["classification"]["google_cloud"]["avg"]
                steps.append(("Classification (Google)", gc_avg))
                print(f"🏷️ Classification (Google Cloud): {gc_avg:.2f} ms")

            if "gemini" in perf["classification"]:
                gemini_avg = perf["classification"]["gemini"]["avg"]
                steps.append(("Classification (Gemini)", gemini_avg))
                print(f"🧠 Classification (Gemini): {gemini_avg:.2f} ms")

        if perf.get("extraction"):
            steps.append(("Extraction", perf["extraction"]["avg"]))
            print(f"🔍 Entity Extraction: {perf['extraction']['avg']:.2f} ms")

        if perf.get("priority"):
            steps.append(("Priority", perf["priority"]["avg"]))
            print(f"🚨 Priority Scoring: {perf['priority']['avg']:.2f} ms")

        if perf.get("summarization"):
            steps.append(("Summarization", perf["summarization"]["avg"]))
            print(f"📝 Summarization: {perf['summarization']['avg']:.2f} ms")

        print()

        # Total time calculation
        total_time = sum(time for _, time in steps)
        print(f"⏱️ TOTAL AVERAGE TIME: {total_time:.2f} ms ({total_time/1000:.2f} seconds)")
        print()

        # Bottleneck analysis
        if steps:
            steps.sort(key=lambda x: x[1], reverse=True)
            print("🔍 BOTTLENECK ANALYSIS (Slowest to Fastest):")
            for i, (step, time_ms) in enumerate(steps):
                percentage = (time_ms / total_time) * 100
                print(f"   {i+1}. {step}: {time_ms:.2f} ms ({percentage:.1f}%)")
            print()

        self.provide_optimization_recommendations()

    def provide_optimization_recommendations(self):
        """Provide specific optimization recommendations."""
        print("💡 OPTIMIZATION RECOMMENDATIONS")
        print("=" * 70)

        perf = self.results["performance"]

        # OCR optimization
        if perf.get("ocr") and perf["ocr"]["avg"] > 5000:  # > 5 seconds
            print("📄 OCR Optimization:")
            print("   • Consider image preprocessing (resize, enhance contrast)")
            print("   • Use lower DPI for faster processing of large documents")
            print("   • Implement page-level parallel processing")
            print("   • Cache OCR results for identical documents")
            print()

        # Classification optimization
        if perf.get("classification"):
            gc_time = perf["classification"].get("google_cloud", {}).get("avg", 0)
            gemini_time = perf["classification"].get("gemini", {}).get("avg", 0)

            print("🏷️ Classification Optimization:")
            if gc_time > 0 and gemini_time > 0:
                if gc_time < gemini_time:
                    print(f"   • Google Cloud is faster ({gc_time:.0f}ms vs {gemini_time:.0f}ms)")
                    print("   • Continue using Google Cloud as primary")
                else:
                    print(f"   • Gemini is faster ({gemini_time:.0f}ms vs {gc_time:.0f}ms)")
                    print("   • Consider switching to Gemini as primary")

            if max(gc_time, gemini_time) > 2000:  # > 2 seconds
                print("   • Implement text truncation for very long documents")
                print("   • Use caching for repeated classifications")
                print("   • Consider batch processing for multiple documents")
            print()

        # Extraction optimization
        if perf.get("extraction") and perf["extraction"]["avg"] > 1000:  # > 1 second
            print("🔍 Extraction Optimization:")
            print("   • Limit entity types to only necessary ones")
            print("   • Use regex patterns for simple entity detection")
            print("   • Implement result caching")
            print("   • Process entities in parallel")
            print()

        # Priority optimization
        if perf.get("priority") and perf["priority"]["avg"] > 1000:  # > 1 second
            print("🚨 Priority Optimization:")
            print("   • Simplify priority scoring algorithm")
            print("   • Use rule-based scoring for common document types")
            print("   • Cache scoring results for similar content")
            print()

        # Summarization optimization
        if perf.get("summarization") and perf["summarization"]["avg"] > 3000:  # > 3 seconds
            print("📝 Summarization Optimization:")
            print("   • Reduce max_summary_length for faster processing")
            print("   • Use simpler summarization for low-priority documents")
            print("   • Implement streaming responses for real-time feedback")
            print("   • Consider extractive summarization for speed")
            print()

        # General recommendations
        print("🚀 General Performance Optimizations:")
        print("   • Implement Redis caching for repeated operations")
        print("   • Use connection pooling for API requests")
        print("   • Add request queuing for high-volume processing")
        print("   • Consider async processing for non-critical steps")
        print("   • Implement progressive loading (show results as they complete)")
        print("   • Use CDN for static resources and models")
        print()


def main():
    """Main function to run performance analysis."""

    # Determine test file
    if len(sys.argv) > 1:
        test_file = sys.argv[1]
    else:
        test_file = DEFAULT_TEST_FILE

    try:
        tester = PerformanceTester(test_file)
        tester.run_full_analysis()

    except FileNotFoundError as e:
        print(f"❌ Error: {e}")
        sys.exit(1)
    except KeyboardInterrupt:
        print("\n⚠️ Analysis interrupted by user")
        sys.exit(1)
    except Exception as e:
        print(f"❌ Unexpected error: {e}")
        sys.exit(1)


if __name__ == "__main__":
    main()
