"""
RAG indexing service - orchestrates chunking, embedding, and storage.
"""
from typing import Optional
from .chunking_service import ChunkingService
from ..models.embeddings import get_embeddings_service
from ..services.document_service import get_document_service
import logging

logger = logging.getLogger(__name__)


class RAGIndexingService:
    """Index documents for RAG retrieval."""

    def __init__(self):
        self.chunking_service = ChunkingService()
        self.embeddings_service = get_embeddings_service()
        self.doc_service = get_document_service()

    async def index_document(self, document_id: str, force_reindex: bool = False):
        """
        Index a document for RAG:
        1. Fetch document text
        2. Chunk text
        3. Generate embeddings for chunks
        4. Store chunks and embeddings
        """
        # Get document
        doc = await self.doc_service.get_document(document_id)
        if not doc or not doc.extracted_text:
            raise ValueError(f"Document {document_id} not found or has no text")

        # Check if already indexed
        if doc.is_rag_indexed and not force_reindex:
            logger.info(f"Document {document_id} already indexed, skipping")
            return

        # Chunk document
        chunks = await self.chunking_service.chunk_document(
            text=doc.extracted_text,
            document_id=document_id,
            metadata={
                "category": doc.category.value if doc.category else None,
                "filename": doc.filename,
                "created_at": doc.created_at.isoformat()
            }
        )

        # Generate embeddings for chunks
        chunk_texts = [c["chunk_text"] for c in chunks]
        embeddings = await self.embeddings_service.generate_embeddings_batch(
            texts=chunk_texts,
            task_type="retrieval_document"
        )

        # Upsert chunks to Pinecone and database
        for chunk, embedding in zip(chunks, embeddings):
            vector_id = f"{document_id}:chunk:{chunk['chunk_index']}"

            # Store in Pinecone
            await self.embeddings_service.upsert_document(
                document_id=vector_id,
                text=chunk["chunk_text"],
                metadata=chunk["metadata"]
            )

            # Store chunk metadata in database
            # (Add save_document_chunk method to document_service)

        # Mark document as indexed
        # (Add update method to set is_rag_indexed=True)

        logger.info(f"Indexed document {document_id} with {len(chunks)} chunks")
