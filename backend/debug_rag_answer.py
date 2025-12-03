#!/usr/bin/env python3
"""
Debug specific RAG answer generation issue.
"""

import asyncio
import sys
import os
import json

# Add the src directory to path
sys.path.append(os.path.join(os.path.dirname(__file__), 'src'))

from src.services.rag_service import get_rag_service

async def debug_rag_answer_generation():
    """Debug the specific answer generation that's failing."""
    
    print("🔍 Debugging RAG Answer Generation\n")
    
    try:
        # Get RAG service
        rag_service = get_rag_service()
        print("✅ RAG service initialized")
        
        # Test the _generate_answer method directly
        query = "Hello, can you help me?"
        context_text = """Document test-doc-123 (similarity: 0.581):
This is a test engineering document with sample content.

Document 71d67c75-cfb6-4172-8caf-fff22c36a8b4 (similarity: 0.593):
Database configuration and setup information."""
        
        print(f"🔍 Testing answer generation for: '{query}'")
        print(f"📄 Context provided: {len(context_text)} characters")
        
        # Call the private method to debug
        answer = await rag_service._generate_answer(query, context_text)
        
        print(f"\n📝 Generated Answer:")
        print(f"   Type: {type(answer)}")
        print(f"   Length: {len(answer)}")
        print(f"   Content: '{answer}'")
        
        # Test Gemini client directly with the same prompt
        print(f"\n🤖 Testing Gemini client directly...")
        
        prompt = f"""Based on the following document excerpts, please answer the user's question. If the information provided doesn't contain enough details to answer the question, please say so clearly.

Document Context:
{context_text}

User Question: {query}

Please provide a clear, accurate answer based on the information in the documents. If you need to make any assumptions or if information is incomplete, please mention that."""

        gemini_response = await rag_service.gemini_client.generate_text(
            prompt=prompt,
            temperature=0.3,
            max_tokens=1000
        )
        
        print(f"\n🔧 Raw Gemini Response:")
        print(f"   Type: {type(gemini_response)}")
        if isinstance(gemini_response, dict):
            print(f"   Keys: {list(gemini_response.keys())}")
            for key, value in gemini_response.items():
                if key == 'raw_text':
                    print(f"   {key}: '{value[:200]}...'")
                else:
                    print(f"   {key}: {value}")
        else:
            print(f"   Content: '{str(gemini_response)[:200]}...'")
        
    except Exception as e:
        print(f"❌ Error in debug: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    asyncio.run(debug_rag_answer_generation())