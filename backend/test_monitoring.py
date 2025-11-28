#!/usr/bin/env python3
"""
Test script for monitoring system validation.
Tests metrics, error tracking, and health monitoring.
"""

import requests
import time
import json
from typing import Dict, Any

BASE_URL = "http://localhost:8001"

def test_health_check() -> Dict[str, Any]:
    """Test health check endpoint."""
    print("🔍 Testing health check endpoint...")
    try:
        response = requests.get(f"{BASE_URL}/health")
        if response.status_code == 200:
            data = response.json()
            print("✅ Health check passed")
            print(f"   Status: {data['data']['status']}")
            print(f"   Uptime: {data['data']['uptime_seconds']:.1f}s")
            print(f"   Services: {data['data']['services']}")
            return {"success": True, "data": data}
        else:
            print(f"❌ Health check failed with status {response.status_code}")
            return {"success": False, "error": f"Status {response.status_code}"}
    except Exception as e:
        print(f"❌ Health check error: {e}")
        return {"success": False, "error": str(e)}

def test_prometheus_metrics() -> Dict[str, Any]:
    """Test Prometheus metrics endpoint."""
    print("\n🔍 Testing Prometheus metrics endpoint...")
    try:
        response = requests.get(f"{BASE_URL}/metrics")
        if response.status_code == 200:
            print("✅ Metrics endpoint accessible")
            content_type = response.headers.get('content-type', '')
            print(f"   Content-Type: {content_type}")

            # Check if it's Prometheus format or JSON
            if 'text/plain' in content_type or 'application/openmetrics-text' in content_type:
                lines = response.text.split('\n')[:10]
                print("   Sample metrics (first 10 lines):")
                for line in lines:
                    if line.strip():
                        print(f"     {line}")
            else:
                # It's JSON format (old implementation)
                data = response.json()
                print("   JSON metrics:")
                print(f"     Total requests: {data.get('total_requests', 0)}")
                print(f"     Error count: {data.get('error_count', 0)}")

            return {"success": True, "format": content_type}
        else:
            print(f"❌ Metrics endpoint failed with status {response.status_code}")
            return {"success": False, "error": f"Status {response.status_code}"}
    except Exception as e:
        print(f"❌ Metrics endpoint error: {e}")
        return {"success": False, "error": str(e)}

def test_error_endpoints() -> Dict[str, Any]:
    """Test error endpoints for monitoring validation."""
    print("\n🔍 Testing error endpoints...")
    results = {}

    error_tests = [
        {"endpoint": "/api/v1/test/errors/400", "expected_status": 400},
        {"endpoint": "/api/v1/test/errors/500", "expected_status": 500},
        {"endpoint": "/api/v1/test/errors/exception", "expected_status": 500},
    ]

    for test in error_tests:
        try:
            response = requests.get(f"{BASE_URL}{test['endpoint']}")
            if response.status_code == test['expected_status']:
                print(f"✅ {test['endpoint']} - Got expected {test['expected_status']}")
                results[test['endpoint']] = {"success": True, "status": response.status_code}
            else:
                print(f"❌ {test['endpoint']} - Expected {test['expected_status']}, got {response.status_code}")
                results[test['endpoint']] = {"success": False, "expected": test['expected_status'], "actual": response.status_code}
        except requests.exceptions.RequestException as e:
            # Check if it's a 404 (endpoint doesn't exist) or the expected error
            if hasattr(e, 'response') and e.response is not None:
                if e.response.status_code == test['expected_status']:
                    print(f"✅ {test['endpoint']} - Got expected {test['expected_status']} via exception")
                    results[test['endpoint']] = {"success": True, "status": e.response.status_code}
                elif e.response.status_code == 404:
                    print(f"⚠️ {test['endpoint']} - Endpoint not found (needs backend restart)")
                    results[test['endpoint']] = {"success": False, "error": "endpoint_not_found"}
                else:
                    print(f"❌ {test['endpoint']} - Unexpected status {e.response.status_code}")
                    results[test['endpoint']] = {"success": False, "error": f"Status {e.response.status_code}"}
            else:
                print(f"❌ {test['endpoint']} - Connection error: {e}")
                results[test['endpoint']] = {"success": False, "error": str(e)}

    return results

