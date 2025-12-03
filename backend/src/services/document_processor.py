"""
Direct document processing pipeline without job queues.
Processes documents through: OCR -> Translation (if Malayalam) -> Classification -> Entity Extraction -> Priority -> Summarization
"""

import asyncio
import logging
from typing import Dict, Any
from datetime import datetime

from ..services.document_service import DocumentService, DocumentStatus
from ..services.sse_service import emit_document_processed, emit_notification, emit_processing_progress

# NEW: import the translation helper
from ..services.translation_service import translate_ocr_blocks

logger = logging.getLogger(__name__)


async def process_document_pipeline(
    document_id: str,
    s3_key: str,
    user_id: str,
    doc_service: DocumentService
):
    """
    Direct document processing pipeline:
    1. OCR - Extract text from document
    1.5. Translation - Translate Malayalam -> English (if detected)
    2. Classification - Classify document type/category
    3. Entity Extraction - Extract key entities and information
    4. Priority Assessment - Calculate document priority
    5. Summarization - Generate document summary
    """

    processing_id = f"direct-{document_id[:8]}"

    try:
        # Get document details
        document = await doc_service.get_document(document_id)
        if not document:
            logger.error(f"Document {document_id} not found for processing")
            return False

        logger.info(f"📄 Starting direct processing for document: {document.filename}")

        # Step 1: OCR - Extract text
        await emit_processing_progress_update(user_id, processing_id, document_id, 20, "ocr", "Extracting text from document")

        extracted_text = await perform_ocr(s3_key, document.filename)
        await asyncio.sleep(1)  # Simulate processing time

        # Step 1.5: Translation (Malayalam -> English) — run translation in thread to avoid blocking event loop
        await emit_processing_progress_update(user_id, processing_id, document_id, 30, "translation", "Detecting language and translating if needed")
        try:
            # translate_ocr_blocks expects a list of blocks like [{"text": "..."}]
            blocks = [{"text": extracted_text}]
            # translate_ocr_blocks is synchronous in the helper — call it in a thread
            translated_text, translate_meta = await asyncio.to_thread(translate_ocr_blocks, blocks)
            logger.info("🌐 Translation meta: %s", translate_meta)

            # If translation actually happened, use translated_text; otherwise fall back to OCR text
            if translate_meta.get("should_translate", False):
                text_for_downstream = translated_text
                # emit small progress update that translation happened
                await emit_processing_progress_update(user_id, processing_id, document_id, 35, "translation_done",
                                                      f"Translation completed (engine={translate_meta.get('engine_preference')}, time_ms={translate_meta.get('total_time_ms')})")
            else:
                text_for_downstream = extracted_text
        except Exception as e:
            logger.exception("Translation step failed, proceeding with OCR text: %s", e)
            text_for_downstream = extracted_text

        # Step 2: Classification
        await emit_processing_progress_update(user_id, processing_id, document_id, 40, "classification", "Classifying document type")

        classification_result = await perform_classification(text_for_downstream, document.filename)
        await asyncio.sleep(1)

        # Step 3: Entity Extraction
        await emit_processing_progress_update(user_id, processing_id, document_id, 60, "extraction", "Extracting key entities")

        extraction_result = await perform_entity_extraction(text_for_downstream, classification_result)
        await asyncio.sleep(1)

        # Step 4: Priority Assessment
        await emit_processing_progress_update(user_id, processing_id, document_id, 80, "priority", "Calculating document priority")

        priority_result = await calculate_priority(classification_result, extraction_result, document.filename)
        await asyncio.sleep(0.5)

        # Step 5: Summarization
        await emit_processing_progress_update(user_id, processing_id, document_id, 90, "summarization", "Generating document summary")

        summary_result = await generate_summary(text_for_downstream, classification_result, extraction_result)
        await asyncio.sleep(0.5)

        # Step 6: Update document with all results
        await emit_processing_progress_update(user_id, processing_id, document_id, 95, "finalizing", "Saving processing results")

        await doc_service.update_processing_results(
            document_id=document_id,
            status=DocumentStatus.COMPLETED,
            extracted_text=text_for_downstream,  # store translated text (or original if no translation)
            classification_result=classification_result,
            extraction_result=extraction_result,
            priority_result=priority_result,
            summary_result=summary_result
        )

        # Step 7: Emit completion events
        await emit_processing_progress_update(user_id, processing_id, document_id, 100, "completed", "Document processing completed")

        # Emit document processed event
        await emit_document_processed(user_id, {
            "id": document_id,
            "title": document.filename,
            "category": classification_result.get('category', 'GENERAL'),
            "status": "COMPLETED",
            "priority": priority_result.get('priority_score', 5),
            "summary": summary_result.get('summary', 'Processing completed successfully'),
            "confidence": classification_result.get('confidence', 0.95)
        })

        # Send completion notification
        await emit_notification(user_id, {
            "title": "Document Processed",
            "message": f"'{document.filename}' has been successfully processed",
            "type": "success",
            "action_url": f"/documents/{document_id}"
        })

        logger.info(f"✅ Successfully processed document {document_id}")
        return True

    except Exception as e:
        logger.error(f"❌ Failed to process document {document_id}: {e}")

        # Update document status to failed
        try:
            await doc_service.update_document_status(document_id, DocumentStatus.FAILED)

            # Emit failure notification
            await emit_processing_progress_update(user_id, processing_id, document_id, 0, "error", f"Processing failed: {str(e)[:100]}")

            await emit_notification(user_id, {
                "title": "Document Processing Failed",
                "message": f"Failed to process '{document.filename}': {str(e)[:100]}",
                "type": "error",
                "action_url": f"/documents/{document_id}"
            })
        except:
            pass  # Don't fail if we can't send notifications

        return False


