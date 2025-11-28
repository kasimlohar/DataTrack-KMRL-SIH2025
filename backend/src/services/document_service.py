"""
Database service for document operations.
Handles CRUD operations for documents table using Supabase.
"""

import asyncio
import logging
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any, Tuple
from uuid import uuid4

import asyncpg
from supabase import create_client, Client

from ..config.settings import get_settings
from ..schemas.documents import DocumentStatus, DocumentCategory, DocumentMetadata, DocumentSearchRequest

logger = logging.getLogger(__name__)


class DocumentService:
    """Service for document database operations."""

    def __init__(self):
        self.settings = get_settings()
        self._supabase: Optional[Client] = None
        self._mock_documents: Dict[str, Any] = {}  # For demo fallback

    @property
    def supabase(self) -> Optional[Client]:
        """Get Supabase client."""
        if not self._supabase:
            try:
                # Try basic client creation first
                self._supabase = create_client(
                    self.settings.SUPABASE_URL,
                    self.settings.SUPABASE_SERVICE_ROLE_KEY
                )
                logger.info("Supabase client created successfully")
            except Exception as e:
                logger.error(f"Failed to create Supabase client: {e}")
                # Return None to indicate client unavailable
                return None
        return self._supabase

    async def create_document(
        self,
        filename: str,
        content_type: str,
        file_size: int,
        created_by: str,
        category: Optional[DocumentCategory] = None,
        metadata: Optional[Dict[str, Any]] = None
    ) -> str:
        """
        Create a new document record in pending status.

        Returns:
            str: Document ID
        """
        document_id = str(uuid4())

        # Check if Supabase client is available
        if not self.supabase:
            logger.warning("Supabase unavailable - using mock document creation")
            # Store in memory for demo
            self._mock_documents[document_id] = {
                "id": document_id,
                "filename": filename,
                "content_type": content_type,
                "file_size": file_size,
                "status": DocumentStatus.PENDING.value,
                "category": category.value if category else None,
                "created_by": created_by,
                "metadata": metadata or {},
                "created_at": datetime.utcnow().isoformat(),
                "updated_at": datetime.utcnow().isoformat()
            }
            logger.info(f"Mock: Created document {document_id}: {filename}")
            return document_id

        try:
            # Insert document record
            result = self.supabase.table("documents").insert({
                "id": document_id,
                "filename": filename,
                "content_type": content_type,
                "file_size": file_size,
                "status": DocumentStatus.PENDING.value,
                "category": category.value if category else None,
                "created_by": created_by,
                "metadata": metadata or {}
            }).execute()

            if not result.data:
                raise Exception("Failed to create document record")

            logger.info(f"Created document {document_id}: {filename}")
            return document_id

        except Exception as e:
            logger.error(f"Error creating document: {e}")
            raise

    async def update_document_uploaded(
        self,
        document_id: str,
        s3_key: str,
        actual_file_size: int,
        etag: Optional[str] = None
    ) -> bool:
        """
        Mark document as uploaded and store S3 metadata.

        Args:
            document_id: Document ID
            s3_key: S3 object key
            actual_file_size: Actual uploaded file size
            etag: S3 ETag for verification

        Returns:
            bool: Success status
        """
        try:
            # Update document with S3 info
            update_data = {
                "s3_key": s3_key,
                "file_size": actual_file_size,
                "status": DocumentStatus.UPLOADED.value,
                "updated_at": datetime.utcnow().isoformat()
            }

            if etag:
                if not update_data.get("metadata"):
                    update_data["metadata"] = {}
                update_data["metadata"]["s3_etag"] = etag

            result = self.supabase.table("documents").update(
                update_data
            ).eq("id", document_id).execute()

            if not result.data:
                logger.error(f"Document {document_id} not found for upload update")
                return False

            logger.info(f"Updated document {document_id} as uploaded: {s3_key}")
            return True

        except Exception as e:
            logger.error(f"Error updating document upload status: {e}")
            return False

    async def update_document_status(self, document_id: str, status: DocumentStatus) -> bool:
        """
        Update document status.

        Args:
            document_id: Document ID
            status: New status

        Returns:
            bool: Success status
        """
        try:
            result = self.supabase.table("documents").update({
                "status": status.value,
                "updated_at": datetime.utcnow().isoformat()
            }).eq("id", document_id).execute()

            if not result.data:
                logger.error(f"Document {document_id} not found for status update")
                return False

            logger.info(f"Updated document {document_id} status to {status.value}")
            return True

        except Exception as e:
            logger.error(f"Error updating document status: {e}")
            return False

    async def start_processing(self, document_id: str) -> bool:
        """
        Mark document as processing and create initial processing job.

        Args:
            document_id: Document ID

        Returns:
            bool: Success status
        """
        try:
            # Update document status
            doc_result = self.supabase.table("documents").update({
                "status": DocumentStatus.PROCESSING.value,
                "updated_at": datetime.utcnow().isoformat()
            }).eq("id", document_id).execute()

            if not doc_result.data:
                logger.error(f"Document {document_id} not found")
                return False

            # Create processing job record
            job_result = self.supabase.table("jobs").insert({
                "id": str(uuid4()),
                "document_id": document_id,
                "job_type": "DOCUMENT_PROCESSING",
                "status": "RUNNING",
                "started_at": datetime.utcnow().isoformat(),
                "metadata": {
                    "steps": ["ocr", "classification", "extraction", "priority", "summary"],
                    "completed_steps": [],
                    "current_step": "ocr"
                }
            }).execute()

            logger.info(f"Started processing for document {document_id}")
            return True

        except Exception as e:
            logger.error(f"Error starting document processing: {e}")
            return False

    async def update_processing_results(
        self,
        document_id: str,
        ocr_result: Optional[Dict[str, Any]] = None,
        classification_result: Optional[Dict[str, Any]] = None,
        extraction_result: Optional[Dict[str, Any]] = None,
        priority_result: Optional[Dict[str, Any]] = None,
        summary_result: Optional[Dict[str, Any]] = None,
        extracted_text: Optional[str] = None,
        status: Optional[DocumentStatus] = None,
        error_message: Optional[str] = None
    ) -> bool:
        """
        Update document with processing results.

        Args:
            document_id: Document ID
            ocr_result: OCR processing result
            classification_result: Classification result
            extraction_result: Entity extraction result
            priority_result: Priority scoring result
            summary_result: Summarization result
            extracted_text: Full extracted text
            status: New document status
            error_message: Error message if processing failed

        Returns:
            bool: Success status
        """
        try:
            # Build update data
            update_data = {
                "updated_at": datetime.utcnow().isoformat()
            }

            if ocr_result:
                update_data["ocr_result"] = ocr_result
            if classification_result:
                update_data["classification_result"] = classification_result
                # Update category if classified
                if "category" in classification_result:
                    update_data["category"] = classification_result["category"]
            if extraction_result:
                update_data["extraction_result"] = extraction_result
            if priority_result:
                update_data["priority_result"] = priority_result
            if summary_result:
                update_data["summary_result"] = summary_result
            if extracted_text:
                update_data["extracted_text"] = extracted_text[:10000]  # Limit text length
            if status:
                update_data["status"] = status.value
            if error_message:
                update_data["error_message"] = error_message

            # Update document
            result = self.supabase.table("documents").update(
                update_data
            ).eq("id", document_id).execute()

            if not result.data:
                logger.error(f"Document {document_id} not found for results update")
                return False

            # If processing completed successfully, create document version
            if status == DocumentStatus.PROCESSED and extracted_text:
                await self._create_document_version(
                    document_id, extracted_text, {
                        "ocr_result": ocr_result,
                        "classification_result": classification_result,
                        "extraction_result": extraction_result,
                        "priority_result": priority_result,
                        "summary_result": summary_result
                    }
                )

            logger.info(f"Updated processing results for document {document_id}")
            return True

        except Exception as e:
            logger.error(f"Error updating processing results: {e}")
            return False

    async def _create_document_version(
        self,
        document_id: str,
        content: str,
        processing_results: Dict[str, Any]
    ):
        """Create a document version with extracted content and results."""
        try:
            version_result = self.supabase.table("document_versions").insert({
                "id": str(uuid4()),
                "document_id": document_id,
                "version_number": 1,  # For now, always version 1
                "content": content,
                "content_type": "text/plain",
                "metadata": processing_results,
                "created_at": datetime.utcnow().isoformat()
            }).execute()

            # Update document to point to this version
            if version_result.data:
                version_id = version_result.data[0]["id"]
                self.supabase.table("documents").update({
                    "current_version_id": version_id
                }).eq("id", document_id).execute()

        except Exception as e:
            logger.error(f"Error creating document version: {e}")

    async def get_document(self, document_id: str, user_id: Optional[str] = None) -> Optional[DocumentMetadata]:
        """
        Get document by ID.

        Args:
            document_id: Document ID
            user_id: User ID for access control (optional for admin)

        Returns:
            DocumentMetadata or None if not found
        """
        # Check mock storage first if Supabase unavailable
        if not self.supabase:
            if document_id in self._mock_documents:
                doc_data = self._mock_documents[document_id]
                logger.info(f"Mock: Retrieved document {document_id}")
                return DocumentMetadata(**doc_data)
            return None

        try:
            query = self.supabase.table("documents").select("*").eq("id", document_id)

            # Add user filter if provided (RLS will handle this automatically)
            if user_id:
                query = query.eq("created_by", user_id)

            result = query.execute()

            if not result.data:
                return None

            doc_data = result.data[0]
            return DocumentMetadata(**doc_data)

        except Exception as e:
            logger.error(f"Error getting document {document_id}: {e}")
            return None

    async def list_documents(
        self,
        user_id: Optional[str] = None,
        search_params: Optional[DocumentSearchRequest] = None
    ) -> Tuple[List[DocumentMetadata], int]:
        """
        List documents with filtering and pagination.

        Args:
            user_id: User ID for filtering (optional for admin)
            search_params: Search and filter parameters

        Returns:
            Tuple of (documents, total_count)
        """
        try:
            # Build base query
            query = self.supabase.table("documents").select("*", count="exact")

            # Apply user filter if provided
            if user_id:
                query = query.eq("created_by", user_id)

            # Apply search filters
            if search_params:
                if search_params.category:
                    query = query.eq("category", search_params.category.value)
                if search_params.status:
                    query = query.eq("status", search_params.status.value)
                if search_params.created_by:
                    query = query.eq("created_by", search_params.created_by)
                if search_params.date_from:
                    query = query.gte("created_at", search_params.date_from.isoformat())
                if search_params.date_to:
                    query = query.lte("created_at", search_params.date_to.isoformat())
                if search_params.query:
                    # Simple text search on filename and extracted_text
                    query = query.or_(
                        f"filename.ilike.%{search_params.query}%,"
                        f"extracted_text.ilike.%{search_params.query}%"
                    )

                # Pagination
                offset = (search_params.page - 1) * search_params.page_size
                query = query.range(offset, offset + search_params.page_size - 1)
            else:
                # Default pagination
                query = query.range(0, 19)  # First 20 records

            # Order by creation date (newest first)
            query = query.order("created_at", desc=True)

            result = query.execute()

            documents = [DocumentMetadata(**doc) for doc in result.data or []]
            total_count = result.count or 0

            return documents, total_count

        except Exception as e:
            logger.error(f"Error listing documents: {e}")
            return [], 0

    async def delete_document(self, document_id: str, user_id: Optional[str] = None) -> bool:
        """
        Delete document (soft delete by setting status to ARCHIVED).

        Args:
            document_id: Document ID
            user_id: User ID for access control

        Returns:
            bool: Success status
        """
        try:
            query = self.supabase.table("documents").update({
                "status": DocumentStatus.ARCHIVED.value,
                "updated_at": datetime.utcnow().isoformat()
            }).eq("id", document_id)

            if user_id:
                query = query.eq("created_by", user_id)

            result = query.execute()

            if not result.data:
                return False

            logger.info(f"Archived document {document_id}")
            return True

        except Exception as e:
            logger.error(f"Error archiving document {document_id}: {e}")
            return False

    async def update_processing_results(
        self,
        document_id: str,
        status: DocumentStatus,
        category: Optional[str] = None,
        priority: Optional[int] = None,
        confidence: Optional[float] = None,
        summary: Optional[str] = None,
        extracted_text: Optional[str] = None,
        language: Optional[str] = None,
        error_message: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None
    ) -> bool:
        """
        Update document with processing results.

        Args:
            document_id: Document ID
            status: New processing status
            category: Document category (optional)
            priority: Priority score 1-10 (optional)
            confidence: Classification confidence (optional)
            summary: Document summary (optional)
            extracted_text: OCR extracted text (optional)
            language: Detected language (optional)
            error_message: Error message if failed (optional)
            metadata: Additional processing metadata (optional)

        Returns:
            bool: Success status
        """
        try:
            # Build update data
            update_data = {
                "status": status.value,
                "updated_at": datetime.utcnow().isoformat()
            }

            if category is not None:
                update_data["category"] = category
            if priority is not None:
                update_data["priority"] = priority
            if confidence is not None:
                update_data["confidence"] = confidence
            if summary is not None:
                update_data["summary"] = summary
            if extracted_text is not None:
                update_data["extracted_text"] = extracted_text
            if language is not None:
                update_data["language"] = language
            if error_message is not None:
                update_data["error_message"] = error_message
            if metadata is not None:
                # Merge with existing metadata
                existing_doc = self.supabase.table("documents").select("metadata").eq("id", document_id).execute()
                existing_metadata = existing_doc.data[0].get("metadata", {}) if existing_doc.data else {}
                existing_metadata.update(metadata)
                update_data["metadata"] = existing_metadata

            result = self.supabase.table("documents").update(update_data).eq("id", document_id).execute()

            if not result.data:
                logger.error(f"Document {document_id} not found for processing update")
                return False

            logger.info(f"Updated document {document_id} processing results: {status.value}")
            return True

        except Exception as e:
            logger.error(f"Error updating document processing results: {e}")
            return False

    async def get_processing_stats(self, user_id: Optional[str] = None) -> Dict[str, Any]:
        """
        Get document processing statistics.

        Args:
            user_id: User ID for filtering (optional for admin)

        Returns:
            Dict with statistics
        """
        try:
            # Build base query
            query = self.supabase.table("documents").select("status", count="exact")

            if user_id:
                query = query.eq("created_by", user_id)

            result = query.execute()

            # Count by status
            status_counts = {}
            for doc in result.data or []:
                status = doc["status"]
                status_counts[status] = status_counts.get(status, 0) + 1

            return {
                "total_documents": result.count or 0,
                "by_status": status_counts,
                "processing_rate": status_counts.get("PROCESSED", 0) / max(result.count or 1, 1)
            }

        except Exception as e:
            logger.error(f"Error getting processing stats: {e}")
            return {"total_documents": 0, "by_status": {}, "processing_rate": 0.0}


# Singleton instance
_document_service: Optional[DocumentService] = None

def get_document_service() -> DocumentService:
    """Get document service singleton."""
    global _document_service
    if not _document_service:
        _document_service = DocumentService()
    return _document_service
