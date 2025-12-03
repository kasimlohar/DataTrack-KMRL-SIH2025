#!/usr/bin/env python3
"""
End-to-end RAG system test.
Tests the complete RAG pipeline from document processing to querying.
"""

import asyncio
import sys
from pathlib import Path

# Add src to path
sys.path.append(str(Path(__file__).parent / 'src'))

from src.services.rag_service import get_rag_service
from src.clients.supabase_client import get_supabase_admin

async def test_rag_end_to_end():
    """Test the complete RAG system."""
    try:
        print("🧪 Starting comprehensive RAG system test...")
        
        # 1. Test service initialization
        print("\n1️⃣ Testing service initialization...")
        rag_service = get_rag_service()
        print("✅ RAG service initialized")
        
        # 2. Test service health
        print("\n2️⃣ Testing service health...")
        health = await rag_service.get_service_status()
        print(f"📊 Service Status:")
        for component, status in health.items():
            if component != 'timestamp':
                status_emoji = "✅" if "healthy" in str(status).lower() else "❌"
                print(f"   {status_emoji} {component}: {status}")
        
        # 3. Check existing documents
        print("\n3️⃣ Checking existing documents...")
        supabase = get_supabase_admin()
        docs_result = supabase.table('documents').select('id,title,filename,status,extracted_text').limit(5).execute()
        
        if not docs_result.data:
            print("❌ No documents found in database")
            return False
        
        print(f"📄 Found {len(docs_result.data)} documents:")
        processed_docs = []
        for doc in docs_result.data:
            status_emoji = "✅" if doc['status'] == 'COMPLETED' else "⚠️"
            has_text = bool(doc.get('extracted_text') and len(doc['extracted_text']) > 50)
            text_emoji = "📝" if has_text else "📄"
            print(f"   {status_emoji} {text_emoji} {doc['id']}: {doc.get('title') or doc.get('filename', 'Unknown')} ({doc['status']})")
            
            if doc['status'] == 'COMPLETED' and has_text:
                processed_docs.append(doc)
        
        if not processed_docs:
            print("❌ No processed documents with text found")
            return False
        
        # 4. Check existing embeddings
        print("\n4️⃣ Checking existing embeddings...")
        embeddings_result = supabase.table('document_embeddings').select('document_id', count='exact').execute()
        embeddings_count = embeddings_result.count or 0
        
        print(f"🔍 Found {embeddings_count} existing embeddings")
        
        # 5. Process a document if no embeddings exist
        if embeddings_count == 0:
            print("\n5️⃣ Processing document for RAG (no embeddings found)...")
            test_doc = processed_docs[0]
            result = await rag_service.process_document_for_rag(
                document_id=test_doc['id'],
                text=test_doc['extracted_text'],
                metadata={
                    'title': test_doc.get('title'),
                    'filename': test_doc.get('filename')
                }
            )
            
            if result['success']:
                print(f"✅ Document processed: {result['chunks_created']} chunks created")
            else:
                print(f"❌ Document processing failed: {result.get('error')}")
                return False
        else:
            print("✅ Embeddings already exist, skipping processing")
        
        # 6. Test RAG queries
        print("\n6️⃣ Testing RAG queries...")
        
        test_queries = [
            "What documents are available?",
            "Tell me about the content",
            "What are the main topics?",
            "Summarize the documents"
        ]
        
        successful_queries = 0
        for i, query in enumerate(test_queries, 1):
            print(f"\n   Query {i}: \"{query}\"")
            
            result = await rag_service.query_documents(query)
            
            if result['success']:
                chunks_found = len(result.get('context_chunks', []))
                answer_length = len(result.get('answer', ''))
                
                if chunks_found > 0 and answer_length > 20:
                    print(f"   ✅ Success: {chunks_found} chunks found, {answer_length} char answer")
                    successful_queries += 1
                    
                    # Show first chunk as example
                    if result['context_chunks']:
                        chunk = result['context_chunks'][0]
                        similarity = chunk.get('similarity', 0)
                        preview = chunk['chunk_text'][:100] + "..." if len(chunk['chunk_text']) > 100 else chunk['chunk_text']
                        print(f"   📄 Best match (similarity: {similarity:.3f}): {preview}")
                else:
                    print(f"   ⚠️ Low quality: {chunks_found} chunks, {answer_length} char answer")
            else:
                print(f"   ❌ Failed: {result.get('error', 'Unknown error')}")
        
        # 7. Test results summary
        print(f"\n7️⃣ Test Results Summary:")
        print(f"   📊 Services healthy: {all('healthy' in str(s).lower() for s in health.values() if s != health['timestamp'])}")
        print(f"   📄 Documents available: {len(processed_docs)}")
        print(f"   🔍 Embeddings created: {embeddings_count > 0}")
        print(f"   🤖 Successful queries: {successful_queries}/{len(test_queries)}")
        
        # Overall success criteria
        overall_success = (
            all('healthy' in str(s).lower() for s in health.values() if s != health['timestamp']) and
            len(processed_docs) > 0 and
            embeddings_count > 0 and
            successful_queries >= len(test_queries) // 2  # At least half should succeed
        )
        
        if overall_success:
            print("\n🎉 RAG system test PASSED! System is fully functional.")
            return True
        else:
            print("\n❌ RAG system test FAILED. Some components need attention.")
            return False
        
    except Exception as e:
        print(f"\n❌ Test failed with error: {e}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == '__main__':
    print("🚀 DataTrack RAG System - Comprehensive Test")
    print("=" * 50)
    
    success = asyncio.run(test_rag_end_to_end())
    
    print("\n" + "=" * 50)
    if success:
        print("✅ All tests passed! RAG system is ready for use.")
        print("\n🌐 Access the system:")
        print("   Frontend: http://localhost:8080")
        print("   Backend:  http://localhost:8001")
        print("   RAG Chat: http://localhost:8080/rag-chat")
    else:
        print("❌ Some tests failed. Please check the issues above.")
    
    sys.exit(0 if success else 1)