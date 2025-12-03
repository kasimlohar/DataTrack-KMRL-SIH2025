#!/usr/bin/env python3
"""
Quick RAG authentication test to verify the fix works.
"""

import requests
import json

def test_rag_authentication():
    """Test RAG authentication with demo tokens."""
    
    base_url = "http://localhost:8001"
    
    # Test health endpoint (no auth required)
    print("🔧 Testing RAG health endpoint...")
    try:
        response = requests.get(f"{base_url}/api/rag/health", timeout=5)
        health_data = response.json()
        print(f"✅ Health: {health_data.get('success', False)}")
    except Exception as e:
        print(f"❌ Health check failed: {e}")
        return False
    
    # Test query endpoint with demo token
    print("\n🔐 Testing RAG query with demo token...")
    demo_token = "demo:test-user-123:user"
    headers = {
        "Authorization": f"Bearer {demo_token}",
        "Content-Type": "application/json"
    }
    
    query_data = {
        "query": "What documents are available?",
        "max_results": 3
    }
    
    try:
        response = requests.post(
            f"{base_url}/api/rag/query",
            headers=headers,
            json=query_data,
            timeout=10
        )
        
        print(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            result = response.json()
            print("✅ Authentication successful!")
            print(f"Response: {json.dumps(result, indent=2)[:200]}...")
            return True
        else:
            print(f"❌ Authentication failed: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Query test failed: {e}")
        return False

def test_frontend_token_format():
    """Test the exact token format that frontend sends."""
    print("\n🎯 Testing frontend token format...")
    
    # Simulate what frontend AuthService.getToken() returns
    user_id = "550e8400-e29b-41d4-a716-446655440000"  # Sample UUID
    role = "user"
    frontend_token = f"demo:{user_id}:{role}"
    
    print(f"Frontend token format: {frontend_token}")
    
    # Parse it like backend would
    if frontend_token.startswith("demo:"):
        parts = frontend_token.split(":")
        if len(parts) >= 3:
            parsed_user_id = parts[1]
            parsed_role = parts[2]
            email = f"demo-user-{parsed_user_id[:8]}@demo.com"
            
            print(f"✅ Token parsing successful:")
            print(f"   User ID: {parsed_user_id}")
            print(f"   Role: {parsed_role}")
            print(f"   Generated email: {email}")
            return True
    
    print("❌ Token parsing failed")
    return False

if __name__ == "__main__":
    print("🚀 RAG Authentication Test\n")
    
    # Test token format parsing
    test_frontend_token_format()
    
    # Test actual API calls
    test_rag_authentication()
    
    print("\n🏁 Test completed!")