async def emit_processing_progress_update(user_id: str, processing_id: str, document_id: str, progress: int, stage: str, message: str):
    """Emit processing progress via SSE."""
    try:
        from ..services.sse_service import emit_processing_progress as emit_progress
        await emit_progress(user_id, {
            "document_id": document_id,
            "status": "RUNNING" if progress < 100 else "SUCCESS",
            "progress": progress,
            "stage": stage,
            "message": message
        })
    except Exception as e:
        logger.warning(f"Failed to emit progress: {e}")


async def perform_ocr(s3_key: str, filename: str) -> str:
    """Extract text from document using OCR."""

    logger.info(f"🔍 Performing OCR on {filename}")

    # Mock OCR result based on filename
    if any(word in filename.lower() for word in ['safety', 'incident', 'emergency']):
        return "SAFETY INCIDENT REPORT - KOCHI METRO RAIL LIMITED\nDate: 2024-12-02\nLocation: Aluva Station\nIncident Type: Minor operational delay\nDetails: Brief power interruption resolved within 5 minutes.\nReported by: Station Manager\nAction Required: Routine inspection completed."
    elif any(word in filename.lower() for word in ['finance', 'budget', 'invoice']):
        return "FINANCIAL DOCUMENT - KOCHI METRO RAIL LIMITED\nInvoice Number: KM-2024-0542\nVendor: Metro Maintenance Services\nAmount: Rs 45,000\nDescription: Monthly maintenance services for December 2024\nApproval Status: Pending Finance Department review"
    elif any(word in filename.lower() for word in ['engineering', 'technical']):
        return "ENGINEERING REPORT - KOCHI METRO RAIL LIMITED\nProject: Track Maintenance Phase 2\nDate: 2024-12-02\nEngineer: R. SHAJI\nStatus: In Progress\nDetails: Routine inspection of tracks between Aluva and Kalamassery completed. All systems operational."
    else:
        return f"Document content extracted from {filename}\nDate: {datetime.utcnow().strftime('%Y-%m-%d')}\nProcessed by: DataTrack AI System\nContent: Administrative document with operational details and requirements."


async def perform_classification(text: str, filename: str) -> Dict[str, Any]:
    """Classify document type and category."""
    logger.info("🏷️ Classifying document")

    # Simple keyword-based classification
    text_lower = text.lower() + " " + filename.lower()

    if any(word in text_lower for word in ['safety', 'incident', 'emergency', 'hazard']):
        return {
            "category": "SAFETY",
            "subcategory": "incident_report",
            "confidence": 0.92,
            "keywords": ["safety", "incident", "emergency"]
        }
    elif any(word in text_lower for word in ['finance', 'invoice', 'budget', 'payment', 'rs ']):
        return {
            "category": "FINANCIAL",
            "subcategory": "invoice_document",
            "confidence": 0.89,
            "keywords": ["finance", "invoice", "payment"]
        }
    elif any(word in text_lower for word in ['engineering', 'technical', 'maintenance', 'track']):
        return {
            "category": "ENGINEERING",
            "subcategory": "technical_report",
            "confidence": 0.87,
            "keywords": ["engineering", "maintenance", "technical"]
        }
    elif any(word in text_lower for word in ['hr', 'employee', 'staff', 'personnel']):
        return {
            "category": "HR",
            "subcategory": "personnel_document",
            "confidence": 0.85,
            "keywords": ["hr", "employee", "personnel"]
        }
    else:
        return {
            "category": "OPERATIONAL",
            "subcategory": "general_document",
            "confidence": 0.75,
            "keywords": ["administrative", "operational"]
        }


