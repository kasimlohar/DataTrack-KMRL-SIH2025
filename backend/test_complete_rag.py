#!/usr/bin/env python3
"""Final comprehensive RAG system test."""

import sys
import asyncio
from pathlib import Path

# Add src to path
sys.path.append(str(Path(__file__).parent / 'src'))

from src.services.rag_service import get_rag_service

async def test_complete_rag_system():
    """Test the complete RAG system end-to-end."""
    try:
        print("🚀 Testing complete RAG system...")
        
        # Get RAG service
        rag_service = get_rag_service()
        
        # Test 1: Health check
        print("\n1️⃣ Testing RAG service health...")
        health = await rag_service.get_service_status()
        print(f"   Health status: {health}")
        
        # Test 2: Document processing (already have chunks in DB)
        print("\n2️⃣ Testing document query...")
        
        # Test queries
        test_queries = [
            "What are the safety procedures?",
            "Tell me about engineering standards",
            "What is in the test document?",
        ]
        
        for query in test_queries:
            print(f"\n   Query: '{query}'")
            result = await rag_service.query_documents(query)
            
            print(f"   Success: {result['success']}")
            if result['success']:
                print(f"   Answer: {result['answer'][:100]}...")
                print(f"   Context chunks: {len(result['context_chunks'])}")
                if result['context_chunks']:
                    best_similarity = max(chunk['similarity'] for chunk in result['context_chunks'])
                    print(f"   Best similarity: {best_similarity:.3f}")
            else:
                print(f"   Error: {result.get('error')}")
        
        print("\n✅ Complete RAG system test finished!")
        return True
        
    except Exception as e:
        print(f"\n❌ RAG system test failed: {e}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == '__main__':
    success = asyncio.run(test_complete_rag_system())
    sys.exit(0 if success else 1)