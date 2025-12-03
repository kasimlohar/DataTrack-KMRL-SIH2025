"""
RAG (Retrieval-Augmented Generation) Service for Document Q&A.
Integrates document chunking, embedding generation, vector search, and LLM generation.
"""

import asyncio
import logging
import uuid
from typing import List, Dict, Optional, Any
from datetime import datetime

from ..models.embeddings import get_embeddings_service
from ..models.gemini_client import GeminiClient
from ..clients.supabase_client import get_supabase_admin
from ..config.settings import get_settings

logger = logging.getLogger(__name__)


class RAGService:
    """
    Retrieval-Augmented Generation service for document-based Q&A.
    """
    
    def __init__(self):
        """Initialize RAG service with dependencies."""
        self.settings = get_settings()
        self.embeddings_service = get_embeddings_service()
        self.gemini_client = GeminiClient()
        self.supabase = get_supabase_admin()
        
        # Configuration
        self.chunk_size = 1000
        self.chunk_overlap = 200
        self.max_context_chunks = 5
        self.similarity_threshold = 0.3
        
    async def process_document_for_rag(self, document_id: str, text: str, metadata: Optional[Dict] = None) -> Dict[str, Any]:
        """
        Process a document for RAG by chunking and storing embeddings.
        
        Args:
            document_id: Unique document identifier
            text: Full document text content
            metadata: Optional document metadata
            
        Returns:
            Processing result with success status and chunk count
        """
        try:
            logger.info(f"Processing document {document_id} for RAG")
            
            if not text or len(text.strip()) < 50:
                logger.warning(f"Document {document_id} has insufficient text for RAG processing")
                return {"success": True, "chunks_created": 0, "message": "Text too short for processing"}
            
            # Clean and chunk the document
            chunks = self._chunk_text(text, document_id, metadata or {})
            
            if not chunks:
                logger.warning(f"No chunks created for document {document_id}")
                return {"success": True, "chunks_created": 0, "message": "No chunks generated"}
            
            logger.info(f"Created {len(chunks)} chunks for document {document_id}")
            
            # Generate embeddings for all chunks
            chunk_texts = [chunk['chunk_text'] for chunk in chunks]
            embeddings = await self.embeddings_service.generate_embeddings_batch(chunk_texts)
            
            if not embeddings or len(embeddings) != len(chunks):
                logger.error(f"Embedding generation failed for document {document_id}")
                return {"success": False, "error": "Embedding generation failed", "chunks_created": 0}
            
            # Store chunks with embeddings in Supabase
            success_count = 0
            for chunk, embedding in zip(chunks, embeddings):
                try:
                    # Convert embedding to PostgreSQL array format
                    embedding_str = '[' + ','.join(map(str, embedding)) + ']'
                    
                    # Insert chunk with embedding
                    result = self.supabase.table('document_embeddings').insert({
                        'document_id': chunk['document_id'],
                        'chunk_id': chunk['chunk_id'],
                        'chunk_text': chunk['chunk_text'],
                        'embedding': embedding_str,
                        'metadata': chunk['metadata']
                    }).execute()
                    
                    if result.data:
                        success_count += 1
                    else:
                        logger.warning(f"Failed to store chunk {chunk['chunk_id']}")
                        
                except Exception as e:
                    logger.error(f"Error storing chunk {chunk['chunk_id']}: {e}")
                    continue
            
            # Also upsert to Pinecone if available
            try:
                await self.embeddings_service.upsert_document(document_id, text, metadata)
            except Exception as e:
                logger.warning(f"Pinecone upsert failed for {document_id}: {e}")
            
            logger.info(f"✅ Successfully processed document {document_id}: {success_count}/{len(chunks)} chunks stored")
            
            return {
                "success": True,
                "chunks_created": success_count,
                "total_chunks": len(chunks),
                "message": f"Successfully processed {success_count} chunks"
            }
            
        except Exception as e:
            logger.error(f"Error processing document {document_id} for RAG: {e}")
            return {"success": False, "error": str(e), "chunks_created": 0}
    
    def _chunk_text(self, text: str, document_id: str, metadata: Dict) -> List[Dict]:
        """
        Split text into overlapping chunks for RAG processing.
        
        Args:
            text: Text to chunk
            document_id: Document identifier
            metadata: Document metadata
            
        Returns:
            List of chunk dictionaries
        """
        try:
            # Simple sentence-aware chunking
            sentences = text.replace('\n', ' ').split('. ')
            chunks = []
            current_chunk = ""
            chunk_index = 0
            
            for sentence in sentences:
                # Add sentence to current chunk
                test_chunk = current_chunk + sentence + ". "
                
                # If chunk is getting too long, finalize it
                if len(test_chunk) > self.chunk_size and current_chunk:
                    # Add overlap from previous chunk if available
                    overlap_text = ""
                    if chunks:
                        prev_chunk_text = chunks[-1]['chunk_text']
                        # Take last few sentences as overlap
                        overlap_sentences = prev_chunk_text.split('. ')[-2:]
                        overlap_text = '. '.join(overlap_sentences) + ". "
                    
                    chunk_id = f"{document_id}_chunk_{chunk_index}"
                    chunks.append({
                        'document_id': document_id,
                        'chunk_id': chunk_id,
                        'chunk_text': (overlap_text + current_chunk).strip(),
                        'metadata': {
                            **metadata,
                            'chunk_index': chunk_index,
                            'chunk_length': len(current_chunk),
                            'has_overlap': len(overlap_text) > 0
                        }
                    })
                    
                    # Start new chunk with overlap
                    current_chunk = sentence + ". "
                    chunk_index += 1
                else:
                    current_chunk = test_chunk
            
            # Add the last chunk if there's remaining text
            if current_chunk.strip():
                chunk_id = f"{document_id}_chunk_{chunk_index}"
                chunks.append({
                    'document_id': document_id,
                    'chunk_id': chunk_id,
                    'chunk_text': current_chunk.strip(),
                    'metadata': {
                        **metadata,
                        'chunk_index': chunk_index,
                        'chunk_length': len(current_chunk),
                        'has_overlap': False
                    }
                })
            
            logger.info(f"Text chunked into {len(chunks)} pieces (avg size: {sum(len(c['chunk_text']) for c in chunks) // max(1, len(chunks))})")
            return chunks
            
        except Exception as e:
            logger.error(f"Error chunking text: {e}")
            return []
    
    async def query_documents(self, query: str, document_ids: Optional[List[str]] = None) -> Dict[str, Any]:
        """
        Query documents using RAG (Retrieval-Augmented Generation).
        
        Args:
            query: User question/query
            document_ids: Optional list to filter by specific documents
            
        Returns:
            Dictionary with answer, context chunks, and metadata
        """
        try:
            logger.info(f"RAG query: {query[:100]}...")
            
            # Generate query embedding
            query_embedding = await self.embeddings_service.generate_query_embedding(query)
            
            # Search for relevant chunks using vector similarity
            relevant_chunks = await self._similarity_search(
                query_embedding, 
                limit=self.max_context_chunks,
                filter_document_ids=document_ids,
                threshold=self.similarity_threshold
            )
            
            if not relevant_chunks:
                return {
                    "success": True,
                    "answer": "I couldn't find relevant information in the documents to answer your question.",
                    "context_chunks": [],
                    "query": query
                }
            
            # Generate answer using retrieved context
            context_text = "\n\n".join([
                f"Document {chunk['document_id']} (similarity: {chunk['similarity']:.3f}):\n{chunk['chunk_text']}"
                for chunk in relevant_chunks
            ])
            
            answer = await self._generate_answer(query, context_text)
            
            logger.info(f"RAG query completed with {len(relevant_chunks)} context chunks")
            
            return {
                "success": True,
                "answer": answer,
                "context_chunks": relevant_chunks,
                "query": query,
                "metadata": {
                    "chunks_used": len(relevant_chunks),
                    "avg_similarity": sum(c['similarity'] for c in relevant_chunks) / len(relevant_chunks),
                    "timestamp": datetime.utcnow().isoformat()
                }
            }
            
        except Exception as e:
            logger.error(f"RAG query failed: {e}")
            return {
                "success": False,
                "error": str(e),
                "answer": "I encountered an error while processing your question. Please try again.",
                "context_chunks": [],
                "query": query
            }
    
    async def _similarity_search(self, query_embedding: List[float], limit: int = 5, 
                                filter_document_ids: Optional[List[str]] = None, 
                                threshold: float = 0.3) -> List[Dict]:
        """
        Perform similarity search for relevant document chunks.
        """
        try:
            # Convert query embedding to PostgreSQL format
            query_embedding_str = '[' + ','.join(map(str, query_embedding)) + ']'
            
            # Build SQL query
            if filter_document_ids:
                sql = """
                    SELECT document_id, chunk_id, chunk_text, metadata,
                           1 - (embedding <=> %s::vector) as similarity
                    FROM document_embeddings 
                    WHERE document_id = ANY(%s) AND 1 - (embedding <=> %s::vector) >= %s
                    ORDER BY embedding <=> %s::vector
                    LIMIT %s
                """
                params = (query_embedding_str, filter_document_ids, query_embedding_str, threshold, query_embedding_str, limit)
            else:
                sql = """
                    SELECT document_id, chunk_id, chunk_text, metadata,
                           1 - (embedding <=> %s::vector) as similarity
                    FROM document_embeddings 
                    WHERE 1 - (embedding <=> %s::vector) >= %s
                    ORDER BY embedding <=> %s::vector
                    LIMIT %s
                """
                params = (query_embedding_str, query_embedding_str, threshold, query_embedding_str, limit)
            
            # Execute query using Supabase's RPC functionality
            # Since Supabase doesn't support raw SQL easily, let's use a different approach
            result = self.supabase.table('document_embeddings').select('*').execute()
            
            if not result.data:
                return []
            
            # Calculate similarities manually (fallback approach)
            scored_chunks = []
            for row in result.data:
                try:
                    # Parse stored embedding
                    stored_embedding_str = row['embedding']
                    if isinstance(stored_embedding_str, str):
                        # Remove brackets and split
                        stored_embedding = [float(x) for x in stored_embedding_str.strip('[]').split(',')]
                    else:
                        stored_embedding = stored_embedding_str
                    
                    # Calculate cosine similarity
                    similarity = self._calculate_cosine_similarity(query_embedding, stored_embedding)
                    
                    # Filter by threshold and document IDs
                    if similarity >= threshold:
                        if not filter_document_ids or row['document_id'] in filter_document_ids:
                            scored_chunks.append({
                                'document_id': row['document_id'],
                                'chunk_id': row['chunk_id'],
                                'chunk_text': row['chunk_text'],
                                'similarity': similarity,
                                'metadata': row.get('metadata', {})
                            })
                            
                except Exception as e:
                    logger.warning(f"Error processing chunk {row.get('chunk_id', 'unknown')}: {e}")
                    continue
            
            # Sort by similarity and return top results
            scored_chunks.sort(key=lambda x: x['similarity'], reverse=True)
            return scored_chunks[:limit]
            
        except Exception as e:
            logger.error(f"Similarity search failed: {e}")
            return []
    
    def _calculate_cosine_similarity(self, vec1: List[float], vec2: List[float]) -> float:
        """Calculate cosine similarity between two vectors."""
        import math
        
        if len(vec1) != len(vec2):
            return 0.0
            
        dot_product = sum(a * b for a, b in zip(vec1, vec2))
        norm1 = math.sqrt(sum(a * a for a in vec1))
        norm2 = math.sqrt(sum(b * b for b in vec2))
        
        if norm1 == 0 or norm2 == 0:
            return 0.0
            
        return dot_product / (norm1 * norm2)
    
    async def _generate_answer(self, query: str, context_text: str) -> str:
        """
        Generate answer using Gemini with retrieved context.
        """
        try:
            prompt = f"""Based on the following document excerpts, please answer the user's question. If the information provided doesn't contain enough details to answer the question, please say so clearly.

Document Context:
{context_text}

User Question: {query}

Please provide a clear, accurate answer based on the information in the documents. If you need to make any assumptions or if information is incomplete, please mention that."""
            
            response = await self.gemini_client.generate_text(
                prompt=prompt,
                temperature=0.3,
                max_tokens=1000
            )
            
            # Handle different response formats
            if isinstance(response, str):
                # Direct string response
                return response.strip()
            elif isinstance(response, dict):
                # Dictionary response - try different keys
                if response.get('raw_text'):
                    return response['raw_text'].strip()
                elif response.get('text'):
                    return response['text'].strip()
                elif response.get('success') and response.get('text'):
                    return response['text'].strip()
            
            return "I apologize, but I couldn't generate a response at this time."
                
        except Exception as e:
            logger.error(f"Error generating answer: {e}")
            return "I apologize, but I encountered an error while generating the answer. Please try again."
    
    async def get_document_chunks(self, document_id: str) -> List[Dict[str, Any]]:
        """Get all chunks for a specific document."""
        try:
            result = self.supabase.table('document_embeddings').select('*').eq('document_id', document_id).execute()
            return result.data or []
        except Exception as e:
            logger.error(f"Error fetching chunks for document {document_id}: {e}")
            return []
    
    async def delete_document_chunks(self, document_id: str) -> bool:
        """Delete all chunks for a specific document."""
        try:
            result = self.supabase.table('document_embeddings').delete().eq('document_id', document_id).execute()
            
            # Also delete from Pinecone if available
            try:
                await self.embeddings_service.delete_document(document_id)
            except Exception as e:
                logger.warning(f"Pinecone delete failed for {document_id}: {e}")
            
            logger.info(f"Deleted chunks for document {document_id}")
            return True
        except Exception as e:
            logger.error(f"Error deleting chunks for document {document_id}: {e}")
            return False
    
    async def get_service_status(self) -> Dict[str, Any]:
        """Get RAG service health status."""
        try:
            # Test database connection
            db_status = "healthy"
            try:
                result = self.supabase.table('document_embeddings').select('id').limit(1).execute()
            except Exception as e:
                db_status = f"error: {str(e)}"
            
            # Test embeddings service
            embeddings_status = "healthy"
            try:
                test_embedding = await self.embeddings_service.generate_embedding("test", use_cache=False)
                if not test_embedding:
                    embeddings_status = "error: no embedding generated"
            except Exception as e:
                embeddings_status = f"error: {str(e)}"
            
            # Test Gemini client
            gemini_status = "healthy"
            try:
                test_response = await self.gemini_client.generate_text("test", max_tokens=10)
                if not test_response or not test_response.get('success'):
                    gemini_status = "error: no response generated"
            except Exception as e:
                gemini_status = f"error: {str(e)}"
            
            return {
                "rag_service": "healthy",
                "database": db_status,
                "embeddings_service": embeddings_status,
                "gemini_client": gemini_status,
                "timestamp": datetime.utcnow().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Error checking service status: {e}")
            return {
                "rag_service": f"error: {str(e)}",
                "timestamp": datetime.utcnow().isoformat()
            }


# Singleton instance
_rag_service = None

def get_rag_service() -> RAGService:
    """Get singleton RAG service instance."""
    global _rag_service
    if _rag_service is None:
        _rag_service = RAGService()
    return _rag_service