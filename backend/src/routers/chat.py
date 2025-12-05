"""
Chat API router for RAG-powered conversations.
"""
import logging
from typing import Optional, Dict
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel

from ..services.chat_service import ChatService
from ..routers.auth import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/chat", tags=["Chat"])


class ChatRequest(BaseModel):
    """Chat request schema."""
    message: str
    conversation_id: Optional[str] = None
    document_filters: Optional[Dict] = None
    top_k: int = 5


class ChatResponse(BaseModel):
    """Chat response schema."""
    response: str
    sources: list
    conversation_id: str


@router.post("", response_model=ChatResponse)
async def send_message(
    request: ChatRequest,
    current_user: Dict = Depends(get_current_user)
):
    """
    Send a chat message and get RAG-powered response.
    """
    try:
        chat_service = ChatService()
        result = await chat_service.chat(
            user_message=request.message,
            conversation_id=request.conversation_id,
            user_id=current_user["id"],
            document_filters=request.document_filters,
            top_k=request.top_k
        )

        return ChatResponse(**result)

    except Exception as e:
        logger.exception("Chat request failed")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/conversations")
async def get_conversations(current_user: Dict = Depends(get_current_user)):
    """Get user's conversation history."""
    # TODO: Implement database query
    return {"conversations": []}


@router.delete("/conversations/{conversation_id}")
async def delete_conversation(
    conversation_id: str,
    current_user: Dict = Depends(get_current_user)
):
    """Delete a conversation."""
    # TODO: Implement database delete with RLS check
    return {"success": True}
