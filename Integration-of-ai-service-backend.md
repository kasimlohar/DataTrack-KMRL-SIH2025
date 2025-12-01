# Untitled

## Executive Summary

After analyzing both codebases, I've identified that you have **two parallel implementations** that need consolidation. The backend folder contains a more sophisticated AI pipeline, while ai-services has better frontend integration and database connectivity. The optimal approach is to **merge backend's AI capabilities into ai-services** as the primary service.

---

## 1. Detailed Comparison Analysis

### 1.1 Architecture Comparison

| Aspect | ai-services/ | backend/ |
| --- | --- | --- |
| **Framework** | FastAPI | FastAPI |
| **Entry Point** | `src/main.py` | `src/main.py` |
| **Database** | Supabase (PostgreSQL) + Pinecone | Supabase only (partial) |
| **AI Models** | Basic Gemini integration | Full Gemini + OCR pipeline |
| **File Storage** | S3 integration | No S3 integration |
| **Authentication** | JWT-based auth router | Minimal auth |
| **Email Alerts** | Full implementation | None |

### 1.2 Routes/API Structure

**ai-services/src/routers/**

```
├── alerts.py      # Email alert endpoints
├── auth.py        # Authentication (login, register)
├── chat.py        # RAG chat interface
├── classify.py    # Document classification
├── document.py    # Document CRUD
├── extract.py     # Entity extraction
├── ocr.py         # OCR endpoints
├── rag.py         # RAG query endpoints

```

**backend/src/routers/** (based on structure)

```
├── (routers exist but content not visible)

```

### 1.3 AI Processing Pipeline Comparison

**ai-services Pipeline (Incomplete):**

```
Upload → S3 Storage → Basic OCR → Classification → Embeddings → Pinecone

```

**backend Pipeline (Complete):**

```
Upload → Vision OCR → Language Detection → Translation →
Classification → Entity Extraction → Priority Scoring →
Summarization → Embeddings

```

### 1.4 Database Schema Comparison

**ai-services schema** (supabase_schema.txt):

- `users` - Basic user management
- `documents` - Denormalized document storage
- `chat_history` - RAG chat logs

**backend schema** (001_initial_schema.sql):

- `documents` - More comprehensive with versioning support
- `document_versions` - File version history
- `entities` - Extracted entities with confidence scores
- `embeddings` - Vector metadata
- `jobs` - Processing job queue
- `permissions` - Role-based access
- `file_hashes` - Deduplication

---

## 2. Step-by-Step Migration Plan

### Phase 1: Schema Consolidation (Day 1)

**Goal:** Create a unified database schema that combines both systems.

### Step 1.1: Create merged schema migration

```sql
-- ==============================================
-- UNIFIED DATATRACK SCHEMA
-- Merges ai-services and backend schemas
-- ==============================================

BEGIN;

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================
-- USERS TABLE (from ai-services, enhanced)
-- ==============================================
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT NOT NULL UNIQUE,
    hashed_password TEXT NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'staff' CHECK (role IN ('admin', 'director', 'manager', 'officer', 'staff')),
    department TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================
-- DOCUMENTS TABLE (unified)
-- ==============================================
CREATE TABLE IF NOT EXISTS public.documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- File information
    filename TEXT NOT NULL,
    original_filename TEXT NOT NULL,
    filetype TEXT NOT NULL,
    mime_type TEXT,
    filesize BIGINT NOT NULL,
    s3_key TEXT NOT NULL UNIQUE,
    storage_provider TEXT DEFAULT 'supabase',
    sha256 TEXT,

    -- Processing status
    status TEXT NOT NULL DEFAULT 'UPLOADING'
        CHECK (status IN ('UPLOADING', 'PROCESSING', 'COMPLETED', 'FAILED')),
    processing_id TEXT UNIQUE,

    -- Text content
    extracted_text TEXT,
    original_language TEXT CHECK (original_language IN ('en', 'ml', 'hi', 'mixed', 'unknown')),
    translated_text TEXT,
    summary TEXT,

    -- Classification
    category TEXT,
    subcategory TEXT,
    classification TEXT,
    classification_confidence FLOAT,
    target_department TEXT,

    -- Priority
    priority INTEGER CHECK (priority BETWEEN 1 AND 10),
    priority_score INTEGER CHECK (priority_score BETWEEN 0 AND 100),

    -- Metadata
    metadata JSONB DEFAULT '{}'::jsonb,
    chunk_count INTEGER DEFAULT 0,

    -- Tracking
    sent_by_method TEXT DEFAULT 'user portal',
    created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    created_by_name TEXT,
    created_by_email TEXT,
    created_by_department TEXT,

    -- Versioning
    current_version_id UUID,

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================
-- DOCUMENT VERSIONS (from backend)
-- ==============================================
CREATE TABLE IF NOT EXISTS public.document_versions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID REFERENCES public.documents(id) ON DELETE CASCADE,
    storage_path TEXT NOT NULL,
    storage_provider TEXT DEFAULT 'supabase',
    sha256 TEXT,
    mime_type TEXT,
    size_bytes BIGINT,
    version_number INTEGER DEFAULT 1,
    uploaded_at TIMESTAMPTZ DEFAULT NOW(),
    uploader_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    metadata JSONB DEFAULT '{}'::jsonb
);

-- ==============================================
-- ENTITIES TABLE (from backend, enhanced)
-- ==============================================
CREATE TABLE IF NOT EXISTS public.entities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID REFERENCES public.documents(id) ON DELETE CASCADE,
    entity_type TEXT NOT NULL,
    entity_value TEXT NOT NULL,
    value_normalized TEXT,
    confidence FLOAT,
    span JSONB,
    raw JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================
-- EMBEDDINGS TABLE (merged)
-- ==============================================
CREATE TABLE IF NOT EXISTS public.embeddings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID REFERENCES public.documents(id) ON DELETE CASCADE,
    chunk_index INTEGER,
    chunk_text TEXT,
    vector_id TEXT,
    pinecone_namespace TEXT,
    dims INTEGER DEFAULT 768,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================
-- JOBS TABLE (processing queue)
-- ==============================================
CREATE TABLE IF NOT EXISTS public.jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID REFERENCES public.documents(id) ON DELETE CASCADE,
    job_type TEXT NOT NULL CHECK (job_type IN (
        'OCR', 'TRANSLATE', 'CLASSIFY', 'EXTRACT',
        'SUMMARIZE', 'EMBED', 'PRIORITY', 'FULL_PROCESS'
    )),
    status TEXT NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'RUNNING', 'SUCCESS', 'FAILED', 'CANCELLED')),
    priority INTEGER DEFAULT 5,
    payload JSONB DEFAULT '{}'::jsonb,
    result JSONB DEFAULT '{}'::jsonb,
    error_text TEXT,
    started_at TIMESTAMPTZ,
    finished_at TIMESTAMPTZ,
    worker_id TEXT,
    retry_count INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 3,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================
-- CHAT HISTORY (from ai-services)
-- ==============================================
CREATE TABLE IF NOT EXISTS public.chat_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    session_id TEXT NOT NULL,
    query TEXT NOT NULL,
    response TEXT NOT NULL,
    confidence FLOAT,
    sources JSONB,
    response_time_ms INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================
-- ALERTS TABLE (new - for email alerts)
-- ==============================================
CREATE TABLE IF NOT EXISTS public.alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID REFERENCES public.documents(id) ON DELETE CASCADE,
    alert_type TEXT NOT NULL CHECK (alert_type IN ('HIGH_PRIORITY', 'DEADLINE', 'COMPLIANCE', 'REVIEW')),
    recipient_email TEXT NOT NULL,
    recipient_department TEXT,
    subject TEXT NOT NULL,
    content TEXT NOT NULL,
    status TEXT DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'SENT', 'FAILED')),
    sent_at TIMESTAMPTZ,
    error_text TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================
-- FILE HASHES (deduplication)
-- ==============================================
CREATE TABLE IF NOT EXISTS public.file_hashes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sha256 TEXT UNIQUE NOT NULL,
    document_id UUID REFERENCES public.documents(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================
-- INDEXES
-- ==============================================
CREATE INDEX IF NOT EXISTS idx_documents_status ON public.documents(status);
CREATE INDEX IF NOT EXISTS idx_documents_category ON public.documents(category);
CREATE INDEX IF NOT EXISTS idx_documents_priority ON public.documents(priority_score DESC);
CREATE INDEX IF NOT EXISTS idx_documents_created_at ON public.documents(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_documents_created_by ON public.documents(created_by);
CREATE INDEX IF NOT EXISTS idx_documents_s3_key ON public.documents(s3_key);

CREATE INDEX IF NOT EXISTS idx_entities_document ON public.entities(document_id);
CREATE INDEX IF NOT EXISTS idx_entities_type ON public.entities(entity_type);

CREATE INDEX IF NOT EXISTS idx_embeddings_document ON public.embeddings(document_id);
CREATE INDEX IF NOT EXISTS idx_embeddings_vector ON public.embeddings(vector_id);

CREATE INDEX IF NOT EXISTS idx_jobs_status ON public.jobs(status, job_type);
CREATE INDEX IF NOT EXISTS idx_jobs_document ON public.jobs(document_id);

CREATE INDEX IF NOT EXISTS idx_chat_user ON public.chat_history(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_session ON public.chat_history(session_id);

CREATE INDEX IF NOT EXISTS idx_alerts_document ON public.alerts(document_id);
CREATE INDEX IF NOT EXISTS idx_alerts_status ON public.alerts(status);

-- ==============================================
-- TRIGGERS
-- ==============================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER documents_updated_at
    BEFORE UPDATE ON public.documents
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER users_updated_at
    BEFORE UPDATE ON public.users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

COMMIT;

```

### Phase 2: Merge AI Pipeline (Days 2-3)

**Goal:** Integrate backend's AI services into ai-services.

### Step 2.1: Copy and adapt backend services

Create the unified pipeline orchestrator:

```python
"""
Unified Document Processing Pipeline
Integrates: OCR → Language Detection → Translation → Classification →
            Entity Extraction → Priority Scoring → Summarization → Embeddings
"""

import asyncio
import hashlib
from datetime import datetime
from typing import Optional, Dict, Any, List
from uuid import UUID, uuid4
import logging

from ..config.settings import settings
from ..db.supabase_client import get_supabase_client
from ..db.pinecone_client import get_pinecone_client
from .ocr_service import OCRService
from .translation_service import TranslationService
from .classification_service import ClassificationService
from .extraction_service import ExtractionService
from .priority_service import PriorityService
from .summarization_service import SummarizationService
from .embeddings_service import EmbeddingsService
from .s3_service import S3Service

logger = logging.getLogger(__name__)

class DocumentPipeline:
    """
    Orchestrates the complete document processing workflow.

    Pipeline Stages:
    1. Upload & Store (S3)
    2. OCR (if image/scanned PDF)
    3. Language Detection & Translation
    4. Classification
    5. Entity Extraction
    6. Priority Scoring
    7. Summarization
    8. Chunking & Embeddings
    9. Alert Generation (if high priority)
    """

    def __init__(self):
        self.supabase = get_supabase_client()
        self.pinecone = get_pinecone_client()

        # Initialize services
        self.s3_service = S3Service()
        self.ocr_service = OCRService()
        self.translation_service = TranslationService()
        self.classification_service = ClassificationService()
        self.extraction_service = ExtractionService()
        self.priority_service = PriorityService()
        self.summarization_service = SummarizationService()
        self.embeddings_service = EmbeddingsService()

    async def process_document(
        self,
        document_id: UUID,
        file_content: bytes,
        filename: str,
        mime_type: str,
        user_id: UUID,
        options: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Process a document through the complete pipeline.

        Args:
            document_id: UUID of the document record
            file_content: Raw file bytes
            filename: Original filename
            mime_type: MIME type of the file
            user_id: ID of the uploading user
            options: Optional processing options

        Returns:
            Dictionary containing all processing results
        """
        options = options or {}
        processing_id = str(uuid4())
        start_time = datetime.utcnow()

        result = {
            "document_id": str(document_id),
            "processing_id": processing_id,
            "stages": {},
            "errors": [],
            "status": "PROCESSING"
        }

        try:
            # Update document status
            await self._update_document_status(document_id, "PROCESSING", processing_id)

            # Stage 1: Compute file hash for deduplication
            file_hash = await self._compute_hash(file_content)
            result["stages"]["hash"] = {"sha256": file_hash}

            # Check for duplicate
            existing = await self._check_duplicate(file_hash)
            if existing and not options.get("allow_duplicates", False):
                result["status"] = "DUPLICATE"
                result["duplicate_of"] = existing
                return result

            # Stage 2: Upload to S3
            s3_key = await self._upload_to_storage(
                document_id, file_content, filename, mime_type
            )
            result["stages"]["upload"] = {"s3_key": s3_key}

            # Stage 3: OCR (if needed)
            extracted_text = await self._perform_ocr(
                file_content, mime_type, options
            )
            result["stages"]["ocr"] = {
                "text_length": len(extracted_text),
                "performed": bool(extracted_text)
            }

            # Stage 4: Language Detection & Translation
            language_result = await self._detect_and_translate(extracted_text)
            result["stages"]["translation"] = language_result

            # Use translated text if available, otherwise original
            processing_text = language_result.get("translated_text") or extracted_text

            # Stage 5: Classification
            classification = await self._classify_document(
                processing_text, filename, mime_type
            )
            result["stages"]["classification"] = classification

            # Stage 6: Entity Extraction
            entities = await self._extract_entities(processing_text, classification)
            result["stages"]["extraction"] = {
                "entity_count": len(entities),
                "entities": entities
            }

            # Stage 7: Priority Scoring
            priority = await self._calculate_priority(
                processing_text, classification, entities
            )
            result["stages"]["priority"] = priority

            # Stage 8: Summarization
            summary = await self._generate_summary(processing_text, classification)
            result["stages"]["summarization"] = {"summary": summary}

            # Stage 9: Chunking & Embeddings
            embeddings_result = await self._create_embeddings(
                document_id, processing_text, classification
            )
            result["stages"]["embeddings"] = embeddings_result

            # Stage 10: Update database with all results
            await self._save_results(document_id, result, file_hash, s3_key)

            # Stage 11: Generate alerts if high priority
            if priority.get("score", 0) >= 50:
                await self._generate_alerts(document_id, classification, priority)
                result["stages"]["alerts"] = {"generated": True}

            result["status"] = "COMPLETED"
            result["processing_time_ms"] = int(
                (datetime.utcnow() - start_time).total_seconds() * 1000
            )

        except Exception as e:
            logger.exception(f"Pipeline error for document {document_id}")
            result["status"] = "FAILED"
            result["errors"].append(str(e))
            await self._update_document_status(document_id, "FAILED")

        return result

    async def _compute_hash(self, content: bytes) -> str:
        """Compute SHA256 hash of file content."""
        return hashlib.sha256(content).hexdigest()

    async def _check_duplicate(self, file_hash: str) -> Optional[str]:
        """Check if file already exists based on hash."""
        result = self.supabase.table("file_hashes").select(
            "document_id"
        ).eq("sha256", file_hash).execute()

        if result.data:
            return result.data[0]["document_id"]
        return None

    async def _upload_to_storage(
        self,
        document_id: UUID,
        content: bytes,
        filename: str,
        mime_type: str
    ) -> str:
        """Upload file to S3/Supabase storage."""
        return await self.s3_service.upload_file(
            content, str(document_id), filename, mime_type
        )

    async def _perform_ocr(
        self,
        content: bytes,
        mime_type: str,
        options: Dict
    ) -> str:
        """Perform OCR on document if needed."""
        needs_ocr = mime_type in [
            "image/png", "image/jpeg", "image/tiff",
            "application/pdf"  # PDFs may need OCR if scanned
        ]

        if needs_ocr or options.get("force_ocr", False):
            return await self.ocr_service.extract_text(content, mime_type)
        return ""

    async def _detect_and_translate(self, text: str) -> Dict[str, Any]:
        """Detect language and translate if not English."""
        if not text:
            return {"original_language": "unknown", "translated_text": None}

        return await self.translation_service.detect_and_translate(text)

    async def _classify_document(
        self,
        text: str,
        filename: str,
        mime_type: str
    ) -> Dict[str, Any]:
        """Classify document into KMRL categories."""
        return await self.classification_service.classify(text, filename, mime_type)

    async def _extract_entities(
        self,
        text: str,
        classification: Dict
    ) -> List[Dict[str, Any]]:
        """Extract named entities and key information."""
        return await self.extraction_service.extract(text, classification)

    async def _calculate_priority(
        self,
        text: str,
        classification: Dict,
        entities: List[Dict]
    ) -> Dict[str, Any]:
        """Calculate document priority score."""
        return await self.priority_service.calculate_priority(
            text, classification, entities
        )

    async def _generate_summary(
        self,
        text: str,
        classification: Dict
    ) -> str:
        """Generate document summary."""
        return await self.summarization_service.summarize(text, classification)

    async def _create_embeddings(
        self,
        document_id: UUID,
        text: str,
        classification: Dict
    ) -> Dict[str, Any]:
        """Create and store document embeddings."""
        return await self.embeddings_service.embed_document(
            str(document_id), text, classification
        )

    async def _update_document_status(
        self,
        document_id: UUID,
        status: str,
        processing_id: Optional[str] = None
    ):
        """Update document processing status."""
        update_data = {"status": status, "updated_at": datetime.utcnow().isoformat()}
        if processing_id:
            update_data["processing_id"] = processing_id

        self.supabase.table("documents").update(
            update_data
        ).eq("id", str(document_id)).execute()

    async def _save_results(
        self,
        document_id: UUID,
        result: Dict,
        file_hash: str,
        s3_key: str
    ):
        """Save all processing results to database."""
        stages = result["stages"]

        # Update document record
        doc_update = {
            "status": "COMPLETED",
            "s3_key": s3_key,
            "sha256": file_hash,
            "extracted_text": stages.get("ocr", {}).get("text", ""),
            "original_language": stages.get("translation", {}).get("original_language"),
            "translated_text": stages.get("translation", {}).get("translated_text"),
            "category": stages.get("classification", {}).get("category"),
            "subcategory": stages.get("classification", {}).get("subcategory"),
            "classification": stages.get("classification", {}).get("classification"),
            "classification_confidence": stages.get("classification", {}).get("confidence"),
            "target_department": stages.get("classification", {}).get("target_department"),
            "priority_score": stages.get("priority", {}).get("score"),
            "priority": stages.get("priority", {}).get("level"),
            "summary": stages.get("summarization", {}).get("summary"),
            "chunk_count": stages.get("embeddings", {}).get("chunk_count", 0),
            "updated_at": datetime.utcnow().isoformat()
        }

        self.supabase.table("documents").update(
            doc_update
        ).eq("id", str(document_id)).execute()

        # Save file hash for deduplication
        self.supabase.table("file_hashes").upsert({
            "sha256": file_hash,
            "document_id": str(document_id)
        }).execute()

        # Save extracted entities
        entities = stages.get("extraction", {}).get("entities", [])
        if entities:
            entity_records = [
                {
                    "document_id": str(document_id),
                    "entity_type": e.get("type"),
                    "entity_value": e.get("value"),
                    "value_normalized": e.get("normalized"),
                    "confidence": e.get("confidence"),
                    "span": e.get("span"),
                    "raw": e.get("raw")
                }
                for e in entities
            ]
            self.supabase.table("entities").insert(entity_records).execute()

    async def _generate_alerts(
        self,
        document_id: UUID,
        classification: Dict,
        priority: Dict
    ):
        """Generate alerts for high-priority documents."""
        from ..email_alerts.alert_sender import AlertSender

        alert_sender = AlertSender()
        await alert_sender.send_priority_alert(
            document_id=str(document_id),
            classification=classification,
            priority=priority
        )

```

### Step 2.2: Create individual service modules

```python
"""
OCR Service - Extracts text from images and PDFs
Uses Google Cloud Vision API via Gemini
"""

import base64
from typing import Optional
import logging

from ..services.gemini_client import GeminiClient
from ..config.settings import settings

logger = logging.getLogger(__name__)

class OCRService:
    """
    Handles OCR (Optical Character Recognition) for documents.

    Supports:
    - Images (PNG, JPEG, TIFF)
    - Scanned PDFs
    - Multi-page documents
    """

    def __init__(self):
        self.gemini = GeminiClient()
        self.vision_model = "gemini-1.5-flash"  # Fast vision model

    async def extract_text(
        self,
        content: bytes,
        mime_type: str,
        language_hint: Optional[str] = None
    ) -> str:
        """
        Extract text from document using Vision OCR.

        Args:
            content: Raw file bytes
            mime_type: MIME type of the file
            language_hint: Optional language hint (e.g., 'ml' for Malayalam)

        Returns:
            Extracted text string
        """
        try:
            # Encode content for API
            encoded = base64.b64encode(content).decode("utf-8")

            # Build prompt
            prompt = self._build_ocr_prompt(language_hint)

            # Call Gemini Vision
            response = await self.gemini.generate_with_image(
                prompt=prompt,
                image_data=encoded,
                mime_type=mime_type,
                model=self.vision_model
            )

            return self._clean_extracted_text(response)

        except Exception as e:
            logger.exception(f"OCR extraction failed: {e}")
            return ""

    def _build_ocr_prompt(self, language_hint: Optional[str] = None) -> str:
        """Build OCR extraction prompt."""
        base_prompt = """
        Extract ALL text from this document image accurately.

        Instructions:
        1. Preserve the original text layout and structure
        2. Include all visible text, headers, footers, and captions
        3. For tables, maintain row/column structure using | separators
        4. Preserve paragraph breaks with double newlines
        5. If text is unclear, indicate with [unclear]
        6. Do not add any interpretation or commentary
        """

        if language_hint == "ml":
            base_prompt += "\\n\\nNote: This document may contain Malayalam text. Extract it accurately."
        elif language_hint == "hi":
            base_prompt += "\\n\\nNote: This document may contain Hindi text. Extract it accurately."

        return base_prompt.strip()

    def _clean_extracted_text(self, text: str) -> str:
        """Clean and normalize extracted text."""
        if not text:
            return ""

        # Remove common OCR artifacts
        text = text.replace("\\u200b", "")  # Zero-width space
        text = text.replace("\\ufeff", "")  # BOM

        # Normalize whitespace
        lines = []
        for line in text.split("\\n"):
            cleaned = " ".join(line.split())
            if cleaned:
                lines.append(cleaned)

        return "\\n".join(lines)

    async def extract_from_pdf(
        self,
        content: bytes,
        max_pages: int = 50
    ) -> str:
        """
        Extract text from PDF document.

        For PDFs, we first try text extraction, then fall back to OCR
        for scanned/image PDFs.
        """
        try:
            import fitz  # PyMuPDF

            doc = fitz.open(stream=content, filetype="pdf")
            extracted_pages = []

            for page_num in range(min(len(doc), max_pages)):
                page = doc[page_num]

                # Try text extraction first
                text = page.get_text()

                # If very little text, it might be scanned - use OCR
                if len(text.strip()) < 50:
                    # Convert page to image for OCR
                    pix = page.get_pixmap(dpi=150)
                    img_bytes = pix.tobytes("png")
                    text = await self.extract_text(img_bytes, "image/png")

                if text.strip():
                    extracted_pages.append(f"[Page {page_num + 1}]\\n{text}")

            doc.close()
            return "\\n\\n".join(extracted_pages)

        except Exception as e:
            logger.exception(f"PDF extraction failed: {e}")
            # Fall back to full-document OCR
            return await self.extract_text(content, "application/pdf")

```

```python
"""
Document Classification Service
Classifies documents into KMRL departmental categories
"""

import json
from typing import Dict, Any, Optional
import logging

from ..services.gemini_client import GeminiClient
from ..config.kmrl_structure import KMRL_DEPARTMENTS, DOCUMENT_CATEGORIES
from ..config.settings import settings

logger = logging.getLogger(__name__)

class ClassificationService:
    """
    Classifies documents into KMRL organizational categories.

    Categories include:
    - Engineering drawings
    - Safety circulars
    - Financial reports
    - Operational documents
    - Legal/Compliance documents
    - HR documents
    - Maintenance logs
    - etc.
    """

    def __init__(self):
        self.gemini = GeminiClient()

    async def classify(
        self,
        text: str,
        filename: str,
        mime_type: str
    ) -> Dict[str, Any]:
        """
        Classify document into KMRL categories.

        Args:
            text: Document text content
            filename: Original filename
            mime_type: MIME type

        Returns:
            Classification result with category, subcategory, confidence
        """
        try:
            prompt = self._build_classification_prompt(text, filename)

            response = await self.gemini.generate(
                prompt=prompt,
                temperature=0.1,  # Low temperature for consistency
                response_format="json"
            )

            result = self._parse_classification_response(response)
            result["target_department"] = self._map_to_department(result)

            return result

        except Exception as e:
            logger.exception(f"Classification failed: {e}")
            return {
                "category": "Uncategorized",
                "subcategory": None,
                "classification": "General Document",
                "confidence": 0.0,
                "target_department": "General Administration"
            }

    def _build_classification_prompt(self, text: str, filename: str) -> str:
        """Build classification prompt with KMRL context."""
        categories_json = json.dumps(DOCUMENT_CATEGORIES, indent=2)

        # Truncate text if too long
        max_text_length = 8000
        if len(text) > max_text_length:
            text = text[:max_text_length] + "\\n[... text truncated ...]"

        return f"""
You are a document classification expert for Kochi Metro Rail Limited (KMRL).

Classify the following document into the appropriate category.

Available Categories:
{categories_json}

Document Filename: {filename}

Document Content:
---
{text}
---

Respond with a JSON object containing:
{{
    "category": "Primary category from the list above",
    "subcategory": "Specific subcategory if applicable",
    "classification": "Brief description of document type",
    "confidence": 0.0 to 1.0 confidence score,
    "reasoning": "Brief explanation of classification decision"
}}

Focus on accuracy. If unsure, assign lower confidence.
"""

    def _parse_classification_response(self, response: str) -> Dict[str, Any]:
        """Parse and validate classification response."""
        try:
            # Extract JSON from response
            if "```json" in response:
                response = response.split("```json")[1].split("```")[0]
            elif "```" in response:
                response = response.split("```")[1].split("```")[0]

            result = json.loads(response.strip())

            # Validate required fields
            required = ["category", "confidence"]
            for field in required:
                if field not in result:
                    raise ValueError(f"Missing required field: {field}")

            # Validate category
            if result["category"] not in DOCUMENT_CATEGORIES:
                logger.warning(f"Unknown category: {result['category']}")
                result["category"] = "Uncategorized"
                result["confidence"] = min(result["confidence"], 0.5)

            return result

        except json.JSONDecodeError as e:
            logger.error(f"Failed to parse classification response: {e}")
            return {
                "category": "Uncategorized",
                "subcategory": None,
                "classification": "Parse Error",
                "confidence": 0.0
            }

    def _map_to_department(self, classification: Dict) -> str:
        """Map classification to target KMRL department."""
        category = classification.get("category", "")

        department_mapping = {
            "Engineering": "Engineering & Maintenance",
            "Safety": "Safety & Operations",
            "Financial": "Finance & Accounts",
            "Legal": "Legal & Compliance",
            "HR": "Human Resources",
            "Operations": "Operations",
            "Maintenance": "Engineering & Maintenance",
            "Procurement": "Procurement & Stores",
            "IT": "Information Technology",
            "Admin": "General Administration"
        }

        for key, dept in department_mapping.items():
            if key.lower() in category.lower():
                return dept

        return "General Administration"

```

```python
# filepath: ai-services/src/services/priority_service.py
"""
Priority Scoring Service
Calculates document priority based on content analysis
"""

import json
import re
from datetime import datetime, timedelta
from typing import Dict, Any, List, Optional
import logging

from ..services.gemini_client import GeminiClient

logger = logging.getLogger(__name__)

class PriorityService:
    """
    Calculates document priority scores (0-100).

    Priority Levels:
    - HIGH: 50-100 (urgent attention required)
    - MEDIUM: 30-49 (standard processing)
    - LOW: 0-29 (routine documents)

    Factors considered:
    - Urgency keywords
    - Deadline proximity
    - Document type importance
    - Mentioned authorities/regulations
    - Safety implications
    """

    # Urgency indicators with weights
    URGENCY_KEYWORDS = {
        "urgent": 20,
        "immediate": 25,
        "critical": 25,
        "emergency": 30,
        "deadline": 15,
        "asap": 20,
        "priority": 15,
        "important": 10,
        "attention required": 15,
        "time-sensitive": 20,
        "safety violation": 30,
        "compliance breach": 25,
        "legal notice": 25,
        "court order": 30,
        "government directive": 20,
        "audit": 15,
        "inspection": 15
    }

    # Document types with base priority
    TYPE_PRIORITIES = {
        "Safety Circular": 40,
        "Legal Notice": 45,
        "Compliance Report": 35,
        "Audit Report": 35,
        "Incident Report": 50,
        "Government Directive": 40,
        "Contract": 25,
        "Meeting Minutes": 10,
        "General Correspondence": 5
    }

    def __init__(self):
        self.gemini = GeminiClient()

    async def calculate_priority(
        self,
        text: str,
        classification: Dict[str, Any],
        entities: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """
        Calculate document priority score.

        Args:
            text: Document text
            classification: Classification results
            entities: Extracted entities

        Returns:
            Priority score and breakdown
        """
        try:
            # Calculate component scores
            keyword_score = self._calculate_keyword_score(text)
            type_score = self._calculate_type_score(classification)
            deadline_score = self._calculate_deadline_score(entities)
            ai_score = await self._get_ai_priority_assessment(text, classification)

            # Weighted combination
            total_score = min(100, (
                keyword_score * 0.25 +
                type_score * 0.25 +
                deadline_score * 0.20 +
                ai_score * 0.30
            ))

            # Determine level
            if total_score >= 50:
                level = "HIGH"
            elif total_score >= 30:
                level = "MEDIUM"
            else:
                level = "LOW"

            return {
                "score": round(total_score),
                "level": level,
                "breakdown": {
                    "keyword_score": round(keyword_score),
                    "type_score": round(type_score),
                    "deadline_score": round(deadline_score),
                    "ai_assessment": round(ai_score)
                },
                "triggers": self._identify_triggers(text)
            }

        except Exception as e:
            logger.exception(f"Priority calculation failed: {e}")
            return {
                "score": 25,
                "level": "MEDIUM",
                "breakdown": {},
                "triggers": []
            }

    def _calculate_keyword_score(self, text: str) -> float:
        """Calculate priority based on urgency keywords."""
        text_lower = text.lower()
        score = 0

        for keyword, weight in self.URGENCY_KEYWORDS.items():
            if keyword in text_lower:
                score += weight

        return min(100, score)

    def _calculate_type_score(self, classification: Dict) -> float:
        """Calculate priority based on document type."""
        doc_type = classification.get("classification", "")

        for type_name, priority in self.TYPE_PRIORITIES.items():
            if type_name.lower() in doc_type.lower():
                return priority

        return 15  # Default for unrecognized types

    def _calculate_deadline_score(self, entities: List[Dict]) -> float:
        """Calculate priority based on deadline proximity."""
        today = datetime.now()

        for entity in entities:
            if entity.get("type") in ["deadline", "date", "due_date"]:
                try:
                    # Try to parse the date
                    date_str = entity.get("normalized") or entity.get("value")
                    deadline = self._parse_date(date_str)

                    if deadline:
                        days_until = (deadline - today).days

                        if days_until < 0:
                            return 100  # Overdue!
                        elif days_until <= 1:
                            return 90
                        elif days_until <= 3:
                            return 70
                        elif days_until <= 7:
                            return 50
                        elif days_until <= 14:
                            return 30
                        elif days_until <= 30:
                            return 15

                except Exception as e:
                    logger.debug(f"Could not parse deadline: {e}")

        return 0  # No deadline found

    def _parse_date(self, date_str: str) -> Optional[datetime]:
        """Attempt to parse date string."""
        formats = [
            "%Y-%m-%d",
            "%d-%m-%Y",
            "%d/%m/%Y",
            "%B %d, %Y",
            "%d %B %Y"
        ]

        for fmt in formats:
            try:
                return datetime.strptime(date_str, fmt)
            except ValueError:
                continue

        return None

    async def _get_ai_priority_assessment(
        self,
        text: str,
        classification: Dict
    ) -> float:
        """Get AI-based priority assessment."""
        try:
            # Truncate text
            max_length = 4000
            if len(text) > max_length:
                text = text[:max_length] + "..."

            prompt = f"""
Analyze this document and assess its priority level for KMRL (Kochi Metro Rail Limited).

Document Classification: {classification.get('classification', 'Unknown')}
Department: {classification.get('target_department', 'Unknown')}

Document Text:
---
{text}
---

Consider:
1. Safety implications
2. Legal/compliance requirements
3. Operational impact
4. Financial significance
5. Time sensitivity

Respond with ONLY a JSON object:
{{
    "priority_score": <number 0-100>,
    "reasoning": "<brief explanation>"
}}
"""

            response = await self.gemini.generate(
                prompt=prompt,
                temperature=0.1
            )

            # Parse response
            if "```json" in response:
                response = response.split("```json")[1].split("```")[0]

            result = json.loads(response.strip())
            return float(result.get("priority_score", 25))

        except Exception as e:
            logger.warning(f"AI priority assessment failed: {e}")
            return 25

    def _identify_triggers(self, text: str) -> List[str]:
        """Identify specific priority triggers in text."""
        text_lower = text.lower()
        triggers = []

        for keyword in self.URGENCY_KEYWORDS:
            if keyword in text_lower:
                triggers.append(keyword)

        return triggers[:5]  # Return top 5 triggers

```

### Phase 3: Unified Router Structure (Day 4)

```python
# filepath: ai-services/src/routers/document.py
"""
Document Router - Unified document management endpoints
"""

from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Depends, BackgroundTasks
from fastapi.responses import JSONResponse
from typing import Optional, List
from uuid import UUID, uuid4
import logging

from ..services.document_pipeline import DocumentPipeline
from ..db.supabase_client import get_supabase_client
from ..middleware.auth import get_current_user
from ..schemas.requests import DocumentUploadRequest
from ..schemas.responses import (
    DocumentResponse,
    DocumentListResponse,
    ProcessingStatusResponse
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/documents", tags=["Documents"])

# Initialize pipeline
pipeline = DocumentPipeline()

@router.post("/upload", response_model=DocumentResponse)
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    title: Optional[str] = Form(None),
    description: Optional[str] = Form(None),
    priority_override: Optional[int] = Form(None),
    current_user: dict = Depends(get_current_user)
):
    """
    Upload a new document for processing.

    The document will be:
    1. Stored in S3
    2. Queued for AI processing
    3. Results available via /documents/{id}/status
    """
    supabase = get_supabase_client()

    try:
        # Validate file
        if not file.filename:
            raise HTTPException(status_code=400, detail="Filename required")

        content = await file.read()
        if len(content) == 0:
            raise HTTPException(status_code=400, detail="Empty file")

        if len(content) > 50 * 1024 * 1024:  # 50MB limit
            raise HTTPException(status_code=400, detail="File too large (max 50MB)")

        # Create document record
        document_id = uuid4()
        doc_record = {
            "id": str(document_id),
            "filename": file.filename,
            "original_filename": file.filename,
            "filetype": file.filename.split(".")[-1] if "." in file.filename else "unknown",
            "mime_type": file.content_type,
            "filesize": len(content),
            "status": "UPLOADING",
            "created_by": current_user["id"],
            "created_by_name": current_user.get("full_name"),
            "created_by_email": current_user.get("email"),
            "created_by_department": current_user.get("department"),
            "metadata": {
                "title": title,
                "description": description,
                "priority_override": priority_override
            }
        }

        result = supabase.table("documents").insert(doc_record).execute()

        if not result.data:
            raise HTTPException(status_code=500, detail="Failed to create document record")

        # Queue background processing
        background_tasks.add_task(
            pipeline.process_document,
            document_id=document_id,
            file_content=content,
            filename=file.filename,
            mime_type=file.content_type or "application/octet-stream",
            user_id=UUID(current_user["id"]),
            options={"priority_override": priority_override}
        )

        return DocumentResponse(
            id=str(document_id),
            filename=file.filename,
            status="PROCESSING",
            message="Document uploaded and queued for processing"
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.exception(f"Upload failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/{document_id}", response_model=DocumentResponse)
async def get_document(
    document_id: UUID,
    current_user: dict = Depends(get_current_user)
):
    """Get document details by ID."""
    supabase = get_supabase_client()

    result = supabase.table("documents").select("*").eq(
        "id", str(document_id)
    ).execute()

    if not result.data:
        raise HTTPException(status_code=404, detail="Document not found")

    return result.data[0]

@router.get("/{document_id}/status", response_model=ProcessingStatusResponse)
async def get_processing_status(
    document_id: UUID,
    current_user: dict = Depends(get_current_user)
):
    """Get document processing status."""
    supabase = get_supabase_client()

    # Get document status
    doc_result = supabase.table("documents").select(
        "id, status, processing_id, category, classification, priority_score"
    ).eq("id", str(document_id)).execute()

    if not doc_result.data:
        raise HTTPException(status_code=404, detail="Document not found")

    doc = doc_result.data[0]

    # Get job history
    jobs_result = supabase.table("jobs").select("*").eq(
        "document_id", str(document_id)
    ).order("created_at", desc=True).execute()

    return ProcessingStatusResponse(
        document_id=str(document_id),
        status=doc["status"],
        processing_id=doc.get("processing_id"),
        classification=doc.get("classification"),
        priority_score=doc.get("priority_score"),
        jobs=jobs_result.data or []
    )

@router.get("/", response_model=DocumentListResponse)
async def list_documents(
    status: Optional[str] = None,
    category: Optional[str] = None,
    department: Optional[str] = None,
    priority_min: Optional[int] = None,
    limit: int = 50,
    offset: int = 0,
    current_user: dict = Depends(get_current_user)
):
    """List documents with optional filters."""
    supabase = get_supabase_client()

    query = supabase.table("documents").select("*")

    # Apply filters
    if status:
        query = query.eq("status", status)
    if category:
        query = query.eq("category", category)
    if department:
        query = query.eq("target_department", department)
    if priority_min:
        query = query.gte("priority_score", priority_min)

    # For non-admin users, filter by their documents or department
    if current_user.get("role") not in ["admin", "director"]:
        query = query.or_(
            f"created_by.eq.{current_user['id']},"
            f"target_department.eq.{current_user.get('department', '')}"
        )

    # Pagination
    query = query.order("created_at", desc=True).range(offset, offset + limit - 1)

    result = query.execute()

    return DocumentListResponse(
        documents=result.data or [],
        total=len(result.data or []),
        offset=offset,
        limit=limit
    )

@router.delete("/{document_id}")
async def delete_document(
    document_id: UUID,
    current_user: dict = Depends(get_current_user)
):
    """Delete a document."""
    supabase = get_supabase_client()

    # Check ownership or admin
    doc_result = supabase.table("documents").select(
        "id, created_by, s3_key"
    ).eq("id", str(document_id)).execute()

    if not doc_result.data:
        raise HTTPException(status_code=404, detail="Document not found")

    doc = doc_result.data[0]

    if doc["created_by"] != current_user["id"] and current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")

    # Delete from S3
    if doc.get("s3_key"):
        from ..services.s3_service import S3Service
        s3 = S3Service()
        await s3.delete_file(doc["s3_key"])

    # Delete from database (cascades to entities, embeddings, etc.)
    supabase.table("documents").delete().eq("id", str(document_id)).execute()

    # Delete from Pinecone
    from ..db.pinecone_client import get_pinecone_client
    pinecone = get_pinecone_client()
    pinecone.delete(filter={"document_id": str(document_id)})

    return {"message": "Document deleted successfully"}

@router.post("/{document_id}/reprocess")
async def reprocess_document(
    document_id: UUID,
    background_tasks: BackgroundTasks,
    stages: Optional[List[str]] = None,
    current_user: dict = Depends(get_current_user)
):
    """
    Reprocess a document through specific pipeline stages.

    Available stages: ocr, translate, classify, extract, priority, summarize, embed
    """
    supabase = get_supabase_client()

    # Get document
    result = supabase.table("documents").select("*").eq(
        "id", str(document_id)
    ).execute()

    if not result.data:
        raise HTTPException(status_code=404, detail="Document not found")

    doc = result.data[0]

    # Queue reprocessing
    from ..services.s3_service import S3Service
    s3 = S3Service()

    content = await s3.download_file(doc["s3_key"])

    background_tasks.add_task(
        pipeline.process_document,
        document_id=document_id,
        file_content=content,
        filename=doc["filename"],
        mime_type=doc["mime_type"],
        user_id=UUID(current_user["id"]),
        options={"stages": stages, "reprocess": True}
    )

    return {"message": "Document queued for reprocessing", "stages": stages or "all"}

```

### Phase 4: Final Project Structure

```
ai-services/                          # PRIMARY BACKEND SERVICE
├── .env
├── .env.example
├── requirements.txt
├── Dockerfile
├── docker-compose.yml
├── README.md
│
├── db/
│   ├── __init__.py
│   ├── supabase_client.py           # Supabase connection
│   ├── pinecone_client.py           # Pinecone connection
│   └── migrations/
│       ├── 001_unified_schema.sql   # Combined schema
│       └── 002_add_indexes.sql
│
├── src/
│   ├── __init__.py
│   ├── main.py                      # FastAPI app entry point
│   │
│   ├── config/
│   │   ├── __init__.py
│   │   ├── settings.py              # Environment settings
│   │   ├── kmrl_structure.py        # KMRL org structure
│   │   ├── prompts.py               # AI prompts (from backend)
│   │   └── models.py
│   │
│   ├── middleware/
│   │   ├── __init__.py
│   │   ├── auth.py                  # JWT authentication
│   │   ├── cors.py
│   │   └── rate_limit.py
│   │
│   ├── routers/
│   │   ├── __init__.py
│   │   ├── auth.py                  # Authentication endpoints
│   │   ├── document.py              # Document CRUD + upload
│   │   ├── chat.py                  # RAG chat interface
│   │   ├── search.py                # Document search
│   │   ├── alerts.py                # Alert management
│   │   └── admin.py                 # Admin endpoints
│   │
│   ├── services/
│   │   ├── __init__.py
│   │   ├── document_pipeline.py     # MAIN ORCHESTRATOR
│   │   ├── gemini_client.py         # Gemini API client
│   │   ├── ocr_service.py           # OCR processing
│   │   ├── translation_service.py   # Language translation
│   │   ├── classification_service.py
│   │   ├── extraction_service.py    # Entity extraction
│   │   ├── priority_service.py      # Priority scoring
│   │   ├── summarization_service.py
│   │   ├── embeddings_service.py    # Vector embeddings
│   │   ├── chunking_service.py      # Text chunking
│   │   ├── rag_service.py           # RAG query
│   │   └── s3_service.py            # S3 file storage
│   │
│   ├── schemas/
│   │   ├── __init__.py
│   │   ├── requests.py
│   │   └── responses.py
│   │
│   ├── utils/
│   │   ├── __init__.py
│   │   ├── preprocessing.py
│   │   ├── postprocessing.py
│   │   ├── helpers.py
│   │   └── cache.py
│   │
│   └── email_alerts/
│       ├── __init__.py
│       ├── alert_sender.py
│       ├── content_generator.py
│       ├── department_router.py
│       └── priority_scorer.py
│
├── tests/
│   ├── __init__.py
│   ├── test_pipeline.py
│   ├── test_ocr.py
│   ├── test_classification.py
│   └── test_api.py
│
└── uploads/                          # Temporary upload directory

```

---

## 3. Migration Checklist

### Files to COPY from backend/ to ai-services/:

| Source (backend/) | Destination (ai-services/src/) | Action |
| --- | --- | --- |
| `src/services/classifier.py` | `services/classification_service.py` | Merge & enhance |
| `src/services/extractor.py` | `services/extraction_service.py` | Merge & enhance |
| `src/services/scorer.py` | `services/priority_service.py` | Merge & enhance |
| `src/services/summarizer.py` | `services/summarization_service.py` | Copy & adapt |
| `src/models/vision_ocr.py` | `services/ocr_service.py` | Merge |
| `src/models/language_classifier.py` | `services/translation_service.py` | Merge |
| `src/config/prompts.py` | `config/prompts.py` | Copy |
| `src/utils/cache.py` | `utils/cache.py` | Copy |
| `migrations/*.sql` | `db/migrations/` | Review & merge |

### Files to DELETE (obsolete/duplicate):

```
backend/                              # ENTIRE FOLDER after merge
├── src/routers/                      # Duplicate of ai-services routers
├── src/models/embeddings.py          # Merged into embeddings_service
└── test/                             # Move useful tests to ai-services/tests/

```

### Files to REWRITE:

| File | Reason |
| --- | --- |
| [main.py](http://main.py/) | Add new routers, update middleware |
| [document.py](http://document.py/) | Complete rewrite with pipeline |
| supabase_client.py | Update for new schema |

---

## 4. Complete Pipeline Flow Diagram (Continued)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                     COMPLETE DOCUMENT PROCESSING FLOW                        │
└──────────────────────────────────────────────────────────────────────────────┘

 FRONTEND (Next.js)                    AI-SERVICES (FastAPI)
 ─────────────────                     ───────────────────────

 ┌─────────────┐   POST /upload        ┌─────────────────────────────────────┐
 │  Upload UI  │ ─────────────────────►│  /routers/document.py               │
 └─────────────┘                       │  - Validate file                    │
                                       │  - Create DB record                 │
                                       │  - Queue background task            │
                                       └──────────────┬──────────────────────┘
                                                      │
                                                      ▼
                                       ┌─────────────────────────────────────┐
                                       │  DocumentPipeline.process_document  │
                                       └──────────────┬──────────────────────┘
                                                      │
        ┌─────────────────────────────────────────────┼─────────────────────────
        │                                             │
        ▼                                             ▼
 ┌──────────────┐                      ┌─────────────────────────────────────┐
 │  Stage 1     │                      │  STORAGE LAYER                      │
 │  Hash Check  │                      │  ┌─────────────┐ ┌───────────────┐  │
 │  (SHA256)    │                      │  │   S3/R2     │ │   Supabase    │  │
 └──────┬───────┘                      │  │  (Files)    │ │  (Metadata)   │  │
        │                              │  └─────────────┘ └───────────────┘  │
        ▼                              └─────────────────────────────────────┘
 ┌──────────────┐
 │  Stage 2     │                      ┌─────────────────────────────────────┐
 │  S3 Upload   │─────────────────────►│  documents table                    │
 └──────┬───────┘                      │  document_versions table            │
        │                              │  file_hashes table                  │
        ▼                              └─────────────────────────────────────┘
 ┌──────────────┐
 │  Stage 3     │  Gemini Vision API
 │  OCR         │─────────────────────►  Extract text from images/PDFs
 └──────┬───────┘
        │
        ▼
 ┌──────────────┐
 │  Stage 4     │  Gemini API
 │  Translate   │─────────────────────►  Detect language, translate to EN
 └──────┬───────┘
        │
        ▼
 ┌──────────────┐
 │  Stage 5     │  Gemini API + KMRL Categories
 │  Classify    │─────────────────────►  Assign category, department
 └──────┬───────┘
        │
        ▼
 ┌──────────────┐                      ┌─────────────────────────────────────┐
 │  Stage 6     │                      │  entities table                     │
 │  Extract     │─────────────────────►│  - dates, amounts, names            │
 │  Entities    │                      │  - references, deadlines            │
 └──────┬───────┘                      └─────────────────────────────────────┘
        │
        ▼
 ┌──────────────┐
 │  Stage 7     │  Keywords + AI Assessment
 │  Priority    │─────────────────────►  Score 0-100 (HIGH/MED/LOW)
 └──────┬───────┘
        │
        ▼
 ┌──────────────┐
 │  Stage 8     │  Gemini API
 │  Summarize   │─────────────────────►  Generate executive summary
 └──────┬───────┘
        │
        ▼
 ┌──────────────┐                      ┌─────────────────────────────────────┐
 │  Stage 9     │                      │  VECTOR STORE                       │
 │  Chunk &     │─────────────────────►│  ┌─────────────┐ ┌───────────────┐  │
 │  Embed       │                      │  │  Pinecone   │ │  embeddings   │  │
 └──────┬───────┘                      │  │  (Vectors)  │ │  table (meta) │  │
        │                              │  └─────────────┘ └───────────────┘  │
        ▼                              └─────────────────────────────────────┘
 ┌──────────────┐
 │  Stage 10    │  If priority >= 50
 │  Alerts      │─────────────────────►  Email to department head
 └──────┬───────┘
        │
        ▼
 ┌──────────────┐
 │  COMPLETED   │
 └──────────────┘

```

---

## 5. Recommended Best Practices

### 5.1 Architecture Recommendations

| Approach | Recommendation | Reasoning |
| --- | --- | --- |
| **Monolith vs Microservices** | **Modular Monolith** for now | Single deployment, easier debugging. Split later when scaling needs arise. |
| **API Design** | RESTful with async endpoints | FastAPI native, good for file uploads |
| **Background Tasks** | FastAPI BackgroundTasks + Celery (optional) | Simple tasks use BackgroundTasks, complex workflows use Celery |
| **Database** | Single Supabase instance | Avoid distributed transactions complexity |
| **Vector Store** | Pinecone (managed) | No infrastructure overhead, good performance |
| **File Storage** | Supabase Storage or Cloudflare R2 | Cost-effective, integrated auth |

### 5.2 Code Organization Best Practices

```python
# 1. Use dependency injection for services
# filepath: ai-services/src/dependencies.py

from functools import lru_cache
from .services.document_pipeline import DocumentPipeline
from .services.gemini_client import GeminiClient
from .db.supabase_client import get_supabase_client
from .db.pinecone_client import get_pinecone_client

@lru_cache()
def get_pipeline() -> DocumentPipeline:
    """Singleton pipeline instance."""
    return DocumentPipeline()

@lru_cache()
def get_gemini() -> GeminiClient:
    """Singleton Gemini client."""
    return GeminiClient()

```

```python
# 2. Use Pydantic models for all data
# filepath: ai-services/src/schemas/document.py

from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from uuid import UUID
from enum import Enum

class DocumentStatus(str, Enum):
    UPLOADING = "UPLOADING"
    PROCESSING = "PROCESSING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"

class PriorityLevel(str, Enum):
    HIGH = "HIGH"
    MEDIUM = "MEDIUM"
    LOW = "LOW"

class DocumentCreate(BaseModel):
    filename: str
    title: Optional[str] = None
    description: Optional[str] = None
    priority_override: Optional[int] = Field(None, ge=0, le=100)

class DocumentResponse(BaseModel):
    id: UUID
    filename: str
    status: DocumentStatus
    category: Optional[str] = None
    classification: Optional[str] = None
    target_department: Optional[str] = None
    priority_score: Optional[int] = None
    priority_level: Optional[PriorityLevel] = None
    summary: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class ProcessingStage(BaseModel):
    name: str
    status: str
    duration_ms: Optional[int] = None
    result: Optional[dict] = None
    error: Optional[str] = None

class ProcessingStatusResponse(BaseModel):
    document_id: UUID
    status: DocumentStatus
    processing_id: Optional[str] = None
    stages: List[ProcessingStage] = []
    total_duration_ms: Optional[int] = None

```

```python
# 3. Centralized error handling
# filepath: ai-services/src/middleware/error_handler.py

from fastapi import Request, HTTPException
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
import logging
import traceback

logger = logging.getLogger(__name__)

class ErrorHandlerMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        try:
            response = await call_next(request)
            return response
        except HTTPException:
            raise
        except Exception as e:
            logger.exception(f"Unhandled error: {e}")
            return JSONResponse(
                status_code=500,
                content={
                    "error": "Internal server error",
                    "detail": str(e) if settings.DEBUG else "An error occurred",
                    "request_id": request.state.request_id if hasattr(request.state, 'request_id') else None
                }
            )

```

### 5.3 Environment Configuration

```python
from pydantic_settings import BaseSettings
from typing import Optional
from functools import lru_cache

class Settings(BaseSettings):
    # App
    APP_NAME: str = "DataTrack AI Services"
    DEBUG: bool = False
    API_VERSION: str = "v1"

    # Database
    SUPABASE_URL: str
    SUPABASE_KEY: str
    SUPABASE_SERVICE_KEY: Optional[str] = None

    # Vector Store
    PINECONE_API_KEY: str
    PINECONE_INDEX: str = "datatrack-documents"
    PINECONE_ENVIRONMENT: str = "gcp-starter"

    # AI
    GEMINI_API_KEY: str
    GEMINI_MODEL: str = "gemini-1.5-pro"
    GEMINI_VISION_MODEL: str = "gemini-1.5-flash"

    # Storage
    S3_BUCKET: Optional[str] = None
    S3_ACCESS_KEY: Optional[str] = None
    S3_SECRET_KEY: Optional[str] = None
    S3_ENDPOINT: Optional[str] = None  # For R2/MinIO
    USE_SUPABASE_STORAGE: bool = True

    # Email
    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USER: Optional[str] = None
    SMTP_PASSWORD: Optional[str] = None
    ALERT_FROM_EMAIL: str = "alerts@datatrack.kmrl.in"

    # Security
    JWT_SECRET: str
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRY_HOURS: int = 24

    # Processing
    MAX_FILE_SIZE_MB: int = 50
    ALLOWED_EXTENSIONS: str = "pdf,png,jpg,jpeg,tiff,doc,docx,xls,xlsx"
    OCR_DPI: int = 150
    CHUNK_SIZE: int = 1000
    CHUNK_OVERLAP: int = 200

    class Config:
        env_file = ".env"
        case_sensitive = True

@lru_cache()
def get_settings() -> Settings:
    return Settings()

settings = get_settings()

```

---

## 6. Implementation Timeline

| Phase | Duration | Tasks |
| --- | --- | --- |
| **Phase 1: Schema** | 1 day | Create unified migration, run on Supabase |
| **Phase 2: Core Services** | 2-3 days | Copy & adapt OCR, Classification, Extraction, Priority, Summarization services |
| **Phase 3: Pipeline** | 1-2 days | Implement DocumentPipeline orchestrator |
| **Phase 4: Routers** | 1 day | Update document router, add new endpoints |
| **Phase 5: Testing** | 1-2 days | Unit tests, integration tests, e2e tests |
| **Phase 6: Cleanup** | 1 day | Remove backend/, update documentation |
| **Total** | **7-10 days** |  |

---

## 7. Quick Start Commands

After the merge, here's how to run the unified system:

```powershell
# 1. Navigate to ai-services
cd "D:\\SIH 2025\\DataTrack-KMRL-SIH2025\\ai-services"

# 2. Create virtual environment (if not exists)
python -m venv venv
.\\venv\\Scripts\\Activate.ps1

# 3. Install dependencies (merged requirements)
pip install -r requirements.txt

# 4. Run migrations
# (Execute SQL in Supabase dashboard or via CLI)

# 5. Start the server
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000

# 6. Start the frontend (in another terminal)
cd ..\\client
npm run dev

```

---

## 8. Summary Action Items

### Immediate Actions (This Week):

1. ✅ **Create unified schema** - Copy the SQL I provided to a new migration file
2. ✅ **Copy backend services** - Move classifier, extractor, scorer, summarizer
3. ✅ **Implement DocumentPipeline** - Central orchestrator class
4. ✅ **Update routers** - Integrate pipeline into document endpoints

### After Merge:

1. 🗑️ **Delete backend/ folder** - All logic now in ai-services
2. 📝 **Update README** - Document new architecture
3. 🧪 **Add tests** - Ensure pipeline works end-to-end
4. 🔄 **Update frontend API calls** - Point to unified endpoints

Would you like me to start implementing any specific component? I can create the actual files for the migration.