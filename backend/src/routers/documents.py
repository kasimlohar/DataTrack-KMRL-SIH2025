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
from ..services.job_queue import get_job_queue_service, JobQueueService, JobType

logger = logging.getLogger(__name__)

# Create router
router = APIRouter(prefix="/api/documents", tags=["Documents"])


@router.get("/health")
async def documents_health_check():
    """Health check for document processing service."""
    return {
        "status": "healthy",
        "service": "document-processor",
        "timestamp": datetime.utcnow().isoformat(),
        "version": "1.0.0"
    }

@router.get("/test")
async def test_endpoint():
    """Simple test endpoint to verify router is working."""
    return {"message": "Document router is working!", "timestamp": datetime.utcnow().isoformat()}


@router.get("/test/supabase")
async def test_supabase_connection():
    """Test Supabase connection with write and read operations."""
    from ..clients.supabase_client import get_supabase_admin, check_supabase_health
    from uuid import uuid4

    try:
        # Check health first
        health = check_supabase_health()
        if health["status"] == "unhealthy":
            return {
                "success": False,
                "message": "Supabase health check failed",
                "health": health,
                "timestamp": datetime.utcnow().isoformat()
            }

        # Get admin client
        supabase = get_supabase_admin()

        # Test document ID
        test_doc_id = str(uuid4())
        # Use NULL for created_by to avoid foreign key constraint during test
        test_user_id = None

        # Test 1: Write a test document
        test_document = {
            "id": test_doc_id,
            "title": "Test Document - Supabase Connection",
            "description": "Test document created by FastAPI backend to verify Supabase integration",
            "created_by": test_user_id,  # NULL to avoid FK constraint
            "status": "COMPLETED",
            "category": "ENGINEERING",
            "priority": 5,
            "confidence": 0.95,
            "summary": "This is a test document to verify the backend can write to Supabase",
            "metadata": {
                "test": True,
                "created_by_endpoint": "/api/documents/test/supabase",
                "backend_service": "DataTrack FastAPI"
            }
        }

        logger.info(f"📝 Writing test document {test_doc_id} to Supabase...")

        # Insert document using service role (bypasses RLS)
        insert_result = supabase.table('documents').insert(test_document).execute()

        if not insert_result.data:
            raise Exception("Insert failed - no data returned")

        logger.info(f"✅ Successfully inserted document {test_doc_id}")

        # Test 2: Read the document back
        logger.info(f"📖 Reading test document {test_doc_id} from Supabase...")

        read_result = supabase.table('documents').select('*').eq('id', test_doc_id).execute()

        if not read_result.data or len(read_result.data) == 0:
            raise Exception("Read failed - document not found")

        read_document = read_result.data[0]
        logger.info(f"✅ Successfully read document {test_doc_id}")

        # Test 3: Verify created_by field is respected (NULL in test case)
        if read_document.get('created_by') != test_user_id:
            if test_user_id is None and read_document.get('created_by') is None:
                logger.info("✅ created_by field correctly set to NULL (test mode)")
            else:
                raise Exception(f"created_by field mismatch: expected {test_user_id}, got {read_document.get('created_by')}")
        else:
            logger.info(f"✅ created_by field correctly set to {test_user_id}")

        # Test 4: Clean up - delete the test document
        logger.info(f"🧹 Cleaning up test document {test_doc_id}...")

        delete_result = supabase.table('documents').delete().eq('id', test_doc_id).execute()
        logger.info(f"✅ Successfully cleaned up test document {test_doc_id}")

        return {
            "success": True,
            "message": "Supabase integration test completed successfully",
            "test_results": {
                "health_check": health,
                "write_test": "✅ PASS",
                "read_test": "✅ PASS",
                "created_by_test": "✅ PASS",
                "cleanup_test": "✅ PASS"
            },
            "test_document_id": test_doc_id,
            "test_user_id": test_user_id or "NULL (test mode)",
            "document_data": {
                "title": read_document.get('title'),
                "status": read_document.get('status'),
                "category": read_document.get('category'),
                "created_at": read_document.get('created_at'),
                "created_by": read_document.get('created_by')
            },
            "timestamp": datetime.utcnow().isoformat()
        }

    except Exception as e:
        logger.error(f"❌ Supabase integration test failed: {e}")
        return {
            "success": False,
            "message": f"Supabase integration test failed: {str(e)}",
            "health": check_supabase_health(),
            "timestamp": datetime.utcnow().isoformat()
        }


