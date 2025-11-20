"""
Supabase Database Client for KMRL Document Management
Handles metadata storage for documents and chat history
"""

from supabase import create_client, Client
import os
import logging
from typing import Optional, List, Dict, Any
from datetime import datetime

logger = logging.getLogger(__name__)


class SupabaseClient:
    """Supabase database client singleton"""
    
    _instance = None
    _client: Optional[Client] = None
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance
    
    def __init__(self):
        """Initialize Supabase client"""
        if self._client is None:
            try:
                supabase_url = os.getenv("SUPABASE_URL")
                supabase_key = os.getenv("SUPABASE_KEY")
                
                if not supabase_url or not supabase_key:
                    raise ValueError("SUPABASE_URL and SUPABASE_KEY must be set in environment")
                
                self._client = create_client(supabase_url, supabase_key)
                logger.info("✅ Supabase client initialized successfully")
                
            except Exception as e:
                logger.error(f"❌ Failed to initialize Supabase client: {e}")
                raise
    
    @property
    def client(self) -> Client:
        """Get Supabase client instance"""
        if self._client is None:
            raise RuntimeError("Supabase client not initialized")
        return self._client
    
    # ==================== DOCUMENT OPERATIONS ====================
    
    def create_document(self, doc_data: Dict[str, Any]) -> str:
        """
        Create new document record in Supabase
        
        Args:
            doc_data: Document metadata dictionary
            
        Returns:
            Document UUID as string
        """
        try:
            response = self.client.table('documents').insert(doc_data).execute()
            
            if not response.data or len(response.data) == 0:
                raise Exception("No data returned from Supabase insert")
            
            doc_id = str(response.data[0]['id'])
            logger.info(f"✅ Document created in Supabase: {doc_id}")
            return doc_id
            
        except Exception as e:
            logger.error(f"❌ Failed to create document in Supabase: {e}")
            raise
    
    def get_document(self, doc_id: str) -> Optional[Dict[str, Any]]:
        """
        Get document by ID
        
        Args:
            doc_id: Document UUID
            
        Returns:
            Document data or None if not found
        """
        try:
            response = self.client.table('documents').select('*').eq('id', doc_id).execute()
            
            if response.data and len(response.data) > 0:
                return response.data[0]
            
            return None
            
        except Exception as e:
            logger.error(f"❌ Failed to get document {doc_id}: {e}")
            return None
    
    def get_document_by_processing_id(self, processing_id: str) -> Optional[Dict[str, Any]]:
        """
        Get document by processing_id (links to OCR processing)
        
        Args:
            processing_id: Processing ID from OCR pipeline
            
        Returns:
            Document data or None if not found
        """
        try:
            response = self.client.table('documents').select('*').eq('processing_id', processing_id).execute()
            
            if response.data and len(response.data) > 0:
                return response.data[0]
            
            return None
            
        except Exception as e:
            logger.error(f"❌ Failed to get document by processing_id {processing_id}: {e}")
            return None
    
    def list_documents(self, limit: int = 50, offset: int = 0) -> List[Dict[str, Any]]:
        """
        List all documents (accessible to all users)
        
        Args:
            limit: Maximum number of documents to return
            offset: Number of documents to skip
            
        Returns:
            List of document records
        """
        try:
            response = (
                self.client.table('documents')
                .select('*')
                .order('created_at', desc=True)
                .range(offset, offset + limit - 1)
                .execute()
            )
            
            return response.data if response.data else []
            
        except Exception as e:
            logger.error(f"❌ Failed to list documents: {e}")
            return []
    
    def update_document(self, doc_id: str, updates: Dict[str, Any]) -> bool:
        """
        Update document metadata
        
        Args:
            doc_id: Document UUID
            updates: Dictionary of fields to update
            
        Returns:
            True if successful, False otherwise
        """
        try:
            response = self.client.table('documents').update(updates).eq('id', doc_id).execute()
            
            if response.data and len(response.data) > 0:
                logger.info(f"✅ Document {doc_id} updated")
                return True
            
            return False
            
        except Exception as e:
            logger.error(f"❌ Failed to update document {doc_id}: {e}")
            return False
    
    def delete_document(self, doc_id: str) -> bool:
        """
        Delete document from database
        
        Args:
            doc_id: Document UUID
            
        Returns:
            True if successful, False otherwise
        """
        try:
            response = self.client.table('documents').delete().eq('id', doc_id).execute()
            
            if response.data:
                logger.info(f"✅ Document {doc_id} deleted from Supabase")
                return True
            
            return False
            
        except Exception as e:
            logger.error(f"❌ Failed to delete document {doc_id}: {e}")
            return False
    
    # ==================== CHAT HISTORY OPERATIONS ====================
    
    def save_chat(self, chat_data: Dict[str, Any]) -> str:
        """
        Save chat query and response
        
        Args:
            chat_data: Chat history data
            
        Returns:
            Chat history UUID
        """
        try:
            response = self.client.table('chat_history').insert(chat_data).execute()
            
            if not response.data or len(response.data) == 0:
                raise Exception("No data returned from chat history insert")
            
            chat_id = str(response.data[0]['id'])
            logger.info(f"✅ Chat history saved: {chat_id}")
            return chat_id
            
        except Exception as e:
            logger.error(f"❌ Failed to save chat history: {e}")
            raise
    
    def get_chat_history(self, user_id: str, session_id: Optional[str] = None, 
                         limit: int = 50) -> List[Dict[str, Any]]:
        """
        Get chat history for user
        
        Args:
            user_id: User UUID
            session_id: Optional session ID to filter by
            limit: Maximum number of messages to return
            
        Returns:
            List of chat messages
        """
        try:
            query = (
                self.client.table('chat_history')
                .select('*')
                .eq('user_id', user_id)
                .order('created_at', desc=True)
                .limit(limit)
            )
            
            if session_id:
                query = query.eq('session_id', session_id)
            
            response = query.execute()
            
            return response.data if response.data else []
            
        except Exception as e:
            logger.error(f"❌ Failed to get chat history for user {user_id}: {e}")
            return []
    
    # ==================== USER OPERATIONS ====================
    
    def create_user(self, user_data: Dict[str, Any]) -> str:
        """
        Create new user
        
        Args:
            user_data: User data dictionary
            
        Returns:
            User UUID
        """
        try:
            response = self.client.table('users').insert(user_data).execute()
            
            if not response.data or len(response.data) == 0:
                raise Exception("No data returned from user insert")
            
            user_id = str(response.data[0]['id'])
            logger.info(f"✅ User created: {user_id}")
            return user_id
            
        except Exception as e:
            logger.error(f"❌ Failed to create user: {e}")
            raise
    
    def get_user_by_email(self, email: str) -> Optional[Dict[str, Any]]:
        """
        Get user by email
        
        Args:
            email: User email address
            
        Returns:
            User data or None if not found
        """
        try:
            response = self.client.table('users').select('*').eq('email', email).execute()
            
            if response.data and len(response.data) > 0:
                return response.data[0]
            
            return None
            
        except Exception as e:
            logger.error(f"❌ Failed to get user by email {email}: {e}")
            return None
    
    def get_user(self, user_id: str) -> Optional[Dict[str, Any]]:
        """
        Get user by ID
        
        Args:
            user_id: User UUID
            
        Returns:
            User data or None if not found
        """
        try:
            response = self.client.table('users').select('*').eq('id', user_id).execute()
            
            if response.data and len(response.data) > 0:
                return response.data[0]
            
            return None
            
        except Exception as e:
            logger.error(f"❌ Failed to get user {user_id}: {e}")
            return None


# Global instance
supabase_client = SupabaseClient()
