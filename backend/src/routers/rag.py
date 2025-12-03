"""
RAG API Routes for Document Question & Answer functionality.
"""

import logging
from typing import Optional, List
from fastapi import APIRouter, HTTPException, Depends, Query
from pydantic import BaseModel, Field

from ..services.rag_service import get_rag_service
from ..utils.auth import require_auth
from ..schemas.responses import BaseResponse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/rag", tags=["RAG"])


class RAGQueryRequest(BaseModel):
    """Request model for RAG queries."""
    query: str = Field(..., min_length=1, max_length=1000, description="User question or query")
    document_ids: Optional[List[str]] = Field(None, description="Optional list of document IDs to search within")
    max_results: Optional[int] = Field(5, ge=1, le=10, description="Maximum number of context chunks to retrieve")


class RAGQueryResponse(BaseModel):
    """Response model for RAG queries."""
    success: bool
    answer: str
    context_chunks: List[dict] = []
    query: str
    metadata: Optional[dict] = None
    error: Optional[str] = None


class ProcessDocumentRequest(BaseModel):
    """Request model for processing documents for RAG."""
    document_id: str = Field(..., description="Document ID to process")
    force_reprocess: bool = Field(False, description="Whether to reprocess if already processed")


@router.post("/query", response_model=RAGQueryResponse)
async def query_documents(
    request: RAGQueryRequest,
    current_user = Depends(require_auth)
):
    """
    Query documents using RAG (Retrieval-Augmented Generation).
    
    This endpoint:
    1. Converts the user query into an embedding
    2. Searches for relevant document chunks using vector similarity
    3. Uses retrieved context to generate an answer via LLM
    """
    try:
        logger.info(f"RAG query from user {current_user.id}: {request.query[:50]}...")
        
        rag_service = get_rag_service()
        
        # Update max_results if provided
        if request.max_results:
            rag_service.max_context_chunks = request.max_results
        
        # Perform RAG query
        result = await rag_service.query_documents(
            query=request.query,
            document_ids=request.document_ids
        )
        
        return RAGQueryResponse(**result)
        
    except Exception as e:
        logger.error(f"RAG query failed: {e}")
        raise HTTPException(status_code=500, detail=f"Query failed: {str(e)}")


@router.post("/process", response_model=BaseResponse)
async def process_document(
    request: ProcessDocumentRequest,
    current_user = Depends(require_auth)
):
    """
    Process a document for RAG by generating embeddings and storing chunks.
    
    This endpoint:
    1. Retrieves the document text from the database
    2. Chunks the document into smaller pieces
    3. Generates embeddings for each chunk
    4. Stores chunks and embeddings for future RAG queries
    """
    try:
        logger.info(f"Processing document {request.document_id} for RAG")
        
        rag_service = get_rag_service()
        
        # Get document from database
        from ..clients.supabase_client import get_supabase_admin
        supabase = get_supabase_admin()
        
        result = supabase.table('documents').select('*').eq('id', request.document_id).execute()
        
        if not result.data:
            raise HTTPException(status_code=404, detail="Document not found")
        
        document = result.data[0]
        
        # Check if already processed (unless force reprocess)
        if not request.force_reprocess:
            existing_chunks = await rag_service.get_document_chunks(request.document_id)
            if existing_chunks:
                return BaseResponse(
                    success=True,
                    message=f"Document already processed with {len(existing_chunks)} chunks. Use force_reprocess=true to reprocess."
                )
        
        # Get document text
        document_text = document.get('extracted_text') or document.get('content', '')
        if not document_text:
            raise HTTPException(status_code=400, detail="Document has no extractable text content")
        
        # Process document for RAG
        process_result = await rag_service.process_document_for_rag(
            document_id=request.document_id,
            text=document_text,
            metadata={
                'title': document.get('title'),
                'filename': document.get('filename'),
                'department': document.get('department'),
                'document_type': document.get('document_type'),
                'uploaded_by': document.get('uploaded_by')
            }
        )
        
        if process_result['success']:
            return BaseResponse(
                success=True,
                message=f"Document processed successfully: {process_result['chunks_created']} chunks created",
                data=process_result
            )
        else:
            raise HTTPException(status_code=500, detail=process_result.get('error', 'Processing failed'))
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Document processing failed: {e}")
        raise HTTPException(status_code=500, detail=f"Processing failed: {str(e)}")


@router.get("/health")
async def get_rag_health():
    """
    Get RAG service health status.
    
    Returns the status of all RAG components:
    - Database connectivity
    - Embeddings service
    - Gemini client
    - Overall service status
    """
    try:
        rag_service = get_rag_service()
        status = await rag_service.get_service_status()
        
        # Determine overall health
        overall_healthy = all(
            "healthy" in str(status.get(component, "")).lower()
            for component in ["database", "embeddings_service", "gemini_client"]
        )
        
        return {
            "success": True,
            "healthy": overall_healthy,
            "status": status
        }
        
    except Exception as e:
        logger.error(f"Health check failed: {e}")
        return {
            "success": False,
            "healthy": False,
            "error": str(e)
        }


@router.get("/documents/{document_id}/chunks")
async def get_document_chunks(
    document_id: str,
    current_user = Depends(require_auth)
):
    """Get all RAG chunks for a specific document."""
    try:
        rag_service = get_rag_service()
        chunks = await rag_service.get_document_chunks(document_id)
        
        return {
            "success": True,
            "document_id": document_id,
            "chunks": chunks,
            "count": len(chunks)
        }
        
    except Exception as e:
        logger.error(f"Error fetching chunks for document {document_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/documents/{document_id}/chunks")
async def delete_document_chunks(
    document_id: str,
    current_user = Depends(require_auth)
):
    """Delete all RAG chunks for a specific document."""
    try:
        rag_service = get_rag_service()
        success = await rag_service.delete_document_chunks(document_id)
        
        if success:
            return BaseResponse(
                success=True,
                message=f"Successfully deleted RAG chunks for document {document_id}"
            )
        else:
            raise HTTPException(status_code=500, detail="Failed to delete chunks")
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting chunks for document {document_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stats")
async def get_rag_stats(
    current_user = Depends(require_auth)
):
    """Get RAG system statistics."""
    try:
        from ..clients.supabase_client import get_supabase_admin
        supabase = get_supabase_admin()
        
        # Count total chunks
        chunks_result = supabase.table('document_embeddings').select('id', count='exact').execute()
        total_chunks = chunks_result.count or 0
        
        # Count documents with chunks
        docs_result = supabase.table('document_embeddings').select('document_id').execute()
        unique_docs = len(set(row['document_id'] for row in (docs_result.data or [])))
        
        # Get embeddings service stats
        from ..models.embeddings import get_embeddings_service
        embeddings_service = get_embeddings_service()
        embeddings_stats = embeddings_service.get_metrics()
        
        return {
            "success": True,
            "stats": {
                "total_chunks": total_chunks,
                "processed_documents": unique_docs,
                "embeddings_generated": embeddings_stats.get("total_embeddings_generated", 0),
                "cache_hit_rate": embeddings_stats.get("cache_hit_rate", 0),
                "embedding_model": embeddings_stats.get("model"),
                "embedding_dimensions": embeddings_stats.get("dimensions")
            }
        }
        
    except Exception as e:
        logger.error(f"Error fetching RAG stats: {e}")
        raise HTTPException(status_code=500, detail=str(e))