#!/usr/bin/env python3
"""
Test complete RAG flow with safe queries.
"""

import requests
import json

def test_rag_complete_flow():
    """Test complete RAG flow with authentication and safe queries."""
    
    base_url = "http://localhost:8001"
    demo_token = "demo:test-user-123:user"
    headers = {
        "Authorization": f"Bearer {demo_token}",
        "Content-Type": "application/json"
    }
    
    # Test with safe, simple queries
    test_queries = [
        "Hello, can you help me?",
        "What information can you provide?",
        "Please summarize available documents.",
        "Show me document details.",
        "List document categories."
    ]
    
    print("🚀 Testing RAG Complete Flow\n")
    
    for i, query in enumerate(test_queries, 1):
        print(f"🔍 Test {i}: '{query}'")
        
        query_data = {
            "query": query,
            "max_results": 2
        }
        
        try:
            response = requests.post(
                f"{base_url}/api/rag/query",
                headers=headers,
                json=query_data,
                timeout=15
            )
            
            print(f"   Status: {response.status_code}")
            
            if response.status_code == 200:
                result = response.json()
                print(f"   ✅ Success: {result.get('success', False)}")
                if result.get('answer'):
                    print(f"   📝 Answer: {result['answer'][:100]}...")
                if result.get('context_chunks'):
                    print(f"   📄 Chunks: {len(result['context_chunks'])}")
            else:
                print(f"   ❌ Failed: {response.text}")
                
        except Exception as e:
            print(f"   💥 Error: {e}")
        
        print()

if __name__ == "__main__":
    test_rag_complete_flow()