#!/usr/bin/env python3
"""
Test script for the complete RAG system.
Tests backend RAG functionality and ensures everything is working.
"""

import asyncio
import sys
from pathlib import Path

# Add src to path
sys.path.append(str(Path(__file__).parent / 'src'))

from src.services.rag_service import get_rag_service
from src.clients.supabase_client import get_supabase_admin

async def test_rag_system():
    """Test the complete RAG system."""
    print("🚀 Testing RAG System")
    print("=" * 50)
    
    try:
        # Test 1: Service Health
        print("\n1️⃣ Testing RAG Service Health...")
        rag_service = get_rag_service()
        status = await rag_service.get_service_status()
        
        print(f"   RAG Service: {status.get('rag_service', 'unknown')}")
        print(f"   Database: {status.get('database', 'unknown')}")
        print(f"   Embeddings: {status.get('embeddings_service', 'unknown')}")
        print(f"   Gemini Client: {status.get('gemini_client', 'unknown')}")
        
        # Test 2: Check Documents
        print("\n2️⃣ Checking Available Documents...")
        supabase = get_supabase_admin()
        docs_result = supabase.table('documents').select('id,title,filename,status,extracted_text').limit(5).execute()
        
        processed_docs = [
            doc for doc in docs_result.data 
            if doc.get('status') in ['PROCESSED', 'COMPLETED'] and doc.get('extracted_text')
        ]
        
        print(f"   Found {len(processed_docs)} processed documents with text")
        
        if not processed_docs:
            print("   ⚠️ No processed documents found. Please upload and process some documents first.")
            return False
        
        # Test 3: Process a Document for RAG (if not already processed)
        print("\n3️⃣ Testing Document Processing for RAG...")
        test_doc = processed_docs[0]
        doc_id = test_doc['id']
        
        # Check if already has RAG chunks
        existing_chunks = await rag_service.get_document_chunks(doc_id)
        
        if not existing_chunks:
            print(f"   Processing document {doc_id} for RAG...")
            result = await rag_service.process_document_for_rag(
                document_id=doc_id,
                text=test_doc['extracted_text'],
                metadata={
                    'title': test_doc.get('title'),
                    'filename': test_doc.get('filename')
                }
            )
            print(f"   Result: {result}")
        else:
            print(f"   Document already has {len(existing_chunks)} RAG chunks")
        
        # Test 4: RAG Query
        print("\n4️⃣ Testing RAG Query...")
        test_queries = [
            "What is this document about?",
            "Summarize the main content",
            "What are the key points?"
        ]
        
        for query in test_queries:
            print(f"\n   Query: '{query}'")
            result = await rag_service.query_documents(query)
            
            print(f"   Success: {result.get('success', False)}")
            if result.get('success'):
                answer = result.get('answer', '')
                if len(answer) > 100:
                    answer = answer[:100] + "..."
                print(f"   Answer: {answer}")
                print(f"   Context chunks: {len(result.get('context_chunks', []))}")
                
                if result.get('context_chunks'):
                    avg_similarity = sum(c['similarity'] for c in result['context_chunks']) / len(result['context_chunks'])
                    print(f"   Avg similarity: {avg_similarity:.3f}")
            else:
                print(f"   Error: {result.get('error', 'Unknown error')}")
        
        # Test 5: Statistics
        print("\n5️⃣ RAG Statistics...")
        embeddings_result = supabase.table('document_embeddings').select('id', count='exact').execute()
        total_chunks = embeddings_result.count or 0
        
        docs_with_chunks = supabase.table('document_embeddings').select('document_id').execute()
        unique_docs = len(set(row['document_id'] for row in (docs_with_chunks.data or [])))
        
        print(f"   Total chunks: {total_chunks}")
        print(f"   Documents with chunks: {unique_docs}")
        
        print("\n✅ RAG System Test Completed Successfully!")
        return True
        
    except Exception as e:
        print(f"\n❌ RAG System Test Failed: {e}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == '__main__':
    success = asyncio.run(test_rag_system())
    sys.exit(0 if success else 1)