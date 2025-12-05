"""
RAG retrieval service with hybrid search and re-ranking.
"""
from typing import List, Dict, Any, Optional
from ..models.embeddings import get_embeddings_service
import logging

logger = logging.getLogger(__name__)


class RAGRetrievalService:
    """Retrieve relevant document chunks for RAG context."""

    def __init__(self):
        self.embeddings_service = get_embeddings_service()

    async def retrieve_context(
        self,
        query: str,
        top_k: int = 5,
        filters: Optional[Dict[str, Any]] = None,
        user_id: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """
        Retrieve relevant document chunks for a query.

        Returns:
            List of chunk dicts with text, score, and metadata
        """
        # Add user_id filter to ensure RLS compliance
        search_filters = filters or {}
        if user_id:
            search_filters["created_by"] = user_id

        # Semantic search via Pinecone
        results = await self.embeddings_service.search(
            query=query,
            top_k=top_k,
            filters=search_filters,
            include_metadata=True
        )

        # Re-rank results (optional - using Gemini or cross-encoder)
        # For now, return Pinecone results directly
        return results
