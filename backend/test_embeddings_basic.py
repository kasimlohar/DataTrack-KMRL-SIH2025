#!/usr/bin/env python3
"""
Test the embeddings service without Pinecone dependency.
"""

import sys
import asyncio
from pathlib import Path

# Add src to path
sys.path.append(str(Path(__file__).parent / 'src'))

async def test_embeddings_basic():
    """Test basic embedding generation without Pinecone."""
    try:
        print("🧪 Testing basic embeddings service...")
        
        # Import embeddings service
        from src.models.embeddings import EmbeddingsService
        
        # Create service instance
        embeddings_service = EmbeddingsService()
        print("✅ EmbeddingsService initialized")
        
        # Test single embedding
        test_text = "This is a test document about machine learning and AI."
        print(f"📝 Generating embedding for: '{test_text[:50]}...'")
        
        embedding = await embeddings_service.generate_embedding(test_text)
        print(f"✅ Generated embedding with {len(embedding)} dimensions")
        print(f"   First few values: {embedding[:5]}")
        
        # Test batch embeddings
        test_texts = [
            "Document about financial reports",
            "Engineering specifications and requirements", 
            "HR policies and procedures"
        ]
        
        print(f"\n📦 Generating batch embeddings for {len(test_texts)} texts...")
        batch_embeddings = await embeddings_service.generate_embeddings_batch(test_texts)
        print(f"✅ Generated {len(batch_embeddings)} embeddings")
        
        for i, emb in enumerate(batch_embeddings):
            print(f"   Text {i+1}: {len(emb)} dimensions")
        
        # Test similarity calculation
        print(f"\n🔍 Testing similarity calculation...")
        similarity = await embeddings_service.compute_similarity(
            "financial reports and analysis",
            "Document about financial reports"
        )
        print(f"✅ Similarity score: {similarity:.3f}")
        
        # Show metrics
        metrics = embeddings_service.get_metrics()
        print(f"\n📊 Service metrics:")
        for key, value in metrics.items():
            print(f"   {key}: {value}")
        
        return True
        
    except Exception as e:
        print(f"❌ Error testing embeddings service: {e}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == '__main__':
    success = asyncio.run(test_embeddings_basic())
    print(f"\n{'✅ TEST PASSED' if success else '❌ TEST FAILED'}")
    sys.exit(0 if success else 1)