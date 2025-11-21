"""
Document processing router
Handles endpoints for processing different document types
"""

from fastapi import APIRouter, UploadFile, File, HTTPException, Query
from services.document_processor import DocumentProcessor
from services.s3_service import s3_service
from db.supabase_client import supabase_client
import logging
from typing import Optional, List

logger = logging.getLogger(__name__)

# Create router
router = APIRouter(
    prefix="/api/document",
    tags=["document"],
    responses={404: {"description": "Not found"}}
)

# Initialize the document processor service
document_processor = DocumentProcessor()

@router.post("/process")
async def process_document(file: UploadFile = File(...)):
    """
    Process document based on file type
    
    Supports:
    - PDF: Extract text and classify
    - DOC/DOCX: Extract text and classify
    - Images: OCR, translate if needed, and classify
    
    Returns:
        Document processing results including type, text, and classification
    """
    try:
        print(f"[API] Processing document: {file.filename}")
        
        # Read file bytes
        file_content = await file.read()
        
        if not file_content:
            raise HTTPException(status_code=400, detail="Empty file")
        
        # Upload to S3 first
        try:
            s3_key = s3_service.upload_file(file_content, file.filename)
            logger.info(f"Document uploaded to S3: {s3_key}")
        except Exception as e:
            logger.error(f"S3 upload failed: {e}")
            # Continue processing even if S3 upload fails
            s3_key = None
            
        # Process document with our service
        result = await document_processor.process_document(file_content, file.filename)
        
        # Add S3 info to result
        if s3_key:
            result["s3_key"] = s3_key
            result["s3_bucket"] = s3_service.bucket_name
        
        # Return the processing result
        return result
        
    except Exception as e:
        error_msg = f"Document processing failed: {str(e)}"
        print(f"[API] ❌ {error_msg}")
        raise HTTPException(status_code=500, detail=error_msg)


@router.get("/list")
async def list_documents(
    limit: int = Query(default=20, ge=1, le=100),
    department: Optional[str] = None,
    filetype: Optional[str] = None,
    classification: Optional[str] = None
):
    """
    List recent documents with optional filters
    
    Args:
        limit: Maximum number of documents to return (1-100, default 20)
        department: Filter by target department
        filetype: Filter by file type (pdf, docx, etc.)
        classification: Filter by classification type
        
    Returns:
        List of documents sorted by created_at descending
    """
    try:
        print(f"[API] Listing documents with limit={limit}, dept={department}, type={filetype}, class={classification}")
        
        # Start with base query
        query = supabase_client.client.table('documents').select('*')
        
        # Apply filters if provided
        if department:
            query = query.eq('target_department', department)
        
        if filetype:
            query = query.eq('filetype', filetype.lower())
        
        if classification:
            query = query.eq('classification', classification)
        
        # Sort by created_at descending and limit results
        response = query.order('created_at', desc=True).limit(limit).execute()
        
        documents = response.data if response.data else []
        
        # Add presigned URLs for each document
        for doc in documents:
            if doc.get('s3_key'):
                try:
                    doc['s3_url'] = s3_service.generate_presigned_url(
                        doc['s3_key'],
                        expiration=3600
                    )
                    doc['download_url'] = s3_service.generate_presigned_url(
                        doc['s3_key'],
                        expiration=3600
                    )
                except Exception as e:
                    logger.warning(f"Failed to generate URL for {doc.get('id')}: {e}")
                    doc['s3_url'] = None
                    doc['download_url'] = None
        
        logger.info(f"✅ Retrieved {len(documents)} documents")
        return {
            "success": True,
            "count": len(documents),
            "documents": documents
        }
        
    except Exception as e:
        error_msg = f"Failed to list documents: {str(e)}"
        logger.error(f"❌ {error_msg}")
        raise HTTPException(status_code=500, detail=error_msg)


@router.get("/search")
async def search_documents_by_filename(
    filename: str = Query(..., min_length=1),
    limit: int = Query(default=20, ge=1, le=100)
):
    """
    Search documents by filename (keyword search)
    
    Args:
        filename: Search term for filename (partial match)
        limit: Maximum number of results (1-100, default 20)
        
    Returns:
        List of matching documents
    """
    try:
        print(f"[API] Searching documents by filename: {filename}")
        
        # Use ilike for case-insensitive partial match
        response = (
            supabase_client.client.table('documents')
            .select('*')
            .ilike('filename', f'%{filename}%')
            .order('created_at', desc=True)
            .limit(limit)
            .execute()
        )
        
        documents = response.data if response.data else []
        
        # Add presigned URLs
        for doc in documents:
            if doc.get('s3_key'):
                try:
                    doc['s3_url'] = s3_service.generate_presigned_url(
                        doc['s3_key'],
                        expiration=3600
                    )
                    doc['download_url'] = s3_service.generate_presigned_url(
                        doc['s3_key'],
                        expiration=3600
                    )
                except Exception as e:
                    logger.warning(f"Failed to generate URL for {doc.get('id')}: {e}")
                    doc['s3_url'] = None
                    doc['download_url'] = None
        
        logger.info(f"✅ Found {len(documents)} documents matching '{filename}'")
        return {
            "success": True,
            "count": len(documents),
            "query": filename,
            "documents": documents
        }
        
    except Exception as e:
        error_msg = f"Failed to search documents: {str(e)}"
        logger.error(f"❌ {error_msg}")
        raise HTTPException(status_code=500, detail=error_msg)


@router.get("/{document_id}")
async def get_document_details(document_id: str):
    """
    Get complete document details from Supabase by ID
    
    Args:
        document_id: UUID of the document
        
    Returns:
        Complete document metadata including classification, text content, and user info
    """
    try:
        print(f"[API] Fetching document details: {document_id}")
        
        # Get document from Supabase
        document = supabase_client.get_document(document_id)
        
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")
        
        # Generate presigned URL for S3 document
        s3_url = None
        download_url = None
        if document.get('s3_key'):
            try:
                s3_url = s3_service.generate_presigned_url(
                    document['s3_key'],
                    expiration=3600  # 1 hour
                )
                # Generate download URL with different disposition
                download_url = s3_service.generate_presigned_url(
                    document['s3_key'],
                    expiration=3600
                )
            except Exception as e:
                logger.warning(f"Failed to generate presigned URL: {e}")
        
        # Add URLs to response
        response = {
            **document,
            "s3_url": s3_url,
            "download_url": download_url
        }
        
        logger.info(f"✅ Document details retrieved: {document_id}")
        return response
        
    except HTTPException:
        raise
    except Exception as e:
        error_msg = f"Failed to fetch document details: {str(e)}"
        logger.error(f"❌ {error_msg}")
        raise HTTPException(status_code=500, detail=error_msg)