"""
Embeddings Service using Google Generative AI (LangChain)
Generates 768-dimensional embeddings for text chunks
"""

import os
import logging
import time
from typing import List
from langchain_google_genai import GoogleGenerativeAIEmbeddings

logger = logging.getLogger(__name__)


class EmbeddingsService:
    """Service for generating text embeddings using Google AI via LangChain"""
    
    def __init__(self):
        """Initialize Google Generative AI Embeddings"""
        try:
            # Try GOOGLE_API_KEY first (Enterprise_RAG pattern), fallback to GEMINI_API_KEY
            api_key = os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY")
            if not api_key:
                raise ValueError("GOOGLE_API_KEY or GEMINI_API_KEY must be set in environment")
            
            self.embeddings = GoogleGenerativeAIEmbeddings(
                model="models/embedding-001",
                google_api_key=api_key
            )
            
            key_source = "GOOGLE_API_KEY" if os.getenv("GOOGLE_API_KEY") else "GEMINI_API_KEY"
            logger.info(f"✅ Embeddings service initialized (LangChain GoogleGenerativeAIEmbeddings, using {key_source})")
            
        except Exception as e:
            logger.error(f"❌ Failed to initialize embeddings service: {e}")
            raise
    
    def generate_embedding(self, text: str) -> List[float]:
        """
        Generate embedding for a single text
        
        Args:
            text: Text to embed
            
        Returns:
            768-dimensional embedding vector
        """
        try:
            if not text or not text.strip():
                raise ValueError("Text cannot be empty")
            
            embed_start = time.time()
            embedding = self.embeddings.embed_query(text)
            embed_time = (time.time() - embed_start) * 1000
            
            logger.info(f"✅ Generated embedding in {embed_time:.2f}ms (dim: {len(embedding)})")
            return embedding
            
        except Exception as e:
            logger.error(f"❌ Failed to generate embedding: {e}")
            raise
    
    def generate_embeddings_batch(
        self, 
        texts: List[str],
        batch_size: int = 10
    ) -> List[List[float]]:
        """
        Generate embeddings for multiple texts using LangChain batch processing
        Process in optimized batches for performance
        
        Args:
            texts: List of texts to embed
            batch_size: Process this many texts at once (default: 10, balanced for speed and reliability)
            
        Returns:
            List of embedding vectors
        """
        try:
            if not texts:
                return []
            
            total_start = time.time()
            total_chars = sum(len(text) for text in texts)
            all_embeddings = []
            
            logger.info(f"🧠 Processing {len(texts)} chunks in batches of {batch_size} ({total_chars} chars total)...")
            
            # Process in smaller batches to avoid timeouts
            for i in range(0, len(texts), batch_size):
                batch = texts[i:i+batch_size]
                batch_num = (i // batch_size) + 1
                total_batches = (len(texts) + batch_size - 1) // batch_size
                
                try:
                    batch_start = time.time()
                    print(f"[EMBEDDINGS] 🔄 🔄 🔄 Batch {batch_num}/{total_batches}: Processing {len(batch)} chunks...")
                    print(f"[EMBEDDINGS] 📊 Batch texts lengths: {[len(t) for t in batch]}")
                    print(f"[EMBEDDINGS] 🌐 CALLING Google Embeddings API NOW...")
                    
                    # Call Google API for this batch
                    batch_embeddings = self.embeddings.embed_documents(batch)
                    
                    batch_time = (time.time() - batch_start) * 1000
                    print(f"[EMBEDDINGS] ✅ ✅ ✅ Batch {batch_num}/{total_batches} complete in {batch_time:.2f}ms")
                    print(f"[EMBEDDINGS] 📊 Generated {len(batch_embeddings)} embeddings")
                    
                    all_embeddings.extend(batch_embeddings)
                    
                except Exception as batch_error:
                    print(f"[EMBEDDINGS] ❌ ❌ ❌ Batch {batch_num} FAILED: {batch_error}")
                    logger.error(f"❌ Batch {batch_num} failed: {batch_error}")
                    raise
            
            total_time = (time.time() - total_start) * 1000
            logger.info(f"✅ Generated {len(all_embeddings)} embeddings in {total_time:.2f}ms total")
            
            return all_embeddings
            
        except Exception as e:
            logger.error(f"❌ Failed to generate batch embeddings: {e}")
            raise
    
    def generate_query_embedding(self, query: str) -> List[float]:
        """
        Generate embedding for a search query
        
        Args:
            query: Search query text
            
        Returns:
            768-dimensional query embedding
        """
        try:
            if not query or not query.strip():
                raise ValueError("Query cannot be empty")
            
            # Use embed_query for search queries (optimized for retrieval)
            embedding = self.embeddings.embed_query(query)
            logger.info(f"✅ Generated query embedding (dim: {len(embedding)})")
            
            return embedding
            
        except Exception as e:
            logger.error(f"❌ Failed to generate query embedding: {e}")
            raise


# Global instance
embeddings_service = EmbeddingsService()