def test_ai_endpoint_monitoring() -> Dict[str, Any]:
    """Test AI endpoint to generate metrics."""
    print("\n🔍 Testing AI endpoint for metrics generation...")
    try:
        # Test classification endpoint
        payload = {
            "text": "This is a safety incident report at Kochi Metro Rail station. Urgent attention required.",
            "language_hint": "en",
            "include_reasoning": True
        }

        start_time = time.time()
        response = requests.post(f"{BASE_URL}/api/v1/classify", json=payload)
        duration = time.time() - start_time

        if response.status_code == 200:
            data = response.json()
            print("✅ Classification endpoint works")
            print(f"   Response time: {duration:.2f}s")
            print(f"   Processing time: {data.get('processing_time_ms', 'N/A')}ms")
            print(f"   Category: {data['data']['category']}")
            print(f"   Confidence: {data['data']['confidence']:.2%}")

            # Check response headers for monitoring
            headers = response.headers
            process_time = headers.get('x-process-time-ms')
            if process_time:
                print(f"   Header process time: {process_time}ms")

            return {"success": True, "duration": duration, "category": data['data']['category']}
        else:
            print(f"❌ Classification failed with status {response.status_code}")
            print(f"   Response: {response.text}")
            return {"success": False, "status": response.status_code}

    except Exception as e:
        print(f"❌ Classification error: {e}")
        return {"success": False, "error": str(e)}

def test_slow_endpoint() -> Dict[str, Any]:
    """Test slow endpoint for latency monitoring."""
    print("\n🔍 Testing slow endpoint for latency monitoring...")
    try:
        # Test with 1 second delay
        start_time = time.time()
        response = requests.get(f"{BASE_URL}/api/v1/test/slow-endpoint?delay_seconds=1")
        actual_duration = time.time() - start_time

        if response.status_code == 200:
            data = response.json()
            print(f"✅ Slow endpoint works")
            print(f"   Requested delay: 1s")
            print(f"   Actual duration: {actual_duration:.2f}s")
            print(f"   Response: {data.get('message', 'N/A')}")
            return {"success": True, "duration": actual_duration}
        elif response.status_code == 404:
            print("⚠️ Slow endpoint not found (needs backend restart)")
            return {"success": False, "error": "endpoint_not_found"}
        else:
            print(f"❌ Slow endpoint failed with status {response.status_code}")
            return {"success": False, "status": response.status_code}
    except Exception as e:
        print(f"❌ Slow endpoint error: {e}")
        return {"success": False, "error": str(e)}

def main():
    """Run all monitoring tests."""
    print("🚀 DataTrack Monitoring System Validation")
    print("=" * 50)

    results = {}

    # Test basic health and metrics
    results['health'] = test_health_check()
    results['metrics'] = test_prometheus_metrics()

    # Test error tracking
    results['errors'] = test_error_endpoints()

    # Test AI monitoring
    results['ai_monitoring'] = test_ai_endpoint_monitoring()

    # Test latency monitoring
    results['latency'] = test_slow_endpoint()

    # Summary
    print("\n" + "=" * 50)
    print("📊 MONITORING TEST SUMMARY")
    print("=" * 50)

    success_count = 0
    total_count = 0

    for test_name, result in results.items():
        if isinstance(result, dict):
            if result.get('success', False):
                print(f"✅ {test_name.upper()}: PASS")
                success_count += 1
            else:
                print(f"❌ {test_name.upper()}: FAIL - {result.get('error', 'Unknown error')}")
            total_count += 1
        elif isinstance(result, dict) and test_name == 'errors':
            # Special handling for error tests
            error_success = sum(1 for r in result.values() if r.get('success', False))
            error_total = len(result)
            print(f"⚠️ ERROR ENDPOINTS: {error_success}/{error_total} - May need backend restart")
            if error_success > 0:
                success_count += 1
            total_count += 1

    print(f"\n🏁 Overall Result: {success_count}/{total_count} tests passed")

    if success_count < total_count:
        print("\n💡 RECOMMENDATIONS:")
        if any('endpoint_not_found' in str(r) for r in results.values()):
            print("   • Restart the backend to load updated monitoring endpoints")
        print("   • Check logs for any error details")
        print("   • Verify Sentry DSN configuration if error tracking is needed")
    else:
        print("\n🎉 All monitoring tests passed! System is ready for production.")

    return results

if __name__ == "__main__":
    main()
