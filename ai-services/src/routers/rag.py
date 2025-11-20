"""
RAG Router for KMRL Document Retrieval
Endpoints for semantic search and RAG-based Q&A
"""

import logging
from typing import Optional
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field

from services.rag_service import rag_service
from db.supabase_client import supabase_client
from .auth import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter()


class SearchRequest(BaseModel):
    """Search request model"""
    query: str = Field(..., min_length=1, max_length=1000, description="Search query")
    top_k: int = Field(default=5, ge=1, le=20, description="Number of results")
    department_filter: Optional[str] = Field(default=None, description="Filter by department")
    classification_filter: Optional[str] = Field(default=None, description="Filter by document type")


class ChatRequest(BaseModel):
    """Chat request model"""
    query: str = Field(..., min_length=1, max_length=1000, description="User question")
    top_k: int = Field(default=5, ge=1, le=20, description="Number of chunks to retrieve")
    department_filter: Optional[str] = Field(default=None, description="Filter by department")
    classification_filter: Optional[str] = Field(default=None, description="Filter by document type")
    save_to_history: bool = Field(default=True, description="Save to chat history")


@router.post("/search")
async def search_documents(
    request: SearchRequest,
    current_user: dict = Depends(get_current_user)
):
    """
    Search for relevant document chunks using semantic similarity
    
    Returns matching chunks with relevance scores and metadata
    """
    try:
        logger.info(f"🔍 User {current_user['email']} searching: {request.query}")
        
        # Search documents
        chunks = rag_service.search_documents(
            query=request.query,
            top_k=request.top_k,
            department_filter=request.department_filter,
            classification_filter=request.classification_filter
        )
        
        # Get unique document IDs for additional metadata
        doc_ids = list(set(chunk["document_id"] for chunk in chunks if chunk.get("document_id")))
        
        # Fetch full document metadata from Supabase
        documents = {}
        if doc_ids:
            try:
                response = supabase_client.client.table("documents").select("*").in_("id", doc_ids).execute()
                for doc in response.data:
                    documents[doc["id"]] = doc
            except Exception as e:
                logger.warning(f"⚠️ Could not fetch document metadata: {e}")
        
        # Enrich chunks with full document metadata
        enriched_chunks = []
        for chunk in chunks:
            doc_id = chunk.get("document_id")
            enriched_chunk = {
                **chunk,
                "document_metadata": documents.get(doc_id) if doc_id else None
            }
            enriched_chunks.append(enriched_chunk)
        
        logger.info(f"✅ Search completed: {len(enriched_chunks)} results")
        
        return {
            "success": True,
            "query": request.query,
            "total_results": len(enriched_chunks),
            "chunks": enriched_chunks,
            "filters_applied": {
                "department": request.department_filter,
                "classification": request.classification_filter
            }
        }
        
    except Exception as e:
        logger.error(f"❌ Search failed: {e}")
        raise HTTPException(status_code=500, detail=f"Search failed: {str(e)}")


@router.post("/chat")
async def chat_with_rag(
    request: ChatRequest,
    current_user: dict = Depends(get_current_user)
):
    """
    Chat endpoint using RAG for context-aware answers
    
    Retrieves relevant documents and generates an answer based on context
    """
    try:
        logger.info(f"💬 User {current_user['email']} asking: {request.query}")
        
        # Query RAG
        result = rag_service.query_rag(
            query=request.query,
            top_k=request.top_k,
            department_filter=request.department_filter,
            classification_filter=request.classification_filter
        )
        
        # Save to chat history if requested
        chat_history_id = None
        if request.save_to_history:
            try:
                # Prepare sources for storage
                sources_summary = []
                for source in result.get("sources", []):
                    sources_summary.append({
                        "document_id": source["document_id"],
                        "filename": source["filename"],
                        "relevance_score": source["relevance_score"]
                    })
                
                # Save to database
                chat_data = {
                    "user_id": current_user["id"],
                    "query": request.query,
                    "response": result["answer"],
                    "confidence": result["confidence"],
                    "sources": sources_summary,
                    "filters_used": {
                        "department": request.department_filter,
                        "classification": request.classification_filter
                    },
                    "num_chunks_used": result.get("num_chunks_used", 0)
                }
                
                response = supabase_client.client.table("chat_history").insert(chat_data).execute()
                if response.data:
                    chat_history_id = response.data[0]["id"]
                    logger.info(f"✅ Saved to chat history: {chat_history_id}")
                
            except Exception as e:
                logger.warning(f"⚠️ Could not save to chat history: {e}")
        
        logger.info(f"✅ Chat completed (confidence: {result['confidence']:.2f})")
        
        return {
            "success": True,
            "query": request.query,
            "answer": result["answer"],
            "confidence": result["confidence"],
            "sources": result.get("sources", []),
            "context_used": result.get("context_used", False),
            "num_chunks_used": result.get("num_chunks_used", 0),
            "chat_history_id": chat_history_id,
            "filters_applied": {
                "department": request.department_filter,
                "classification": request.classification_filter
            }
        }
        
    except Exception as e:
        logger.error(f"❌ Chat failed: {e}")
        raise HTTPException(status_code=500, detail=f"Chat failed: {str(e)}")


@router.get("/chat/history")
async def get_chat_history(
    limit: int = 50,
    offset: int = 0,
    current_user: dict = Depends(get_current_user)
):
    """
    Get user's chat history
    
    Returns previous queries and responses
    """
    try:
        response = supabase_client.client.table("chat_history")\
            .select("*")\
            .eq("user_id", current_user["id"])\
            .order("created_at", desc=True)\
            .range(offset, offset + limit - 1)\
            .execute()
        
        logger.info(f"✅ Retrieved {len(response.data)} chat history entries")
        
        return {
            "success": True,
            "total": len(response.data),
            "history": response.data
        }
        
    except Exception as e:
        logger.error(f"❌ Failed to get chat history: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to get chat history: {str(e)}")


@router.delete("/chat/history/{chat_id}")
async def delete_chat_entry(
    chat_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Delete a chat history entry
    
    Only the user who created the entry can delete it
    """
    try:
        # Verify ownership
        check_response = supabase_client.client.table("chat_history")\
            .select("user_id")\
            .eq("id", chat_id)\
            .execute()
        
        if not check_response.data:
            raise HTTPException(status_code=404, detail="Chat entry not found")
        
        if check_response.data[0]["user_id"] != current_user["id"]:
            raise HTTPException(status_code=403, detail="Not authorized to delete this entry")
        
        # Delete entry
        supabase_client.client.table("chat_history").delete().eq("id", chat_id).execute()
        
        logger.info(f"✅ Deleted chat history entry: {chat_id}")
        
        return {
            "success": True,
            "message": "Chat entry deleted successfully"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Failed to delete chat entry: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to delete chat entry: {str(e)}")
