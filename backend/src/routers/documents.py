"""
Document management API router.
Handles document upload, download, processing, and metadata operations.
"""

import asyncio
import logging
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any

from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks, Query, File, UploadFile, Form
from fastapi.responses import JSONResponse
import boto3

from ..clients.s3client import make_s3_client, generate_presign_put, generate_presign_get
from ..config.settings import get_settings
from ..schemas.documents import (
    PresignedUploadRequest, PresignedUploadResponse, DocumentUploadedRequest,
    DocumentMetadata, DocumentSearchRequest, DocumentListResponse,
    DocumentProcessingStart, DocumentProcessingStatus, DocumentDownloadResponse,
    DocumentStatus, DocumentUploadResponse, DocumentMetadataResponse,
    DocumentListAPIResponse, DocumentProcessingStatusResponse,
    DocumentDownloadAPIResponse
)
from ..services.document_service import get_document_service, DocumentService

logger = logging.getLogger(__name__)

# Create router
router = APIRouter(prefix="/api/documents", tags=["Documents"])


@router.get("/test")
async def test_endpoint():
    """Simple test endpoint to verify router is working."""
    return {"message": "Document router is working!", "timestamp": datetime.utcnow().isoformat()}

# Dependencies
def get_settings_dep():
    return get_settings()

def get_document_service_dep() -> DocumentService:
    return get_document_service()


@router.post("/presign", response_model=DocumentUploadResponse)
async def generate_presigned_upload_url(
    request: PresignedUploadRequest,
    user_id: str = Query(..., description="User ID for access control"),
    settings=Depends(get_settings_dep)
):
    """
    Generate presigned URL for direct browser-to-S3 upload.

    Temporarily skip database operations to test S3 functionality.
    """
    try:
        # Generate unique document ID
        from uuid import uuid4
        document_id = str(uuid4())

        # Generate S3 key
        file_extension = request.filename.split('.')[-1] if '.' in request.filename else 'bin'
        s3_key = f"documents/{user_id}/{document_id}.{file_extension}"

        # Generate presigned upload URL
        upload_url = generate_presign_put(
            bucket=settings.S3_BUCKET,
            key=s3_key,
            content_type=request.content_type,
            expires_in=900  # 15 minutes
        )

        expires_at = datetime.utcnow() + timedelta(seconds=900)

        response_data = PresignedUploadResponse(
            document_id=document_id,
            upload_url=upload_url,
            s3_key=s3_key,
            expires_at=expires_at,
            max_file_size=request.file_size
        )

        logger.info(f"Generated presigned upload URL for document {document_id}: {request.filename}")

        return DocumentUploadResponse(
            success=True,
            data=response_data,
            message="Presigned upload URL generated successfully (demo mode - no database)"
        )

    except Exception as e:
        logger.error(f"Error generating presigned URL: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to generate presigned URL: {str(e)}")


@router.post("/upload-proxy")
async def proxy_upload_to_s3(
    file: UploadFile = File(...),
    user_id: str = Form(...),
    settings=Depends(get_settings_dep)
):
    """
    Proxy upload endpoint - uploads file to S3 through backend to avoid CORS issues.
    Frontend sends file to this endpoint, backend uploads to S3.
    """
    try:
        # Generate unique document ID
        from uuid import uuid4
        document_id = str(uuid4())

        # Generate S3 key
        file_extension = file.filename.split('.')[-1] if '.' in file.filename else 'bin'
        s3_key = f"documents/{user_id}/{document_id}.{file_extension}"

        # Read file content
        file_content = await file.read()

        # Upload to S3 using boto3 client
        s3_client = make_s3_client()

        s3_client.put_object(
            Bucket=settings.S3_BUCKET,
            Key=s3_key,
            Body=file_content,
            ContentType=file.content_type or 'application/octet-stream'
        )

        logger.info(f"Proxy uploaded document {document_id}: {file.filename} to S3: {s3_key}")

        # Return success with document metadata
        return JSONResponse({
            "success": True,
            "data": {
                "document_id": document_id,
                "filename": file.filename,
                "s3_key": s3_key,
                "file_size": len(file_content),
                "content_type": file.content_type,
                "status": "UPLOADED"
            },
            "message": "File uploaded successfully via proxy"
        })

    except Exception as e:
        logger.error(f"Error in proxy upload: {e}")
        raise HTTPException(status_code=500, detail=f"Proxy upload failed: {str(e)}")


