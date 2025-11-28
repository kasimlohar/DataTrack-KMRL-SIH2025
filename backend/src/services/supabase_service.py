"""
Supabase service layer for DataTrack backend operations.

Provides high-level database operations using Supabase with proper error handling,
logging, and data validation. Uses the service role key for backend operations.
"""

import logging
from typing import Optional, Dict, Any, List, Tuple
from datetime import datetime, timezone
from uuid import UUID, uuid4

from ..clients.supabase_client import get_supabase_admin
from ..config.settings import get_settings, KMRLConstants

logger = logging.getLogger(__name__)


class SupabaseService:
    """
    Service class for Supabase database operations.

    Handles documents, entities, embeddings, and job tracking
    using the server-side service role key.
    """

    def __init__(self):
        """Initialize Supabase service."""
        self.client = get_supabase_admin()
        self.settings = get_settings()


    # =============================================
    # DOCUMENT OPERATIONS
    # =============================================

    async def create_document(
        self,
        user_id: str,
        title: str,
        filename: str,
        content_type: str,
        file_size: int,
        s3_key: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Create a new document record in Supabase.

        Args:
            user_id: ID of the user creating the document
            title: Document title/name
            filename: Original filename
            content_type: MIME type
            file_size: File size in bytes
            s3_key: S3 storage path (optional)
            metadata: Additional metadata (optional)

        Returns:
            Dict containing the created document data

        Raises:
            Exception: If document creation fails
        """
        try:
            document_id = str(uuid4())

            document_data = {
                "id": document_id,
                "title": title,
                "created_by": user_id,
                "status": "UPLOADING",
                "metadata": metadata or {}
            }

            # Create document version record
            version_data = {
                "id": str(uuid4()),
                "document_id": document_id,
                "storage_path": s3_key or f"documents/{user_id}/{document_id}",
                "mime_type": content_type,
                "size_bytes": file_size,
                "uploader_id": user_id,
                "metadata": {
                    "original_filename": filename,
                    "uploaded_via": "fastapi_backend"
                }
            }

            logger.info(f"📝 Creating document {document_id} for user {user_id}")

            # Insert document
            doc_result = self.client.table('documents').insert(document_data).execute()
            if not doc_result.data:
                raise Exception("Failed to create document record")

            # Insert document version
            version_result = self.client.table('document_versions').insert(version_data).execute()
            if not version_result.data:
                raise Exception("Failed to create document version record")

            logger.info(f"✅ Successfully created document {document_id}")

            return {
                "document": doc_result.data[0],
                "version": version_result.data[0]
            }

        except Exception as e:
            logger.error(f"❌ Failed to create document: {e}")
            raise Exception(f"Document creation failed: {e}")


    async def get_document(
        self,
        document_id: str,
        user_id: Optional[str] = None
    ) -> Optional[Dict[str, Any]]:
        """
        Get document by ID with optional user access check.

        Args:
            document_id: Document UUID
            user_id: User ID for access control (optional)

        Returns:
            Document data dict or None if not found
        """
        try:
            query = self.client.table('documents').select('*').eq('id', document_id)

            # Filter by user_id for access control (skip if None for testing)
            if user_id is not None:
                query = query.eq('created_by', user_id)

            result = query.execute()

            if result.data and len(result.data) > 0:
                return result.data[0]
            return None

        except Exception as e:
            logger.error(f"❌ Failed to get document {document_id}: {e}")
            return None


    async def update_document_status(
        self,
        document_id: str,
        status: str,
        error_message: Optional[str] = None
    ) -> bool:
        """
        Update document processing status.

        Args:
            document_id: Document UUID
            status: New status (UPLOADING, PROCESSING, COMPLETED, FAILED)
            error_message: Error message if status is FAILED

        Returns:
            True if update successful
        """
        try:
            update_data = {
                "status": status,
                "updated_at": datetime.now(timezone.utc).isoformat()
            }

            if error_message:
                update_data["metadata"] = {
                    "error": error_message,
                    "error_timestamp": datetime.now(timezone.utc).isoformat()
                }

            result = self.client.table('documents').update(update_data).eq('id', document_id).execute()

            return len(result.data) > 0

        except Exception as e:
            logger.error(f"❌ Failed to update document status {document_id}: {e}")
            return False


    async def list_user_documents(
        self,
        user_id: str,
        category: Optional[str] = None,
        status: Optional[str] = None,
        limit: int = 20,
        offset: int = 0
    ) -> Tuple[List[Dict[str, Any]], int]:
        """
        List documents for a user with filtering and pagination.

        Args:
            user_id: User ID
            category: Filter by category (optional)
            status: Filter by status (optional)
            limit: Maximum results to return
            offset: Number of results to skip

        Returns:
            Tuple of (documents_list, total_count)
        """
        try:
            # Build query
            query = self.client.table('documents').select('*').eq('created_by', user_id)

            if category:
                query = query.eq('category', category)
            if status:
                query = query.eq('status', status)

            # Get total count first
            count_result = query.execute()
            total_count = len(count_result.data) if count_result.data else 0

            # Get paginated results
            result = query.order('created_at', desc=True).range(offset, offset + limit - 1).execute()

            documents = result.data if result.data else []

            logger.info(f"📋 Listed {len(documents)} documents for user {user_id} (total: {total_count})")

            return documents, total_count

        except Exception as e:
            logger.error(f"❌ Failed to list documents for user {user_id}: {e}")
            return [], 0


    # =============================================
    # ENTITY OPERATIONS
    # =============================================

    async def save_entities(
        self,
        document_id: str,
        entities: List[Dict[str, Any]]
    ) -> bool:
        """
        Save extracted entities for a document.

        Args:
            document_id: Document UUID
            entities: List of entity data dicts

        Returns:
            True if save successful
        """
        try:
            if not entities:
                return True

            # Prepare entity records
            entity_records = []
            for entity in entities:
                entity_record = {
                    "id": str(uuid4()),
                    "document_id": document_id,
                    "entity_type": entity.get("type", "UNKNOWN"),
                    "entity_value": entity.get("value", ""),
                    "value_normalized": entity.get("normalized"),
                    "confidence": entity.get("confidence", 0.0),
                    "span": entity.get("span"),
                    "raw": entity
                }
                entity_records.append(entity_record)

            # Batch insert entities
            result = self.client.table('entities').insert(entity_records).execute()

            success = result.data and len(result.data) == len(entity_records)
            if success:
                logger.info(f"💾 Saved {len(entity_records)} entities for document {document_id}")
            else:
                logger.error(f"❌ Failed to save entities for document {document_id}")

            return success

        except Exception as e:
            logger.error(f"❌ Failed to save entities for document {document_id}: {e}")
            return False


    async def get_document_entities(
        self,
        document_id: str
    ) -> List[Dict[str, Any]]:
        """
        Get all entities for a document.

        Args:
            document_id: Document UUID

        Returns:
            List of entity data dicts
        """
        try:
            result = self.client.table('entities').select('*').eq('document_id', document_id).execute()

            entities = result.data if result.data else []

            logger.info(f"📊 Retrieved {len(entities)} entities for document {document_id}")

            return entities

        except Exception as e:
            logger.error(f"❌ Failed to get entities for document {document_id}: {e}")
            return []


    # =============================================
    # EMBEDDING OPERATIONS
    # =============================================

    async def save_embedding_metadata(
        self,
        document_id: str,
        vector_id: str,
        pinecone_namespace: str,
        dimensions: int,
        segment_id: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None
    ) -> bool:
        """
        Save embedding metadata to Supabase.

        Args:
            document_id: Document UUID
            vector_id: Pinecone vector ID
            pinecone_namespace: Pinecone namespace
            dimensions: Vector dimensions
            segment_id: Document segment ID (optional)
            metadata: Additional metadata (optional)

        Returns:
            True if save successful
        """
        try:
            embedding_data = {
                "id": str(uuid4()),
                "document_id": document_id,
                "segment_id": segment_id,
                "vector_id": vector_id,
                "pinecone_namespace": pinecone_namespace,
                "dims": dimensions,
                "metadata": metadata or {}
            }

            result = self.client.table('embeddings').insert(embedding_data).execute()

            success = result.data and len(result.data) > 0
            if success:
                logger.info(f"🔗 Saved embedding metadata for document {document_id}, vector {vector_id}")

            return success

        except Exception as e:
            logger.error(f"❌ Failed to save embedding metadata for document {document_id}: {e}")
            return False


    # =============================================
    # JOB TRACKING
    # =============================================

    async def create_job(
        self,
        document_id: str,
        job_type: str,
        payload: Optional[Dict[str, Any]] = None
    ) -> str:
        """
        Create a new processing job record.

        Args:
            document_id: Document UUID
            job_type: Job type (PROCESS, OCR, EXTRACT, EMBED, etc.)
            payload: Job payload data (optional)

        Returns:
            Job ID
        """
        try:
            job_id = str(uuid4())

            job_data = {
                "id": job_id,
                "document_id": document_id,
                "type": job_type,
                "status": "PENDING",
                "payload": payload or {}
            }

            result = self.client.table('jobs').insert(job_data).execute()

            if result.data:
                logger.info(f"📋 Created job {job_id} for document {document_id}")
                return job_id
            else:
                raise Exception("Failed to create job record")

        except Exception as e:
            logger.error(f"❌ Failed to create job for document {document_id}: {e}")
            raise


    async def update_job_status(
        self,
        job_id: str,
        status: str,
        error_text: Optional[str] = None
    ) -> bool:
        """
        Update job status.

        Args:
            job_id: Job UUID
            status: New status (PENDING, RUNNING, SUCCESS, FAILED)
            error_text: Error message if failed

        Returns:
            True if update successful
        """
        try:
            update_data = {
                "status": status
            }

            if status == "RUNNING":
                update_data["started_at"] = datetime.now(timezone.utc).isoformat()
            elif status in ["SUCCESS", "FAILED"]:
                update_data["finished_at"] = datetime.now(timezone.utc).isoformat()

            if error_text:
                update_data["error_text"] = error_text

            result = self.client.table('jobs').update(update_data).eq('id', job_id).execute()

            return len(result.data) > 0

        except Exception as e:
            logger.error(f"❌ Failed to update job {job_id}: {e}")
            return False


    # =============================================
    # USER MANAGEMENT (for testing)
    # =============================================

    async def create_test_user(self, email: str = "test@datatrack.local") -> str:
        """
        Create a test user for backend testing.
        Since we can't directly access auth.users, we'll create a mock user record
        or handle the FK constraint gracefully.

        Args:
            email: Test user email

        Returns:
            User ID string
        """
        try:
            # For now, return None to use NULL in FK fields
            # In a real implementation, you would use Supabase auth API
            # or have proper user management
            logger.info(f"Test user requested for {email} - using NULL FK strategy")
            return None

        except Exception as e:
            logger.error(f"Failed to create test user: {e}")
            return None

    # =============================================
    # UTILITY METHODS
    # =============================================

    async def health_check(self) -> Dict[str, Any]:
        """
        Perform a comprehensive health check.

        Returns:
            Health status dict
        """
        try:
            # Test basic connectivity
            result = self.client.table('documents').select('id').limit(1).execute()

            # Check table counts (non-blocking)
            stats = {}
            try:
                doc_count = self.client.table('documents').select('id', count='exact').execute()
                stats["documents_count"] = len(doc_count.data) if doc_count.data else 0
            except:
                stats["documents_count"] = "unknown"

            return {
                "status": "healthy",
                "connection": True,
                "database_stats": stats,
                "timestamp": datetime.now(timezone.utc).isoformat()
            }

        except Exception as e:
            return {
                "status": "unhealthy",
                "connection": False,
                "error": str(e),
                "timestamp": datetime.now(timezone.utc).isoformat()
            }


# Singleton instance
_supabase_service: Optional[SupabaseService] = None


def get_supabase_service() -> SupabaseService:
    """
    Get singleton Supabase service instance.

    Returns:
        SupabaseService instance
    """
    global _supabase_service
    if _supabase_service is None:
        _supabase_service = SupabaseService()
    return _supabase_service
