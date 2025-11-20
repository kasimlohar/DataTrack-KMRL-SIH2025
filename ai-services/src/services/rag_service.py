"""
RAG Service for KMRL Document Retrieval
Handles semantic search and answer generation
"""

import os
import sys
import logging
from typing import List, Dict, Any, Optional
import google.generativeai as genai

# Add parent directory to path for db module
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../..'))

from services.embeddings_service import embeddings_service
from db.pinecone_client import pinecone_client
from db.supabase_client import supabase_client

logger = logging.getLogger(__name__)


class RAGService:
    """RAG service for semantic search and answer generation"""
    
    def __init__(self):
        """Initialize RAG service"""
        try:
            api_key = os.getenv("GEMINI_API_KEY")
            if not api_key:
                raise ValueError("GEMINI_API_KEY must be set in environment")
            
            genai.configure(api_key=api_key)
            self.model = genai.GenerativeModel('gemini-2.5-flash')
            
            logger.info("✅ RAG service initialized")
            
        except Exception as e:
            logger.error(f"❌ Failed to initialize RAG service: {e}")
            raise
    
    def search_documents(
        self,
        query: str,
        top_k: int = 5,
        department_filter: Optional[str] = None,
        classification_filter: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """
        Search for relevant document chunks
        
        Args:
            query: Search query
            top_k: Number of results to return
            department_filter: Optional department filter
            classification_filter: Optional classification filter
            
        Returns:
            List of relevant chunks with metadata
        """
        try:
            # Generate query embedding
            query_embedding = embeddings_service.generate_query_embedding(query)
            logger.info(f"✅ Generated query embedding")
            
            # Build Pinecone filter
            pinecone_filter = {}
            if department_filter:
                pinecone_filter["target_department"] = department_filter
            if classification_filter:
                pinecone_filter["classification"] = classification_filter
            
            # Query Pinecone
            results = pinecone_client.query_vectors(
                query_vector=query_embedding,
                top_k=top_k,
                filter=pinecone_filter if pinecone_filter else None,
                include_metadata=True
            )
            
            # Format results
            chunks = []
            for match in results.matches:
                chunk_data = {
                    "text": match.metadata.get("text", ""),
                    "score": float(match.score),
                    "document_id": match.metadata.get("document_id"),
                    "filename": match.metadata.get("filename"),
                    "classification": match.metadata.get("classification"),
                    "target_department": match.metadata.get("target_department"),
                    "chunk_index": match.metadata.get("chunk_index"),
                    "s3_key": match.metadata.get("s3_key"),
                }
                chunks.append(chunk_data)
            
            logger.info(f"✅ Found {len(chunks)} relevant chunks")
            return chunks
            
        except Exception as e:
            logger.error(f"❌ Document search failed: {e}")
            raise
    
    def generate_answer(
        self,
        query: str,
        context_chunks: List[Dict[str, Any]],
        include_sources: bool = True
    ) -> Dict[str, Any]:
        """
        Generate answer using RAG
        
        Args:
            query: User question
            context_chunks: Retrieved document chunks
            include_sources: Whether to include source documents
            
        Returns:
            Answer with sources and metadata
        """
        try:
            if not context_chunks:
                return {
                    "answer": "I couldn't find any relevant documents to answer your question. Please try rephrasing or check if documents have been uploaded.",
                    "confidence": 0.0,
                    "sources": [],
                    "context_used": False
                }
            
            # Build context from chunks with clear document boundaries
            context_parts = []
            current_filename = None
            
            for chunk in context_chunks:
                # Add document separator when filename changes
                if chunk['filename'] != current_filename:
                    if current_filename is not None:
                        context_parts.append("\n---END OF DOCUMENT---\n")
                    context_parts.append(f"=== FROM: {chunk['filename']} ===")
                    current_filename = chunk['filename']
                
                context_parts.append(chunk['text'])
            
            # Add final separator
            if context_parts:
                context_parts.append("\n---END OF DOCUMENT---\n")
            
            context_text = "\n\n".join(context_parts)
            
            # Build prompt - Natural conversational style with document awareness
            prompt = f"""You are a helpful AI assistant for Kochi Metro Rail Limited (KMRL) document management system.

Answer the user's question based on the information provided below. The information comes from multiple documents - CAREFULLY distinguish between different documents when answering.

INFORMATION:
{context_text}

QUESTION: {query}

INSTRUCTIONS:
- Provide a clear, direct, and natural answer
- Do NOT cite sources like "Document 1" or "According to the document"
- If information comes from DIFFERENT documents about DIFFERENT people/topics, keep them SEPARATE
- When multiple documents are relevant, clearly distinguish between them (e.g., "Regarding [topic/person]...")
- Use bullet points or formatting when it makes the answer clearer
- If the information doesn't fully answer the question, briefly mention what's missing
- Keep it professional but conversational

ANSWER:"""
            
            # Generate answer
            response = self.model.generate_content(prompt)
            answer_text = response.text.strip()
            
            # Calculate confidence based on relevance scores
            avg_score = sum(chunk["score"] for chunk in context_chunks) / len(context_chunks)
            confidence = min(avg_score * 1.2, 1.0)  # Scale up slightly, cap at 1.0
            
            # Prepare sources
            sources = []
            if include_sources:
                seen_docs = set()
                for chunk in context_chunks:
                    doc_id = chunk["document_id"]
                    if doc_id and doc_id not in seen_docs:
                        seen_docs.add(doc_id)
                        sources.append({
                            "document_id": doc_id,
                            "filename": chunk["filename"],
                            "classification": chunk["classification"],
                            "target_department": chunk["target_department"],
                            "relevance_score": chunk["score"],
                            "s3_key": chunk["s3_key"]
                        })
            
            logger.info(f"✅ Generated answer (confidence: {confidence:.2f})")
            
            return {
                "answer": answer_text,
                "confidence": confidence,
                "sources": sources,
                "context_used": True,
                "num_chunks_used": len(context_chunks)
            }
            
        except Exception as e:
            logger.error(f"❌ Answer generation failed: {e}")
            raise
    
    def query_rag(
        self,
        query: str,
        top_k: int = 5,
        department_filter: Optional[str] = None,
        classification_filter: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Complete RAG pipeline: search + generate answer
        
        Args:
            query: User question
            top_k: Number of chunks to retrieve
            department_filter: Optional department filter
            classification_filter: Optional classification filter
            
        Returns:
            Complete RAG response with answer and sources
        """
        try:
            # Step 1: Search for relevant chunks
            chunks = self.search_documents(
                query=query,
                top_k=top_k,
                department_filter=department_filter,
                classification_filter=classification_filter
            )
            
            # Step 2: Generate answer from chunks
            result = self.generate_answer(
                query=query,
                context_chunks=chunks
            )
            
            logger.info(f"✅ RAG query completed successfully")
            return result
            
        except Exception as e:
            logger.error(f"❌ RAG query failed: {e}")
            raise


# Global instance
rag_service = RAGService()