@router.post("/{document_id}/uploaded")
async def document_uploaded_callback(
    document_id: str,
    request: DocumentUploadedRequest,
    user_id: str = Query(..., description="User ID for access control")
):
    """
    Temporary callback after successful file upload to S3.
    Works without database operations for demo.
    """
    try:
        logger.info(f"Demo: Document {document_id} uploaded successfully")
        logger.info(f"Demo: S3 key: {request.s3_key}, Size: {request.file_size}")

        # Simulate proper workflow: UPLOADED → PROCESSING
        logger.info(f"Demo: Setting document {document_id} status to PROCESSING")

        # Return success with processing status
        return JSONResponse({
            "success": True,
            "document_id": document_id,
            "status": "PROCESSING",
            "message": "Upload confirmed, document processing started",
            "processing_info": {
                "started_at": datetime.utcnow().isoformat(),
                "estimated_completion": (datetime.utcnow() + timedelta(minutes=2)).isoformat(),
                "steps": ["OCR", "Classification", "Extraction", "Priority Analysis"],
                "current_step": "OCR"
            }
        })

    except Exception as e:
        logger.error(f"Error in upload callback: {e}")
        raise HTTPException(status_code=500, detail=f"Upload callback failed: {str(e)}")


@router.get("/{document_id}")
async def get_document_metadata(
    document_id: str,
    user_id: str = Query(..., description="User ID for access control")
):
    """
    Temporary endpoint to get document metadata.
    Returns mock data for demo purposes.
    """
    try:
        logger.info(f"Demo: Getting document metadata for {document_id}")

        # Return mock document data
        mock_document = {
            "id": document_id,
            "filename": f"document-{document_id[:8]}.pdf",
            "content_type": "application/pdf",
            "file_size": 1024000,
            "status": "PROCESSED",
            "category": "ENGINEERING",
            "created_by": user_id,
            "created_at": datetime.utcnow().isoformat(),
            "updated_at": datetime.utcnow().isoformat(),
            "extracted_text": "Mock extracted text from processed document.",
            "classification_result": {
                "category": "ENGINEERING",
                "confidence": 0.95,
                "language": "English"
            },
            "extraction_result": {
                "entities": ["Mock Entity 1", "Mock Entity 2"],
                "key_info": {
                    "Document Type": "Technical Report",
                    "Department": "Engineering",
                    "Priority": "Medium"
                }
            },
            "priority_result": {
                "priority_score": 7,
                "priority_level": "MEDIUM"
            },
            "summary_result": {
                "summary": "Mock summary of the processed document.",
                "action_items": ["Review document", "File appropriately"]
            }
        }

        return JSONResponse({
            "success": True,
            "data": mock_document,
            "message": "Document metadata retrieved successfully (demo mode)"
        })

    except Exception as e:
        logger.error(f"Error getting document metadata: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to get document: {str(e)}")


