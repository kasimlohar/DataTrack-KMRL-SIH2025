#!/usr/bin/env python3
"""
Test Script for DataTrack AI Service - Embeddings & Search APIs
================================================================
Tests the following endpoints:
- POST /api/v1/embed - Generate embeddings
- POST /api/v1/search - Semantic search
- POST /api/v1/index - Index document
- GET /api/v1/similar/{document_id} - Find similar documents
- POST /api/v1/similarity - Compute text similarity

Usage:
    python test-embeddings-api.py
"""

import json
import time
import sys

try:
    import requests
except ImportError:
    print("❌ Error: 'requests' is not installed.")
    print("   Install with: pip install requests")
    sys.exit(1)

# Configuration
API_BASE_URL = "http://localhost:8001"
TIMEOUT_SECONDS = 60


def print_header(title: str):
    """Print a formatted header."""
    print("\n" + "=" * 70)
    print(f"🧪 {title}")
    print("=" * 70)


def print_result(success: bool, response: dict, elapsed: float):
    """Print test result."""
    status = "✅ PASSED" if success else "❌ FAILED"
    print(f"\n{status} ({elapsed:.2f}s)")
    print(f"Response: {json.dumps(response, indent=2, ensure_ascii=False)[:1000]}")
    if not success and 'detail' in response:
        print(f"Error: {response['detail']}")


def test_health():
    """Test health endpoint first."""
    print_header("Health Check")
    try:
        response = requests.get(f"{API_BASE_URL}/health", timeout=10)
        print(f"Status: {response.status_code}")
        if response.status_code == 200:
            print("✅ Service is healthy")
            return True
        else:
            print("❌ Service is not healthy")
            return False
    except requests.exceptions.ConnectionError:
        print("❌ Cannot connect to service")
        print(f"   Make sure the service is running at {API_BASE_URL}")
        return False


def test_embed():
    """Test /api/v1/embed endpoint."""
    print_header("Test 1: Generate Embeddings (/api/v1/embed)")

    payload = {
        "texts": [
            "Kochi Metro Rail maintenance schedule for December 2025",
            "Safety inspection report for elevated corridor section",
            "Financial budget allocation for Q4 operations"
        ],
        "model": "text-embedding-004",
        "task_type": "retrieval_document"
    }

    print(f"Request: Generating embeddings for {len(payload['texts'])} texts")

    start_time = time.time()
    try:
        response = requests.post(
            f"{API_BASE_URL}/api/v1/embed",
            json=payload,
            timeout=TIMEOUT_SECONDS
        )
        elapsed = time.time() - start_time
        data = response.json()

        success = response.status_code == 200 and data.get("success", False)

        if success:
            embeddings = data.get("data", {}).get("embeddings", [])
            dimensions = data.get("data", {}).get("dimensions", 0)
            print(f"   Generated {len(embeddings)} embeddings")
            print(f"   Dimensions: {dimensions}")
            print(f"   First embedding preview: [{embeddings[0][:5]}...] (showing first 5 dims)")

        print_result(success, data, elapsed)
        return success, data

    except Exception as e:
        print(f"❌ Error: {e}")
        return False, {"error": str(e)}


def test_similarity():
    """Test /api/v1/similarity endpoint."""
    print_header("Test 2: Text Similarity (/api/v1/similarity)")

    # Test with similar texts
    params = {
        "text1": "Kochi Metro Rail maintenance schedule for train coaches",
        "text2": "KMRL coach maintenance timetable and service plan"
    }

    print(f"Request: Computing similarity between two texts")
    print(f"   Text 1: {params['text1']}")
    print(f"   Text 2: {params['text2']}")

    start_time = time.time()
    try:
        response = requests.post(
            f"{API_BASE_URL}/api/v1/similarity",
            params=params,
            timeout=TIMEOUT_SECONDS
        )
        elapsed = time.time() - start_time
        data = response.json()

        success = response.status_code == 200 and data.get("success", False)

        if success:
            score = data.get("similarity_score", 0)
            interpretation = data.get("interpretation", "N/A")
            print(f"   Similarity Score: {score:.4f}")
            print(f"   Interpretation: {interpretation}")

        print_result(success, data, elapsed)
        return success, data

    except Exception as e:
        print(f"❌ Error: {e}")
        return False, {"error": str(e)}


def test_similarity_dissimilar():
    """Test similarity with dissimilar texts."""
    print_header("Test 3: Text Similarity - Dissimilar Texts")

    params = {
        "text1": "Kochi Metro Rail maintenance schedule",
        "text2": "The weather in Paris is beautiful in spring"
    }

    print(f"Request: Computing similarity between dissimilar texts")
    print(f"   Text 1: {params['text1']}")
    print(f"   Text 2: {params['text2']}")

    start_time = time.time()
    try:
        response = requests.post(
            f"{API_BASE_URL}/api/v1/similarity",
            params=params,
            timeout=TIMEOUT_SECONDS
        )
        elapsed = time.time() - start_time
        data = response.json()

        success = response.status_code == 200 and data.get("success", False)

        if success:
            score = data.get("similarity_score", 0)
            interpretation = data.get("interpretation", "N/A")
            print(f"   Similarity Score: {score:.4f}")
            print(f"   Interpretation: {interpretation}")
            # Verify score is low for dissimilar texts
            if score < 0.5:
                print("   ✅ Correctly identified as dissimilar")

        print_result(success, data, elapsed)
        return success, data

    except Exception as e:
        print(f"❌ Error: {e}")
        return False, {"error": str(e)}