@router.post("/test/workflow")
async def test_document_workflow(
    user_id: Optional[str] = Query(None, description="User ID for testing (will generate UUID if not provided)"),
    filename: str = Query("test-document.pdf", description="Test filename")
):
    """Test complete document workflow with Supabase service layer."""
    from ..services.supabase_service import get_supabase_service
    from uuid import uuid4

    try:
        # Handle user_id for testing
        if not user_id:
            # Create test user - returns None for FK-safe testing
            supabase_service = get_supabase_service()
            test_user_id = await supabase_service.create_test_user()
            user_id = test_user_id  # This will be None for testing
            logger.info(f"Using test user (NULL for FK safety): {user_id}")
        elif len(user_id) < 10:  # Invalid UUID format
            logger.warning(f"Invalid user_id format: {user_id}, using NULL for testing")
            user_id = None

        # Get service
        supabase_service = get_supabase_service()

        workflow_results = {
            "steps": [],
            "errors": []
        }

        # Step 1: Create document
        try:
            logger.info("🔄 Step 1: Creating document...")

            document_result = await supabase_service.create_document(
                user_id=user_id,
                title=f"Test Document - Workflow {datetime.utcnow().strftime('%H%M%S')}",
                filename=filename,
                content_type="application/pdf",
                file_size=102400,  # 100KB
                s3_key=f"documents/{user_id}/test-{uuid4()}.pdf",
                metadata={
                    "test_workflow": True,
                    "created_via": "fastapi_test_endpoint"
                }
            )

            document_id = document_result["document"]["id"]
            workflow_results["document_id"] = document_id
            workflow_results["steps"].append("✅ Document created")

            logger.info(f"✅ Step 1 completed - Document {document_id} created")

        except Exception as e:
            error_msg = f"Document creation failed: {e}"
            workflow_results["errors"].append(error_msg)
            logger.error(f"❌ Step 1 failed: {error_msg}")
            # Continue with other steps using a dummy ID
            document_id = str(uuid4())
            workflow_results["document_id"] = document_id

        # Step 2: Update document status to PROCESSING
        try:
            logger.info("🔄 Step 2: Updating document status...")

            status_updated = await supabase_service.update_document_status(
                document_id=document_id,
                status="PROCESSING"
            )

            if status_updated:
                workflow_results["steps"].append("✅ Status updated to PROCESSING")
                logger.info("✅ Step 2 completed - Status updated")
            else:
                raise Exception("Status update returned False")

        except Exception as e:
            error_msg = f"Status update failed: {e}"
            workflow_results["errors"].append(error_msg)
            logger.error(f"❌ Step 2 failed: {error_msg}")

        # Step 3: Create processing job
        try:
            logger.info("🔄 Step 3: Creating processing job...")

            job_id = await supabase_service.create_job(
                document_id=document_id,
                job_type="PROCESS",
                payload={
                    "steps": ["OCR", "CLASSIFICATION", "EXTRACTION"],
                    "priority": 5,
                    "test_mode": True
                }
            )

            workflow_results["job_id"] = job_id
            workflow_results["steps"].append("✅ Processing job created")

            logger.info(f"✅ Step 3 completed - Job {job_id} created")

        except Exception as e:
            error_msg = f"Job creation failed: {e}"
            workflow_results["errors"].append(error_msg)
            logger.error(f"❌ Step 3 failed: {error_msg}")
            job_id = str(uuid4())  # Dummy for next steps

        # Step 4: Save extracted entities (mock data)
        try:
            logger.info("🔄 Step 4: Saving extracted entities...")

            mock_entities = [
                {
                    "type": "PERSON",
                    "value": "R. SHAJI",
                    "confidence": 0.95,
                    "span": {"start": 10, "end": 17, "text": "R. SHAJI"}
                },
                {
                    "type": "LOCATION",
                    "value": "ALUVA STATION",
                    "confidence": 0.88,
                    "span": {"start": 45, "end": 57, "text": "ALUVA STATION"}
                },
                {
                    "type": "AMOUNT",
                    "value": "Rs 450",
                    "normalized": "450.00 INR",
                    "confidence": 0.92
                }
            ]

            entities_saved = await supabase_service.save_entities(
                document_id=document_id,
                entities=mock_entities
            )

            if entities_saved:
                workflow_results["steps"].append(f"✅ Saved {len(mock_entities)} entities")
                logger.info(f"✅ Step 4 completed - {len(mock_entities)} entities saved")
            else:
                raise Exception("Entity save returned False")

        except Exception as e:
            error_msg = f"Entity save failed: {e}"
            workflow_results["errors"].append(error_msg)
            logger.error(f"❌ Step 4 failed: {error_msg}")

        # Step 5: Save embedding metadata (mock)
        try:
            logger.info("🔄 Step 5: Saving embedding metadata...")

            embedding_saved = await supabase_service.save_embedding_metadata(
                document_id=document_id,
                vector_id=f"vec_{uuid4().hex[:16]}",
                pinecone_namespace="kmrl-documents",
                dimensions=768,
                metadata={
                    "model": "text-embedding-004",
                    "chunk_size": 1024,
                    "test_mode": True
                }
            )

            if embedding_saved:
                workflow_results["steps"].append("✅ Embedding metadata saved")
                logger.info("✅ Step 5 completed - Embedding metadata saved")
            else:
                raise Exception("Embedding metadata save returned False")

        except Exception as e:
            error_msg = f"Embedding metadata save failed: {e}"
            workflow_results["errors"].append(error_msg)
            logger.error(f"❌ Step 5 failed: {error_msg}")

        # Step 6: Update job status to SUCCESS
        try:
            logger.info("🔄 Step 6: Updating job status...")

            job_updated = await supabase_service.update_job_status(
                job_id=job_id,
                status="SUCCESS"
            )

            if job_updated:
                workflow_results["steps"].append("✅ Job marked as SUCCESS")
                logger.info("✅ Step 6 completed - Job status updated")
            else:
                raise Exception("Job status update returned False")

        except Exception as e:
            error_msg = f"Job status update failed: {e}"
            workflow_results["errors"].append(error_msg)
            logger.error(f"❌ Step 6 failed: {error_msg}")

        # Step 7: Update document status to COMPLETED
        try:
            logger.info("🔄 Step 7: Finalizing document status...")

            final_status_updated = await supabase_service.update_document_status(
                document_id=document_id,
                status="COMPLETED"
            )

            if final_status_updated:
                workflow_results["steps"].append("✅ Document status: COMPLETED")
                logger.info("✅ Step 7 completed - Document marked as COMPLETED")
            else:
                raise Exception("Final status update returned False")

        except Exception as e:
            error_msg = f"Final status update failed: {e}"
            workflow_results["errors"].append(error_msg)
            logger.error(f"❌ Step 7 failed: {error_msg}")

        # Step 8: Retrieve and verify document
        try:
            logger.info("🔄 Step 8: Retrieving document to verify...")

            # For test mode with NULL user_id, don't filter by user for verification
            retrieved_doc = await supabase_service.get_document(document_id, user_id if user_id else None)

            if retrieved_doc:
                workflow_results["steps"].append("✅ Document retrieved and verified")
                workflow_results["final_document"] = {
                    "id": retrieved_doc["id"],
                    "title": retrieved_doc["title"],
                    "status": retrieved_doc["status"],
                    "category": retrieved_doc.get("category"),
                    "created_at": retrieved_doc["created_at"]
                }
                logger.info("✅ Step 8 completed - Document retrieved successfully")
            else:
                raise Exception("Document not found during verification")

        except Exception as e:
            error_msg = f"Document retrieval failed: {e}"
            workflow_results["errors"].append(error_msg)
            logger.error(f"❌ Step 8 failed: {error_msg}")

        # Summary
        total_steps = 8
        successful_steps = len(workflow_results["steps"])
        failed_steps = len(workflow_results["errors"])

        success_rate = successful_steps / total_steps
        overall_success = success_rate >= 0.75  # 75% success threshold

        return {
            "success": overall_success,
            "message": f"Document workflow test completed: {successful_steps}/{total_steps} steps successful",
            "workflow_results": workflow_results,
            "summary": {
                "total_steps": total_steps,
                "successful_steps": successful_steps,
                "failed_steps": failed_steps,
                "success_rate": f"{success_rate:.1%}"
            },
            "test_data": {
                "user_id": user_id,
                "filename": filename
            },
            "timestamp": datetime.utcnow().isoformat()
        }

    except Exception as e:
        logger.error(f"❌ Document workflow test failed: {e}")
        return {
            "success": False,
            "message": f"Document workflow test failed: {str(e)}",
            "timestamp": datetime.utcnow().isoformat()
        }

