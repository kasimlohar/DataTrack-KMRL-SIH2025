"""
Document management API router.
Handles document upload, download, processing, and metadata operations.
Cleaned up version - only essential routes aligned with PRD.md
"""

import asyncio
import logging
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Depends, Query, File, UploadFile, Form
from fastapi.responses import JSONResponse

from ..clients.s3client import make_s3_client, generate_presign_get
from ..config.settings import get_settings
from ..schemas.documents import (
    DocumentMetadata, DocumentStatus, DocumentMetadataResponse,
    DocumentListAPIResponse, DocumentDownloadAPIResponse
)
from ..services.document_service import get_document_service, DocumentService
from ..services.document_processor import process_document_pipeline

logger = logging.getLogger(__name__)

# Create router
router = APIRouter(prefix="/api/documents", tags=["Documents"])


# Dependencies
def get_settings_dep():
    return get_settings()


def get_document_service_dep() -> DocumentService:
    return get_document_service()


# ============================================================================
# ESSENTIAL ROUTES - Aligned with PRD.md
# ============================================================================

@router.post("/upload", response_model=DocumentMetadataResponse)
async def upload_document(
    file: UploadFile = File(..., description="Document file to upload"),
    user_id: str = Form(..., description="User ID performing the upload"),
    metadata: Optional[str] = Form(None, description="JSON string of additional metadata"),
    settings=Depends(get_settings_dep),
    doc_service: DocumentService = Depends(get_document_service_dep)
):
    """
    Direct document upload endpoint - handles file upload, S3 storage, and triggers processing.

    Flow:
    1. Receive file from frontend
    2. Upload directly to S3
    3. Create document record in DB with S3 key
    4. Trigger async AI processing pipeline
    5. Return document metadata

    This is the main upload endpoint replacing the complex presign → callback flow.
    """
    try:
        logger.info(f"📤 Direct upload started: {file.filename} (user: {user_id})")

        # Validate file
        if not file.filename:
            raise HTTPException(status_code=400, detail="Filename is required")

        # Read file content
        file_content = await file.read()
        file_size = len(file_content)
        content_type = file.content_type or "application/octet-stream"

        logger.info(f"📁 File details: {file.filename}, {content_type}, {file_size} bytes")

        # Parse metadata if provided
        parsed_metadata = {}
        if metadata:
            import json
            try:
                parsed_metadata = json.loads(metadata)
            except json.JSONDecodeError:
                logger.warning(f"Failed to parse metadata JSON: {metadata}")

        # Generate document ID and S3 key
        document_id = str(uuid4())
        file_extension = file.filename.split('.')[-1] if '.' in file.filename else 'bin'
        timestamp = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
        safe_filename = file.filename.replace(" ", "_")
        s3_key = f"documents/{user_id}/{document_id}/{timestamp}_{safe_filename}"

        logger.info(f"📦 S3 key: {s3_key}")

        # Upload to S3
        s3_client = make_s3_client()

        try:
            s3_client.put_object(
                Bucket=settings.S3_BUCKET,
                Key=s3_key,
                Body=file_content,
                ContentType=content_type
            )
            logger.info(f"✅ Uploaded to S3: {s3_key}")
        except Exception as s3_error:
            logger.error(f"❌ S3 upload failed: {s3_error}")
            raise HTTPException(
                status_code=500,
                detail=f"Failed to upload to S3: {str(s3_error)}"
            )

        # Create document record in database
        try:
            db_document_id = await doc_service.create_document(
                filename=file.filename,
                content_type=content_type,
                file_size=file_size,
                created_by=user_id,
                s3_key=s3_key,
                category=parsed_metadata.get('category'),
                metadata=parsed_metadata
            )
            logger.info(f"✅ Created document record: {db_document_id}")
        except Exception as db_error:
            logger.error(f"❌ Database creation failed: {db_error}")
            # Try to cleanup S3 file
            try:
                s3_client.delete_object(Bucket=settings.S3_BUCKET, Key=s3_key)
            except:
                pass
            raise HTTPException(
                status_code=500,
                detail=f"Failed to create document record: {str(db_error)}"
            )

        # Trigger async processing (fire and forget)
        asyncio.create_task(
            process_document_pipeline(
                document_id=db_document_id,
                s3_key=s3_key,
                user_id=user_id,
                doc_service=doc_service
            )
        )
        logger.info(f"🚀 Triggered async processing for document {db_document_id}")

        # Fetch document metadata
        document = await doc_service.get_document(db_document_id, user_id)

        if not document:
            raise HTTPException(status_code=404, detail="Document not found after creation")

        logger.info(f"✅ Direct upload completed successfully: {db_document_id}")

        return DocumentMetadataResponse(
            success=True,
            data=document,
            message="Document uploaded and processing started"
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Direct upload failed: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Upload failed: {str(e)}"
        )