@router.get("/{document_id}/download")
async def get_document_download_url(
    document_id: str,
    user_id: str = Query(..., description="User ID for access control"),
    settings=Depends(get_settings_dep)
):
    """
    Generate presigned download URL for secure file access.
    Alternative to making bucket publicly accessible.
    """
    try:
        # In a real implementation, verify user has access to this document
        # For demo, we'll generate download URL based on document ID

        # Construct S3 key (assuming it follows our pattern)
        # In real implementation, get this from database
        s3_key = f"documents/{user_id}/{document_id}"

        # Try to find the actual file by checking common extensions
        s3_client = make_s3_client()
        actual_s3_key = None

        # Common extensions to try
        extensions = ['pdf', 'docx', 'doc', 'txt', 'png', 'jpg', 'jpeg']

        for ext in extensions:
            test_key = f"{s3_key}.{ext}"
            try:
                # Check if object exists
                s3_client.head_object(Bucket=settings.S3_BUCKET, Key=test_key)
                actual_s3_key = test_key
                break
            except:
                continue

        if not actual_s3_key:
            raise HTTPException(status_code=404, detail="File not found in S3")

        # Generate presigned download URL
        download_url = generate_presign_get(
            bucket=settings.S3_BUCKET,
            key=actual_s3_key,
            expires_in=3600  # 1 hour
        )

        expires_at = datetime.utcnow() + timedelta(seconds=3600)

        logger.info(f"Generated secure download URL for document {document_id}: {actual_s3_key}")

        return JSONResponse({
            "success": True,
            "data": {
                "document_id": document_id,
                "download_url": download_url,
                "s3_key": actual_s3_key,
                "expires_at": expires_at.isoformat(),
                "secure": True
            },
            "message": "Secure download URL generated successfully"
        })

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error generating download URL: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to generate download URL: {str(e)}")

    except Exception as e:
        logger.error(f"Error generating presigned URL: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{document_id}/uploaded")
async def document_uploaded_callback(
    document_id: str,
    request: DocumentUploadedRequest,
    background_tasks: BackgroundTasks,
    user_id: str = Query(..., description="User ID for access control"),
    doc_service: DocumentService = Depends(get_document_service_dep)
):
    """
    Callback after successful file upload to S3.

    Flow:
    1. Verify document belongs to user
    2. Update document status to UPLOADED
    3. Start background processing
    4. Return success immediately
    """
    try:
        # Verify document exists and belongs to user
        document = await doc_service.get_document(document_id, user_id)
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")

        if document.status != DocumentStatus.PENDING:
            raise HTTPException(
                status_code=400,
                detail=f"Document not in PENDING status (current: {document.status})"
            )

        # Update document as uploaded
        success = await doc_service.update_document_uploaded(
            document_id=document_id,
            s3_key=request.s3_key,
            actual_file_size=request.file_size,
            etag=request.etag
        )

        if not success:
            raise HTTPException(status_code=500, detail="Failed to update document status")

        # Start processing in background
        background_tasks.add_task(start_document_processing, document_id, doc_service)

        logger.info(f"Document {document_id} uploaded successfully, processing started")

        return JSONResponse({
            "success": True,
            "document_id": document_id,
            "status": DocumentStatus.UPLOADED.value,
            "message": "Upload confirmed, processing started"
        })

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in upload callback: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{document_id}", response_model=DocumentMetadataResponse)
async def get_document_metadata(
    document_id: str,
    user_id: str = Query(..., description="User ID for access control"),
    doc_service: DocumentService = Depends(get_document_service_dep)
):
    """Get document metadata and processing status."""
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
    """List user's documents with filtering and pagination."""
    try:
        # Build search params
        search_params = DocumentSearchRequest(
            query=query,
            category=category,
            status=status,
            page=page,
            page_size=page_size
        )

        documents, total_count = await doc_service.list_documents(
            user_id=user_id,
            search_params=search_params
        )

        has_more = (page * page_size) < total_count

        response_data = DocumentListResponse(
            documents=documents,
            total=total_count,
            page=page,
            page_size=page_size,
            has_more=has_more
        )

        return DocumentListAPIResponse(
            success=True,
            data=response_data,
            message=f"Retrieved {len(documents)} documents"
        )

    except Exception as e:
        logger.error(f"Error listing documents: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{document_id}/download", response_model=DocumentDownloadAPIResponse)
async def get_download_url(
    document_id: str,
    user_id: str = Query(..., description="User ID for access control"),
    settings=Depends(get_settings_dep),
    doc_service: DocumentService = Depends(get_document_service_dep)
):
    """Generate presigned URL for downloading document from S3."""
    try:
        # Verify document exists and belongs to user
        document = await doc_service.get_document(document_id, user_id)
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")

        if not document.s3_key:
            raise HTTPException(status_code=400, detail="Document not uploaded yet")

        # Generate presigned download URL
        download_url = generate_presign_get(
            bucket=settings.S3_BUCKET,
            key=document.s3_key,
            expires_in=3600  # 1 hour
        )

        expires_at = datetime.utcnow() + timedelta(seconds=3600)

        response_data = DocumentDownloadResponse(
            download_url=download_url,
            expires_at=expires_at,
            filename=document.filename,
            content_type=document.content_type,
            file_size=document.file_size
        )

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