async def perform_entity_extraction(text: str, classification: Dict[str, Any]) -> Dict[str, Any]:
    """Extract key entities and information from document."""
    logger.info("🎯 Extracting entities")

    entities = []
    key_info = {}

    # Extract common entities based on document type
    category = classification.get('category', 'GENERAL')

    if category == "SAFETY":
        entities = [
            {"type": "LOCATION", "value": "Aluva Station", "confidence": 0.88},
            {"type": "PERSON", "value": "Station Manager", "confidence": 0.82},
            {"type": "DATE", "value": "2024-12-02", "confidence": 0.95}
        ]
        key_info = {
            "incident_type": "Minor operational delay",
            "resolution_time": "5 minutes",
            "status": "Resolved"
        }
    elif category == "FINANCIAL":
        entities = [
            {"type": "MONEY", "value": "Rs 45,000", "confidence": 0.92},
            {"type": "ORGANIZATION", "value": "Metro Maintenance Services", "confidence": 0.85},
            {"type": "ID", "value": "KM-2024-0542", "confidence": 0.95}
        ]
        key_info = {
            "amount": "45000.00 INR",
            "vendor": "Metro Maintenance Services",
            "status": "Pending Approval"
        }
    elif category == "ENGINEERING":
        entities = [
            {"type": "PERSON", "value": "R. SHAJI", "confidence": 0.90},
            {"type": "LOCATION", "value": "Aluva to Kalamassery", "confidence": 0.88},
            {"type": "PROJECT", "value": "Track Maintenance Phase 2", "confidence": 0.85}
        ]
        key_info = {
            "project_status": "In Progress",
            "inspection_result": "All systems operational",
            "engineer": "R. SHAJI"
        }
    else:
        entities = [
            {"type": "ORGANIZATION", "value": "Kochi Metro Rail Limited", "confidence": 0.95},
            {"type": "DATE", "value": datetime.utcnow().strftime('%Y-%m-%d'), "confidence": 0.90}
        ]
        key_info = {
            "document_type": f"{category} Document",
            "processing_date": datetime.utcnow().isoformat()
        }

    return {
        "entities": entities,
        "key_info": key_info,
        "entity_count": len(entities)
    }


async def calculate_priority(classification: Dict[str, Any], extraction: Dict[str, Any], filename: str) -> Dict[str, Any]:
    """Calculate document priority based on category and content."""
    logger.info("⚡ Calculating priority")

    category = classification.get('category', 'GENERAL')

    # Base priority by category
    base_priority = {
        'SAFETY': 9,
        'ENGINEERING': 7,
        'FINANCIAL': 6,
        'HR': 5,
        'OPERATIONAL': 4
    }.get(category, 4)

    # Adjust based on urgency keywords
    urgency_keywords = ['urgent', 'critical', 'emergency', 'immediate', 'asap', 'priority']
    text_to_check = filename.lower() + " " + str(extraction.get('key_info', {})).lower()

    if any(keyword in text_to_check for keyword in urgency_keywords):
        base_priority = min(10, base_priority + 2)

    priority_level = "HIGH" if base_priority >= 8 else "MEDIUM" if base_priority >= 6 else "LOW"

    return {
        "priority_score": base_priority,
        "priority_level": priority_level,
        "factors": {
            "category": category,
            "urgency_detected": any(keyword in text_to_check for keyword in urgency_keywords)
        }
    }


async def generate_summary(text: str, classification: Dict[str, Any], extraction: Dict[str, Any]) -> Dict[str, Any]:
    """Generate document summary."""
    logger.info("📝 Generating summary")

    category = classification.get('category', 'GENERAL')
    key_info = extraction.get('key_info', {})

    # Generate summary based on document type
    if category == "SAFETY":
        summary = f"Safety incident report documenting {key_info.get('incident_type', 'operational issue')}. Status: {key_info.get('status', 'Under review')}. Requires safety team attention."
        action_items = [
            "Review incident details",
            "Update safety protocols if needed",
            "File incident report"
        ]
    elif category == "FINANCIAL":
        summary = f"Financial document for {key_info.get('vendor', 'services')} with amount {key_info.get('amount', 'specified')}. Status: {key_info.get('status', 'Pending review')}."
        action_items = [
            "Verify vendor details",
            "Approve payment authorization",
            "Update financial records"
        ]
    elif category == "ENGINEERING":
        summary = f"Engineering report on {key_info.get('project_status', 'project activities')}. {key_info.get('inspection_result', 'Technical review completed')}."
        action_items = [
            "Review technical specifications",
            "Schedule follow-up inspection",
            "Update project status"
        ]
    else:
        summary = f"Administrative document processed successfully. Category: {category}. Contains operational information requiring departmental review."
        action_items = [
            "Route to appropriate department",
            "Review document content",
            "Update records"
        ]

    return {
        "summary": summary,
        "action_items": action_items,
        "word_count": len(text.split()),
        "confidence": 0.85
    }