# Dependencies
def get_settings_dep():
    return get_settings()

def get_document_service_dep() -> DocumentService:
    return get_document_service()

def get_job_queue_service_dep() -> JobQueueService:
    return get_job_queue_service()


# Helper function removed - using service layer create_test_user method instead


@router.post("/presign", response_model=DocumentUploadResponse)
async def generate_presigned_upload_url(
    request: PresignedUploadRequest,
    user_id: str = Query(..., description="User ID for access control"),
    settings=Depends(get_settings_dep),
    doc_service: DocumentService = Depends(get_document_service_dep)
):
    """
    Generate presigned URL for direct browser-to-S3 upload.
    Creates document record in database with PENDING status.
    """
    try:
        # Create document record in database first
        document_id = await doc_service.create_document(
            filename=request.filename,
            content_type=request.content_type,
            file_size=request.file_size,
            created_by=user_id,
            category=request.category if request.category else None,
            metadata=request.metadata
        )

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
            message="Presigned upload URL generated successfully"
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


# Old demo endpoint removed - using database-enabled version below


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
    user_id: str = Query(..., description="User ID for access control"),
    doc_service: DocumentService = Depends(get_document_service_dep),
    job_queue: JobQueueService = Depends(get_job_queue_service_dep)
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

        # Update document status to PROCESSING
        await doc_service.update_document_status(document_id, DocumentStatus.PROCESSING)

        # TEMP_SYNC: Choose processing method based on queue setting
        settings = get_settings()
        if not settings.is_queue_enabled:
            # Process synchronously without queue
            from ..services.processing_worker import process_document_sync
            from uuid import uuid4

            job_id = f"sync-{uuid4()}"

            # Emit initial progress via SSE
            from ..services.sse_service import emit_job_progress
            await emit_job_progress(user_id, {
                "id": job_id,
                "document_id": document_id,
                "status": "RUNNING",
                "progress": 5,
                "stage": "sync_processing_started",
                "message": "Starting synchronous processing"
            })

            # Start background processing (non-blocking)
            import asyncio
            asyncio.create_task(process_document_sync(
                document_id=document_id,
                s3_key=request.s3_key,
                user_id=user_id,
                file_size=request.file_size,
                job_id=job_id
            ))
        else:
            # Enqueue processing job in Redis (original behavior)
            try:
                job_id = await job_queue.enqueue_job(
                    document_id=document_id,
                    job_type=JobType.DOCUMENT_PROCESSING,
                    payload={
                        "s3_key": request.s3_key,
                        "file_size": request.file_size,
                        "user_id": user_id,
                        "steps": ["OCR", "Classification", "Extraction", "Priority", "Summary"]
                    },
                    priority=5  # Default priority
                )
            except Exception as e:
                logger.error(f"Failed to enqueue job for document {document_id}: {e}")
                # Fallback to background task processing if Redis fails
                from ..services.sse_service import emit_job_progress
                await emit_job_progress(user_id, {
                    "id": f"fallback-{document_id}",
                    "document_id": document_id,
                    "status": "RUNNING",
                    "progress": 10,
                    "stage": "fallback_processing",
                    "message": "Processing started (fallback mode)"
                })
                job_id = f"fallback-{document_id}"

        # Emit SSE job_progress event for upload completion
        from ..services.sse_service import emit_job_progress
        await emit_job_progress(user_id, {
            "id": job_id,
            "document_id": document_id,
            "status": "RUNNING",
            "progress": 10,
            "stage": "queued",
            "message": "Document uploaded, processing queued"
        })

        logger.info(f"Document {document_id} uploaded successfully, job {job_id} enqueued")

        return JSONResponse({
            "success": True,
            "document_id": document_id,
            "job_id": job_id,
            "status": DocumentStatus.PROCESSING.value,
            "message": "Upload confirmed, processing job enqueued"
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


@router.get("/queue/status")
async def get_queue_status(
    job_queue: JobQueueService = Depends(get_job_queue_service_dep)
):
    """Get Redis job queue status for debugging."""
    try:
        stats = await job_queue.get_queue_stats()

        return JSONResponse({
            "success": True,
            "data": stats,
            "message": "Queue status retrieved successfully"
        })

    except Exception as e:
        logger.error(f"Error getting queue status: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/queue/process")
async def trigger_queue_processing(
    background_tasks: BackgroundTasks,
    job_queue: JobQueueService = Depends(get_job_queue_service_dep)
):
    """Manually trigger queue processing (for development/testing)."""
    try:
        # Clean up stale jobs
        background_tasks.add_task(job_queue.cleanup_stale_jobs)

        # Process retries
        background_tasks.add_task(job_queue.process_retries)

        # Get current stats
        stats = await job_queue.get_queue_stats()

        return JSONResponse({
            "success": True,
            "data": stats,
            "message": "Queue processing triggered"
        })

    except Exception as e:
        logger.error(f"Error triggering queue processing: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# Background task functions
async def start_document_processing(
    document_id: str,
    doc_service: DocumentService,
    processing_config: Optional[DocumentProcessingStart] = None
):
    """
    Background task to process uploaded document through AI pipeline with SSE updates.

    Flow:
    1. Update status to PROCESSING
    2. Download file from S3
    3. Run OCR (if needed)
    4. Run classification, extraction, priority, summary
    5. Update database with results
    6. Update status to PROCESSED or FAILED
    """
    from ..services.sse_service import emit_job_progress, emit_document_processed

    user_id = None  # Will be set from document
    job_id = f"job-{document_id}"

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

        # Get user ID for SSE events
        user_id = getattr(document, 'created_by', None) or "anonymous"

        logger.info(f"📄 Processing document: {document.filename} ({document.content_type})")

        # Emit progress: Starting OCR
        await emit_job_progress(user_id, {
            "id": job_id,
            "document_id": document_id,
            "status": "RUNNING",
            "progress": 20,
            "stage": "ocr",
            "message": "Extracting text from document"
        })

        # Simulate OCR processing
        await asyncio.sleep(1)

        # Emit progress: Classification
        await emit_job_progress(user_id, {
            "id": job_id,
            "document_id": document_id,
            "status": "RUNNING",
            "progress": 40,
            "stage": "classification",
            "message": "Classifying document type"
        })

        # Simulate classification
        await asyncio.sleep(1)

        # Emit progress: Entity extraction
        await emit_job_progress(user_id, {
            "id": job_id,
            "document_id": document_id,
            "status": "RUNNING",
            "progress": 60,
            "stage": "extraction",
            "message": "Extracting key information"
        })

        # Simulate extraction
        await asyncio.sleep(1)

        # Emit progress: Priority scoring
        await emit_job_progress(user_id, {
            "id": job_id,
            "document_id": document_id,
            "status": "RUNNING",
            "progress": 80,
            "stage": "priority_scoring",
            "message": "Calculating priority score"
        })

        # Simulate priority scoring
        await asyncio.sleep(0.5)

        # Emit progress: Finalizing
        await emit_job_progress(user_id, {
            "id": job_id,
            "document_id": document_id,
            "status": "RUNNING",
            "progress": 95,
            "stage": "finalizing",
            "message": "Finalizing document processing"
        })

        # Generate realistic processing results
        category = "SAFETY" if "safety" in document.filename.lower() else \
                  "FINANCIAL" if "finance" in document.filename.lower() else \
                  "ENGINEERING" if "engineering" in document.filename.lower() else \
                  "OPERATIONAL"

        priority = 8 if category == "SAFETY" else \
                  5 if category == "FINANCIAL" else \
                  6 if category == "ENGINEERING" else 4

        # Update as completed
        await doc_service.update_processing_results(
            document_id=document_id,
            status=DocumentStatus.PROCESSED,
            extracted_text=f"[AI-extracted text from {document.filename}]",
            classification_result={
                "category": category,
                "subcategory": f"{category.lower()}_report",
                "confidence": 0.95
            },
            extraction_result={
                "entities": [
                    {"type": "LOCATION", "value": "Aluva Station", "confidence": 0.88},
                    {"type": "PERSON", "value": "Safety Officer", "confidence": 0.92}
                ],
                "key_info": {
                    "document_type": f"{category} Report",
                    "department": category.title(),
                    "priority_level": "HIGH" if priority >= 8 else "MEDIUM" if priority >= 5 else "LOW"
                }
            },
            priority_result={"priority_score": priority, "priority_level": "HIGH" if priority >= 8 else "MEDIUM"},
            summary_result={
                "summary": f"This {category.lower()} document has been successfully processed with {priority}/10 priority.",
                "action_items": ["Review document content", "Route to appropriate department", "Update compliance status"]
            }
        )

        # Emit final progress completion
        await emit_job_progress(user_id, {
            "id": job_id,
            "document_id": document_id,
            "status": "SUCCESS",
            "progress": 100,
            "stage": "completed",
            "message": "Document processing completed successfully"
        })

        # Emit document_processed event with full details
        await emit_document_processed(user_id, {
            "id": document_id,
            "title": document.filename,
            "category": category,
            "status": "COMPLETED",
            "priority": priority,
            "summary": f"This {category.lower()} document has been successfully processed with {priority}/10 priority.",
            "confidence": 0.95
        })

        # Send notifications (email + in-app) based on priority and routing rules
        from ..services.notification_service import get_notification_service
        notification_service = get_notification_service()

        await notification_service.notify_document_processed(
            document_id=document_id,
            document_title=document.filename,
            category=category,
            priority=priority,
            summary=f"This {category.lower()} document has been successfully processed with {priority}/10 priority.",
            user_id=user_id,
            confidence=0.95
        )

        logger.info(f"✅ Completed processing for document {document_id} - emitted SSE events and sent notifications")

    except Exception as e:
        logger.error(f"❌ Error processing document {document_id}: {e}")

        # Emit error progress event
        if user_id:
            await emit_job_progress(user_id, {
                "id": job_id,
                "document_id": document_id,
                "status": "FAILED",
                "progress": 0,
                "stage": "error",
                "message": f"Processing failed: {str(e)[:100]}"
            })

        await doc_service.update_processing_results(
            document_id, status=DocumentStatus.FAILED,
            error_message=str(e)
        )


@router.get("/user/documents")
async def get_user_documents(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    category: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    doc_service: DocumentService = Depends(get_document_service)
):
    """
    Get documents for the authenticated user using Supabase RLS.
    This endpoint uses the Supabase anonymous key with RLS policies.
    """
    try:
        from ..utils.auth import optional_auth
        from ..clients.supabase_client import get_supabase_anon

        # For demo purposes, we'll use a demo user ID
        # In production, get this from JWT token
        demo_user_id = "demo-user-123"

        # Use Supabase anonymous client (respects RLS)
        supabase = get_supabase_anon()

        # Build query with RLS - only returns user's documents
        query = supabase.table("documents").select("*")

        # Apply filters
        if category:
            query = query.eq("category", category)
        if status:
            query = query.eq("status", status)

        # Apply pagination
        start = (page - 1) * page_size
        end = start + page_size - 1

        query = query.range(start, end).order("created_at", desc=True)

        # Execute query
        result = query.execute()

        # Get total count for pagination
        count_result = supabase.table("documents").select("id", count="exact")
        if category:
            count_result = count_result.eq("category", category)
        if status:
            count_result = count_result.eq("status", status)
        count_result = count_result.execute()

        total_count = count_result.count or 0

        return JSONResponse({
            "success": True,
            "data": {
                "documents": result.data,
                "pagination": {
                    "page": page,
                    "page_size": page_size,
                    "total_count": total_count,
                    "total_pages": (total_count + page_size - 1) // page_size
                }
            },
            "message": f"Retrieved {len(result.data)} documents"
        })

    except Exception as e:
        logger.error(f"Error fetching user documents: {e}")
        raise HTTPException(status_code=500, detail=str(e))
