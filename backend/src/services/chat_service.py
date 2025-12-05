"""
Chat service for RAG-powered conversations.
"""
from typing import Optional, List, Dict, Any
from .rag_retrieval_service import RAGRetrievalService
from ..models.gemini_client import get_gemini_client
import logging

logger = logging.getLogger(__name__)


class ChatService:
    """Handle RAG-powered chat conversations."""

    def __init__(self):
        self.retrieval_service = RAGRetrievalService()
        self.gemini_client = get_gemini_client()

    async def chat(
        self,
        user_message: str,
        conversation_id: Optional[str] = None,
        user_id: str = None,
        document_filters: Optional[Dict[str, Any]] = None,
        top_k: int = 5
    ) -> Dict[str, Any]:
        """
        Process a chat message with RAG context.

        Returns:
            {
                "response": "AI response text",
                "sources": [list of retrieved documents],
                "conversation_id": "uuid"
            }
        """
        # Retrieve relevant context
        retrieved_chunks = await self.retrieval_service.retrieve_context(
            query=user_message,
            top_k=top_k,
            filters=document_filters,
            user_id=user_id
        )

        # Build context string
        context_parts = []
        for i, chunk in enumerate(retrieved_chunks):
            metadata = chunk.get("metadata", {})
            context_parts.append(
                f"[Document {i+1}: {metadata.get('filename', 'Unknown')}]\n"
                f"{chunk.get('snippet', '')}\n"
            )

        context = "\n---\n".join(context_parts)

        # Build prompt with context
        system_prompt = """You are a helpful assistant for KMRL (Kochi Metro Rail Limited).
Answer questions based ONLY on the provided document context.
If the answer is not in the context, say "I don't have that information in the available documents."
Always cite the document source when providing information."""

        user_prompt = f"""Context from relevant documents:
{context}

---

User Question: {user_message}

Answer:"""

        # Generate response using Gemini
        response = await self.gemini_client.generate(
            prompt=user_prompt,
            system_instruction=system_prompt,
            max_tokens=1000,
            temperature=0.3
        )

        # Save conversation to database (if conversation_id provided)
        # (Implement database save logic)

        return {
            "response": response,
            "sources": [
                {
                    "document_id": chunk.get("document_id"),
                    "filename": chunk.get("metadata", {}).get("filename"),
                    "score": chunk.get("score"),
                    "snippet": chunk.get("snippet")
                }
                for chunk in retrieved_chunks
            ],
            "conversation_id": conversation_id or "new"
        }