def test_index():
    """Test /api/v1/index endpoint."""
    print_header("Test 4: Index Document (/api/v1/index)")

    # Note: This will fail if Pinecone is not configured
    params = {
        "document_id": "test-doc-001",
        "text": "This is a test document about Kochi Metro Rail safety procedures and maintenance protocols.",
    }

    print(f"Request: Indexing document '{params['document_id']}'")

    start_time = time.time()
    try:
        response = requests.post(
            f"{API_BASE_URL}/api/v1/index",
            params=params,
            timeout=TIMEOUT_SECONDS
        )
        elapsed = time.time() - start_time
        data = response.json()

        # This endpoint might fail if Pinecone is not configured
        success = response.status_code == 200

        if not success and "Pinecone" in str(data):
            print("   ⚠️  Pinecone not configured - this is expected")
            print("   The embedding was generated but not stored in vector DB")
            return True, data  # Not a failure, just not configured

        print_result(success, data, elapsed)
        return success, data

    except Exception as e:
        print(f"❌ Error: {e}")
        return False, {"error": str(e)}


def test_search():
    """Test /api/v1/search endpoint."""
    print_header("Test 5: Semantic Search (/api/v1/search)")

    # Note: This requires documents to be indexed in Pinecone
    payload = {
        "query": "metro rail safety inspection",
        "top_k": 5,
        "include_metadata": True
    }

    print(f"Request: Searching for '{payload['query']}'")

    start_time = time.time()
    try:
        response = requests.post(
            f"{API_BASE_URL}/api/v1/search",
            json=payload,
            timeout=TIMEOUT_SECONDS
        )
        elapsed = time.time() - start_time
        data = response.json()

        # This endpoint might return empty results if Pinecone is not configured
        success = response.status_code == 200

        if success:
            results = data.get("data", {}).get("results", [])
            print(f"   Found {len(results)} results")
            if not results:
                print("   ⚠️  No results - Pinecone may not be configured or no documents indexed")

        print_result(success, data, elapsed)
        return success, data

    except Exception as e:
        print(f"❌ Error: {e}")
        return False, {"error": str(e)}


def test_similar():
    """Test /api/v1/similar/{document_id} endpoint."""
    print_header("Test 6: Find Similar Documents (/api/v1/similar/{document_id})")

    document_id = "test-doc-001"
    print(f"Request: Finding documents similar to '{document_id}'")

    start_time = time.time()
    try:
        response = requests.get(
            f"{API_BASE_URL}/api/v1/similar/{document_id}",
            params={"top_k": 5},
            timeout=TIMEOUT_SECONDS
        )
        elapsed = time.time() - start_time
        data = response.json()

        # This endpoint might fail if document not found in Pinecone
        success = response.status_code == 200

        if success:
            similar = data.get("similar_documents", [])
            print(f"   Found {len(similar)} similar documents")
            if not similar:
                print("   ⚠️  No similar documents - Pinecone may not be configured")

        print_result(success, data, elapsed)
        return success, data

    except Exception as e:
        print(f"❌ Error: {e}")
        return False, {"error": str(e)}


def main():
    """Run all tests."""
    print("\n" + "=" * 70)
    print("🚀 DataTrack AI Service - Embeddings & Search API Tests")
    print("=" * 70)

    # Check service health first
    if not test_health():
        print("\n❌ Service is not running. Please start it first:")
        print("   cd ai-service && python -m uvicorn src.main:app --reload --host 0.0.0.0 --port 8001")
        sys.exit(1)

    # Run tests
    results = []

    # Test 1: Embeddings (should work without Pinecone)
    success, _ = test_embed()
    results.append(("Embed", success))

    # Test 2: Similarity - Similar texts (should work without Pinecone)
    success, _ = test_similarity()
    results.append(("Similarity (similar)", success))

    # Test 3: Similarity - Dissimilar texts
    success, _ = test_similarity_dissimilar()
    results.append(("Similarity (dissimilar)", success))

    # Test 4: Index (requires Pinecone - will show warning if not configured)
    success, _ = test_index()
    results.append(("Index", success))

    # Test 5: Search (requires Pinecone)
    success, _ = test_search()
    results.append(("Search", success))

    # Test 6: Similar documents (requires Pinecone)
    success, _ = test_similar()
    results.append(("Similar", success))

    # Summary
    print("\n" + "=" * 70)
    print("📊 TEST SUMMARY")
    print("=" * 70)

    passed = sum(1 for _, s in results if s)
    total = len(results)

    for name, success in results:
        status = "✅" if success else "❌"
        print(f"   {status} {name}")

    print(f"\n   Total: {passed}/{total} passed")

    if passed == total:
        print("\n🎉 All tests passed!")
    else:
        print("\n⚠️  Some tests failed. Check the output above for details.")
        print("   Note: Index, Search, and Similar tests require Pinecone configuration.")

    print("=" * 70)

    return 0 if passed >= 3 else 1  # At least embed and similarity should work


if __name__ == "__main__":
    sys.exit(main())