@router.get("", response_model=DocumentListAPIResponse)
async def list_documents(
    user_id: str = Query(..., description="User ID for access control"),
    category: Optional[str] = Query(None, description="Filter by category"),
    status: Optional[str] = Query(None, description="Filter by status"),
    query: Optional[str] = Query(None, description="Search query"),
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(20, ge=1, le=100, description="Results per page"),
    doc_service: DocumentService = Depends(get_document_service_dep)
):
    """
    List user's documents with filtering and pagination.

    Filters:
    - category: Document category (ENGINEERING, HR, FINANCE, etc.)
    - status: Processing status (PENDING, PROCESSING, COMPLETED, FAILED)
    - query: Search in filename and content
    """
    try:
        # Build search params
        from ..schemas.documents import DocumentSearchRequest

        search_params = DocumentSearchRequest(
            user_id=user_id,
            category=category,
            status=status,
            query=query,
            page=page,
            page_size=page_size
        )

        result = await doc_service.list_documents(search_params)

        return DocumentListAPIResponse(
            success=True,
            data=result,
            message=f"Found {result.total} documents"
        )

    except Exception as e:
        logger.error(f"Error listing documents: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{document_id}", response_model=DocumentMetadataResponse)
async def get_document_metadata(
    document_id: str,
    user_id: str = Query(..., description="User ID for access control"),
    doc_service: DocumentService = Depends(get_document_service_dep)
):
    """
    Get document metadata and processing status.

    Returns:
    - Document details (filename, size, status, etc.)
    - Processing results (classification, extraction, priority, summary)
    - Timestamps and metadata
    """
    try:
        document = await doc_service.get_document(document_id, user_id)
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")

        return DocumentMetadataResponse(
            success=True,
            data=document,
            message="Document metadata retrieved successfully"
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting document metadata: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{document_id}/download", response_model=DocumentDownloadAPIResponse)
async def get_download_url(
    document_id: str,
    user_id: str = Query(..., description="User ID for access control"),
    settings=Depends(get_settings_dep),
    doc_service: DocumentService = Depends(get_document_service_dep)
):
    """
    Generate presigned URL for downloading document from S3.

    Returns a secure, time-limited URL (valid for 1 hour) to download the document.
    This avoids making the S3 bucket publicly accessible.
    """
    try:
        # Verify document exists and user has access
        document = await doc_service.get_document(document_id, user_id)
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")

        if not document.s3_key:
            raise HTTPException(status_code=400, detail="Document has no S3 key")

        # Generate presigned download URL
        s3_client = make_s3_client()
        download_url = generate_presign_get(
            s3_client=s3_client,
            bucket=settings.S3_BUCKET,
            key=document.s3_key,
            expires_in=3600  # 1 hour
        )

        expires_at = datetime.utcnow() + timedelta(seconds=3600)

        from ..schemas.documents import DocumentDownloadResponse

        response_data = DocumentDownloadResponse(
            document_id=document_id,
            download_url=download_url,
            filename=document.filename,
            content_type=document.content_type,
            file_size=document.file_size,
            expires_at=expires_at
        )

        logger.info(f"Generated download URL for document {document_id}")

        return DocumentDownloadAPIResponse(
            success=True,
            data=response_data,
            message="Download URL generated successfully"
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error generating download URL: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{document_id}")
async def delete_document(
    document_id: str,
    user_id: str = Query(..., description="User ID for access control"),
    doc_service: DocumentService = Depends(get_document_service_dep)
):
    """
    Delete (archive) a document.

    This marks the document as deleted in the database and optionally removes it from S3.
    """
    try:
        success = await doc_service.delete_document(document_id, user_id)

        if not success:
            raise HTTPException(status_code=404, detail="Document not found or already deleted")

        return {
            "success": True,
            "message": "Document deleted successfully"
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting document: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stats/processing")
async def get_processing_stats(
    user_id: str = Query(..., description="User ID for access control"),
    doc_service: DocumentService = Depends(get_document_service_dep)
):
    """
    Get document processing statistics for user.

    Returns:
    - Total documents
    - Documents by status (pending, processing, completed, failed)
    - Documents by category
    - Recent activity
    """
    try:
        stats = await doc_service.get_user_stats(user_id)

        return {
            "success": True,
            "data": stats,
            "message": "Statistics retrieved successfully"
        }

    except Exception as e:
        logger.error(f"Error getting processing stats: {e}")
        raise HTTPException(status_code=500, detail=str(e))