@router.post("/{document_id}/process")
async def start_processing(
    document_id: str,
    request: DocumentProcessingStart,
    background_tasks: BackgroundTasks,
    user_id: str = Query(..., description="User ID for access control"),
    doc_service: DocumentService = Depends(get_document_service_dep)
):
    """Manually start or restart document processing."""
    try:
        # Verify document exists and belongs to user
        document = await doc_service.get_document(document_id, user_id)
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")

        if document.status == DocumentStatus.PENDING:
            raise HTTPException(status_code=400, detail="Document not uploaded yet")

        if document.status == DocumentStatus.PROCESSING and not request.force_reprocess:
            raise HTTPException(status_code=400, detail="Document already processing")

        # Start processing
        background_tasks.add_task(start_document_processing, document_id, doc_service, request)

        return JSONResponse({
            "success": True,
            "document_id": document_id,
            "message": "Processing started" + (" (forced)" if request.force_reprocess else "")
        })

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error starting processing: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{document_id}")
async def delete_document(
    document_id: str,
    user_id: str = Query(..., description="User ID for access control"),
    doc_service: DocumentService = Depends(get_document_service_dep)
):
    """Delete (archive) a document."""
    try:
        success = await doc_service.delete_document(document_id, user_id)
        if not success:
            raise HTTPException(status_code=404, detail="Document not found")

        return JSONResponse({
            "success": True,
            "document_id": document_id,
            "message": "Document archived successfully"
        })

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
    """Get document processing statistics for user."""
    try:
        stats = await doc_service.get_processing_stats(user_id)

        return JSONResponse({
            "success": True,
            "data": stats,
            "message": "Processing statistics retrieved"
        })

    except Exception as e:
        logger.error(f"Error getting processing stats: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# Background task functions
async def start_document_processing(
    document_id: str,
    doc_service: DocumentService,
    processing_config: Optional[DocumentProcessingStart] = None
):
    """
    Background task to process uploaded document through AI pipeline.

    Flow:
    1. Update status to PROCESSING
    2. Download file from S3
    3. Run OCR (if needed)
    4. Run classification, extraction, priority, summary
    5. Update database with results
    6. Update status to PROCESSED or FAILED
    """
    try:
        logger.info(f"🔄 Starting background processing for document {document_id}")

        # Mark as processing
        success = await doc_service.start_processing(document_id)
        if not success:
            logger.error(f"❌ Failed to mark document {document_id} as processing")
            return

        # Get document details
        document = await doc_service.get_document(document_id)
        if not document or not document.s3_key:
            logger.error(f"❌ Document {document_id} not found or missing S3 key")
            await doc_service.update_processing_results(
                document_id, status=DocumentStatus.FAILED,
                error_message="Document not found or not uploaded"
            )
            return

        logger.info(f"📄 Processing document: {document.filename} ({document.content_type})")

        # Here we would download from S3 and process through AI pipeline
        # For now, simulate processing
        await asyncio.sleep(2)  # Simulate processing time

        # Update as completed (this is a placeholder)
        await doc_service.update_processing_results(
            document_id=document_id,
            status=DocumentStatus.PROCESSED,
            extracted_text="[Simulated extracted text]",
            classification_result={"category": "ENGINEERING", "confidence": 0.95},
            extraction_result={"entities": [], "key_info": {}},
            priority_result={"priority_score": 5, "priority_level": "MEDIUM"},
            summary_result={"summary": "Document processed successfully", "action_items": []}
        )

        logger.info(f"✅ Completed processing for document {document_id}")

    except Exception as e:
        logger.error(f"❌ Error processing document {document_id}: {e}")
        await doc_service.update_processing_results(
            document_id, status=DocumentStatus.FAILED,
            error_message=str(e)
        )
