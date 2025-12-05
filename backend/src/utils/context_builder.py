"""
Utility for building LLM context from retrieved documents.
"""
from typing import List, Dict, Any


def build_rag_context(
    retrieved_chunks: List[Dict[str, Any]],
    max_tokens: int = 3000
) -> str:
    """
    Build context string from retrieved chunks with token limit.

    Args:
        retrieved_chunks: List of chunk dicts from vector search
        max_tokens: Maximum tokens for context (approximate)

    Returns:
        Formatted context string
    """
    context_parts = []
    current_tokens = 0

    for i, chunk in enumerate(retrieved_chunks):
        metadata = chunk.get("metadata", {})
        snippet = chunk.get("snippet", "")

        # Rough token estimate (1 token ≈ 4 characters)
        chunk_tokens = len(snippet) // 4

        if current_tokens + chunk_tokens > max_tokens:
            break

        context_parts.append(
            f"[Document {i+1}: {metadata.get('filename', 'Unknown')} - "
            f"Category: {metadata.get('category', 'N/A')}]\n"
            f"{snippet}\n"
        )

        current_tokens += chunk_tokens

    return "\n---\n".join(context_parts)
