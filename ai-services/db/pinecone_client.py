"""
Pinecone Vector Database Client for KMRL Document RAG
Handles vector storage and similarity search
"""

import os
import logging
from typing import List, Dict, Any, Optional
from pinecone import Pinecone, ServerlessSpec

logger = logging.getLogger(__name__)


class PineconeClient:
    """Pinecone client singleton for vector operations"""
    
    _instance = None
    _client = None
    _index = None
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance
    
    def __init__(self):
        """Initialize Pinecone client"""
        if self._client is None:
            try:
                api_key = os.getenv("PINECONE_API_KEY")
                index_name = os.getenv("PINECONE_INDEX_NAME", "sih-rag")
                
                if not api_key:
                    raise ValueError("PINECONE_API_KEY must be set in environment")
                
                # Initialize Pinecone
                self._client = Pinecone(api_key=api_key)
                
                # Connect to index
                self._index = self._client.Index(index_name)
                
                logger.info(f"✅ Pinecone client initialized successfully (index: {index_name})")
                
            except Exception as e:
                logger.error(f"❌ Failed to initialize Pinecone client: {e}")
                raise
    
    @property
    def index(self):
        """Get Pinecone index instance"""
        if self._index is None:
            raise RuntimeError("Pinecone index not initialized")
        return self._index
    
    def upsert_vectors(
        self, 
        vectors: List[Dict[str, Any]], 
        namespace: str = "",
        batch_size: int = 100
    ) -> Dict[str, Any]:
        """
        Upsert vectors to Pinecone in batches
        
        Args:
            vectors: List of vector dicts with id, values, and metadata
            namespace: Optional namespace for organization
            batch_size: Upsert this many vectors at once (Pinecone limit: 1000)
            
        Returns:
            Upsert response from last batch
        """
        try:
            if not vectors:
                logger.warning("No vectors to upsert")
                return {}
            
            # Upsert in batches
            total_upserted = 0
            last_response = None
            
            for i in range(0, len(vectors), batch_size):
                batch = vectors[i:i+batch_size]
                response = self.index.upsert(
                    vectors=batch,
                    namespace=namespace
                )
                total_upserted += len(batch)
                last_response = response
                
                if len(vectors) > batch_size:
                    logger.info(f"✅ Upserted batch {i//batch_size + 1}: {len(batch)} vectors ({total_upserted}/{len(vectors)})")
            
            logger.info(f"✅ Upserted {total_upserted} vectors to Pinecone")
            return last_response
        except Exception as e:
            logger.error(f"❌ Failed to upsert vectors: {e}")
            raise
    
    def query_vectors(
        self,
        query_vector: List[float],
        top_k: int = 5,
        namespace: str = "",
        filter: Optional[Dict] = None,
        include_metadata: bool = True
    ) -> Dict[str, Any]:
        """
        Query similar vectors from Pinecone
        
        Args:
            query_vector: Query embedding vector
            top_k: Number of results to return
            namespace: Optional namespace
            filter: Optional metadata filter
            include_metadata: Whether to include metadata in results
            
        Returns:
            Query results with matches
        """
        try:
            response = self.index.query(
                vector=query_vector,
                top_k=top_k,
                namespace=namespace,
                filter=filter,
                include_metadata=include_metadata,
                include_values=False
            )
            logger.info(f"✅ Queried Pinecone, found {len(response.matches)} matches")
            return response
        except Exception as e:
            logger.error(f"❌ Failed to query vectors: {e}")
            raise
    
    def delete_vectors(
        self,
        ids: List[str],
        namespace: str = ""
    ) -> Dict[str, Any]:
        """
        Delete vectors by ID
        
        Args:
            ids: List of vector IDs to delete
            namespace: Optional namespace
            
        Returns:
            Delete response
        """
        try:
            response = self.index.delete(
                ids=ids,
                namespace=namespace
            )
            logger.info(f"✅ Deleted {len(ids)} vectors from Pinecone")
            return response
        except Exception as e:
            logger.error(f"❌ Failed to delete vectors: {e}")
            raise
    
    def delete_by_document(
        self,
        document_id: str,
        namespace: str = ""
    ) -> Dict[str, Any]:
        """
        Delete all vectors for a document
        
        Args:
            document_id: Document UUID
            namespace: Optional namespace
            
        Returns:
            Delete response
        """
        try:
            response = self.index.delete(
                filter={"document_id": document_id},
                namespace=namespace
            )
            logger.info(f"✅ Deleted vectors for document {document_id}")
            return response
        except Exception as e:
            logger.error(f"❌ Failed to delete document vectors: {e}")
            raise
    
    def get_index_stats(self, namespace: str = "") -> Dict[str, Any]:
        """
        Get index statistics
        
        Args:
            namespace: Optional namespace
            
        Returns:
            Index stats
        """
        try:
            stats = self.index.describe_index_stats()
            logger.info(f"✅ Retrieved Pinecone index stats")
            return stats
        except Exception as e:
            logger.error(f"❌ Failed to get index stats: {e}")
            raise


# Global instance
pinecone_client = PineconeClient()
