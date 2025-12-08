"""
RAG indexing service - orchestrates chunking, embedding, and storage.
"""
from typing import Optional
import logging

from .chunking_service import ChunkingService
from ..models.embeddings import get_embeddings_service
from ..services.document_service import get_document_service

logger = logging.getLogger(__name__)


class RAGIndexingService:
    """Index documents for RAG retrieval."""

    def __init__(self):
        self.chunking_service = ChunkingService()
        self.embeddings_service = get_embeddings_service()
        self.doc_service = get_document_service()

    async def index_document(self, document_id: str, user_id: str = None, force_reindex: bool = False):
        """
        Index a document for RAG:
        1. Fetch document text
        2. Chunk text
        3. Generate embeddings for chunks
        4. Store chunks and embeddings

        Args:
            document_id: UUID of document to index
            user_id: User ID for RLS compliance when fetching document
            force_reindex: If True, re-index even if already indexed

        Raises:
            ValueError: If document not found or has no text
        """
        try:
            # Get document with user context for RLS
            doc = await self.doc_service.get_document(document_id, user_id=user_id)
            if not doc:
                raise ValueError(f"Document {document_id} not found (user_id: {user_id})")

            if not doc.extracted_text:
                raise ValueError(f"Document {document_id} has no extracted text")

            # Check if already indexed
            is_indexed = getattr(doc, 'is_rag_indexed', False)
            if is_indexed and not force_reindex:
                logger.info(f"Document {document_id} already indexed, skipping")
                return

            logger.info(f"Starting RAG indexing for document {document_id}")

            # If force_reindex, clean up existing chunks first
            if force_reindex and is_indexed:
                logger.info(f"Force reindex: cleaning up existing chunks for {document_id}")
                try:
                    await self.doc_service.delete_document_chunks(document_id)
                    await self.embeddings_service.delete_document_vectors(document_id)
                except Exception as e:
                    logger.warning(f"Error cleaning up existing chunks: {e}")
                    # Continue anyway

            # Chunk document
            chunks = await self.chunking_service.chunk_document(
                text=doc.extracted_text,
                document_id=document_id,
                metadata={
                    "category": doc.category.value if doc.category else None,
                    "filename": doc.filename,
                    "created_at": doc.created_at.isoformat() if doc.created_at else None,
                    "created_by": doc.created_by if hasattr(doc, 'created_by') else None
                }
            )

            if not chunks:
                logger.warning(f"No chunks created for document {document_id}")
                await self.doc_service.update_document_index_status(
                    document_id=document_id,
                    is_rag_indexed=True,
                    chunk_count=0
                )
                return

            # Generate embeddings for chunks
            chunk_texts = [c["chunk_text"] for c in chunks]
            logger.info(f"Generating embeddings for {len(chunk_texts)} chunks")

            embeddings = await self.embeddings_service.generate_embeddings_batch(
                texts=chunk_texts,
                task_type="retrieval_document",
                use_cache=False  # Don't cache document chunks
            )

            logger.info(f"Generated {len(embeddings)} embeddings")

            # Upsert chunks to Pinecone and database
            successful_chunks = 0
            for chunk, embedding in zip(chunks, embeddings):
                vector_id = f"{document_id}:chunk:{chunk['chunk_index']}"

                try:
                    # Store in Pinecone
                    pinecone_success = await self.embeddings_service.upsert_document(
                        document_id=vector_id,
                        text=chunk["chunk_text"],
                        metadata={
                            **chunk["metadata"],
                            "document_id": document_id,  # Ensure document_id in metadata
                            "chunk_index": chunk["chunk_index"]
                        }
                    )

                    if not pinecone_success:
                        logger.warning(f"Failed to upsert chunk {chunk['chunk_index']} to Pinecone")
                        continue

                    # Store chunk metadata in database
                    db_success = await self.doc_service.save_document_chunk(
                        document_id=document_id,
                        chunk_index=chunk["chunk_index"],
                        chunk_text=chunk["chunk_text"],
                        vector_id=vector_id,
                        metadata=chunk["metadata"]
                    )

                    if db_success:
                        successful_chunks += 1
                    else:
                        logger.warning(f"Failed to save chunk {chunk['chunk_index']} to database")

                except Exception as e:
                    logger.error(f"Error processing chunk {chunk['chunk_index']}: {e}")
                    continue

            # Mark document as indexed
            await self.doc_service.update_document_index_status(
                document_id=document_id,
                is_rag_indexed=True,
                chunk_count=successful_chunks
            )

            logger.info(
                f"✅ Indexed document {document_id}: {successful_chunks}/{len(chunks)} chunks successful"
            )

        except Exception as e:
            logger.error(f"Error indexing document {document_id}: {e}")
            raise


def get_rag_indexing_service() -> RAGIndexingService:
    """Factory function to get RAGIndexingService instance."""
    return RAGIndexingService()

