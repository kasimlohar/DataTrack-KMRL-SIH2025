# 🎯 DataTrack KMRL - RAG Implementation Plan

## 🏢 **ARCHITECTURE MODEL: CENTRAL SHARED REPOSITORY**

**Important:** This is a **single organization, shared document repository** system:
- ✅ **ALL documents** stored in **ONE central S3 bucket**
- ✅ **ALL users** (engineers, managers, etc.) can access **ALL documents**
- ✅ **NO multi-tenancy** or department isolation by default
- ✅ **Optional access control** can be added later for sensitive documents using `is_restricted` flag
- ✅ **Goal:** Solve document overload by making all KMRL knowledge searchable and accessible to everyone

---

## 📊 CURRENT STATE ANALYSIS

### ✅ What You Already Have (Working)

#### 1. Frontend (Next.js 15)
- Upload page with drag & drop functionality
- Document processing UI with real-time progress tracking
- File type validation (images, PDFs, DOC, DOCX, video, audio)
- Classification badges and status tracking
- Results panel with OCR text and translation display
- Processing stats dashboard
- Responsive design with TailwindCSS + Shadcn/UI

#### 2. AI Services (FastAPI Python - Port 8001)
- **OCR Processing**: Google Vision API for text extraction
- **Document Classification**: Google Natural Language API
- **Translation Service**: Malayalam ↔ English translation
- **Video/Audio Analysis**: Gemini 2.5 Flash for multimedia processing
- **Chat Endpoint**: RAG capability with LangChain already integrated
- **Gemini API Integration**: Ready and configured

#### 3. Processing Pipeline (Current Flow)
```
File Upload → OCR Extraction → Language Detection → Translation → Classification
     ↓              ↓                    ↓                ↓              ↓
Processing ID   Text Content      'en'/'ml'/'mixed'   English Text   Category
```

**Features:**
- Async classification after initial OCR (non-blocking)
- Real-time progress updates (10% → 30% → 60% → 80% → 100%)
- Error handling with user-friendly messages
- Support for multiple file formats simultaneously

#### 4. Technology Stack
- **Frontend**: Next.js 15, React 18, TypeScript, TailwindCSS
- **Backend**: FastAPI (Python), LangChain
- **AI/ML**: 
  - Google Vision API (OCR)
  - Google Translation API
  - Google Natural Language API (Classification)
  - Gemini 2.5 Flash (Multimodal processing, Chat)
- **File Processing**: python-docx, PyPDF2, python-magic

---

## 🆕 What Needs to Be Added (RAG Features)

### Core Components
1. **Document Storage**: AWS S3 bucket for original files
2. **Vector Database**: Pinecone for embedding storage and similarity search
3. **Relational Database**: Supabase for metadata, users, and chat history
4. **Embedding Pipeline**: Gemini embeddings (768 dimensions)
5. **Search & Retrieval**: Query → Embedding → Pinecone → Supabase → S3

### Integration Points
- Extend existing upload flow to include S3 upload + embedding generation
- Enhance chat endpoint with vector search and source citation
- Add document management API for listing, viewing, and deleting
- Implement user authentication and role-based access control

---

## 🗄️ DATABASE SCHEMA DESIGN

### Supabase Tables

#### 1. Users Table (Single organization user management)
```sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT NOT NULL UNIQUE,
    hashed_password TEXT NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN (
        'station_controller',   -- Front-line operations staff
        'engineer',             -- Rolling stock & track engineers
        'manager',              -- Department managers
        'finance_officer',      -- Procurement & finance team
        'hr',                   -- Human resources personnel
        'safety_officer',       -- Safety & compliance team
        'legal',                -- Legal department
        'admin',                -- Department administrators
        'super_admin'           -- System administrators
    )),
    department TEXT CHECK (department IN (
        'operations',           -- Station operations & control
        'engineering',          -- Technical & infrastructure
        'maintenance',          -- Rolling stock maintenance
        'finance',              -- Financial management
        'hr',                   -- Human resources
        'safety',               -- Safety & regulatory compliance
        'legal',                -- Legal affairs
        'admin'                 -- Administration
    )),
    is_active BOOLEAN DEFAULT true,
    last_login TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_department ON users(department);
CREATE INDEX idx_users_active ON users(is_active);
```

#### 2. Documents Table (Central repository metadata)
```sql
CREATE TABLE documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- File Information
    filename TEXT NOT NULL,
    original_filename TEXT NOT NULL,
    filetype TEXT NOT NULL CHECK (filetype IN (
        'pdf', 'docx', 'doc', 'txt', 'csv', 'xlsx', 'xls',
        'image', 'jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp',
        'video', 'mp4', 'avi', 'mov', 'mkv', 'webm', 'flv',
        'audio', 'mp3', 'wav', 'm4a', 'flac', 'aac', 'ogg'
    )),
    filesize BIGINT NOT NULL,
    mime_type TEXT,
    
    -- Storage Links (Central S3 bucket for entire KMRL)
    s3_object_key TEXT NOT NULL UNIQUE,
    s3_bucket TEXT NOT NULL DEFAULT 'kmrl-central-documents',
    s3_region TEXT DEFAULT 'us-east-1',
    s3_url TEXT NOT NULL,  -- Pre-signed URL for secure access
    
    -- Content Information
    extracted_text TEXT,  -- Full OCR/transcription text
    original_language TEXT CHECK (original_language IN ('en', 'ml', 'mixed', 'unknown')),
    translated_text TEXT,  -- English translation if Malayalam
    
    -- Classification (from existing system)
    classification_label TEXT CHECK (classification_label IN (
        'engineering_drawings',
        'maintenance_jobs',
        'incident_reports',
        'vendor_invoices',
        'purchase_orders',
        'regulatory_directives',
        'environmental_studies',
        'safety_circulars',
        'hr_policies',
        'legal_opinions',
        'board_minutes',
        'technical_manuals',
        'training_materials',
        'compliance_reports',
        'general'
    )),
    classification_confidence FLOAT CHECK (classification_confidence >= 0 AND classification_confidence <= 1),
    department TEXT,  -- Auto-routed department
    priority TEXT CHECK (priority IN ('low', 'medium', 'high', 'critical')),
    
    -- Embedding Information (for RAG)
    chunk_count INTEGER DEFAULT 0,
    embedding_model TEXT DEFAULT 'gemini-embedding-001',
    
    -- Processing Metadata
    processing_id TEXT UNIQUE,  -- Links to ai-services processing
    ocr_method TEXT CHECK (ocr_method IN ('google_vision', 'document', 'gemini_multimodal')),
    ocr_confidence FLOAT,
    processing_time_seconds FLOAT,
    
    -- User & Timestamps
    uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    uploaded_by_name TEXT,
    uploaded_by_role TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Access Control (Optional - for future use if document restrictions needed)
    -- By default, ALL documents are accessible to ALL users (shared repository)
    is_restricted BOOLEAN DEFAULT false,  -- Set to true to restrict access
    allowed_roles TEXT[],  -- Only used if is_restricted = true
    allowed_departments TEXT[],  -- Only used if is_restricted = true
    
    -- Compliance & Regulatory
    is_regulatory BOOLEAN DEFAULT false,
    compliance_deadline DATE,
    tags TEXT[],  -- ['safety', 'urgent', 'regulatory', 'maximo', 'sharepoint', etc.]
    
    -- Metadata from original source
    source_channel TEXT CHECK (source_channel IN ('email', 'maximo', 'sharepoint', 'whatsapp', 'upload', 'scan', 'other')),
    reference_number TEXT,  -- External reference/ticket number
    
    -- Full Text Search (PostgreSQL)
    search_vector tsvector GENERATED ALWAYS AS (
        to_tsvector('english', 
            coalesce(filename, '') || ' ' || 
            coalesce(extracted_text, '') || ' ' ||
            coalesce(translated_text, '') || ' ' ||
            coalesce(classification_label, '') || ' ' ||
            coalesce(array_to_string(tags, ' '), '')
        )
    ) STORED
);

-- Indexes for performance
CREATE INDEX idx_documents_uploaded_by ON documents(uploaded_by);
CREATE INDEX idx_documents_classification ON documents(classification_label);
CREATE INDEX idx_documents_department ON documents(department);
CREATE INDEX idx_documents_created_at ON documents(created_at DESC);
CREATE INDEX idx_documents_filetype ON documents(filetype);
CREATE INDEX idx_documents_s3_key ON documents(s3_object_key);
CREATE INDEX idx_documents_search ON documents USING GIN(search_vector);
CREATE INDEX idx_documents_tags ON documents USING GIN(tags);
CREATE INDEX idx_documents_priority ON documents(priority);
CREATE INDEX idx_documents_regulatory ON documents(is_regulatory) WHERE is_regulatory = true;
CREATE INDEX idx_documents_deadline ON documents(compliance_deadline) WHERE compliance_deadline IS NOT NULL;
```

#### 3. Chat History Table (RAG query history)
```sql
CREATE TABLE chat_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    session_id TEXT NOT NULL,
    
    -- Query Information
    query TEXT NOT NULL,
    query_embedding_id TEXT,  -- Pinecone query vector ID (optional)
    
    -- Response Information
    response TEXT NOT NULL,
    response_confidence FLOAT CHECK (response_confidence >= 0 AND response_confidence <= 1),
    
    -- Source Documents (JSON array of document references)
    sources JSONB,  
    /* Structure:
    [
        {
            "doc_id": "uuid",
            "filename": "maintenance_report.pdf",
            "chunk_text": "relevant excerpt...",
            "chunk_index": 3,
            "relevance_score": 0.92,
            "s3_url": "https://s3.../file.pdf",
            "classification": "maintenance_jobs",
            "page_number": 5
        }
    ]
    */
    source_doc_ids UUID[],  -- Array of document IDs for easy querying
    
    -- Performance Metadata
    response_time_ms INTEGER,
    model_used TEXT DEFAULT 'gemini-2.5-flash',
    tokens_used INTEGER,
    
    -- Feedback
    user_feedback TEXT CHECK (user_feedback IN ('helpful', 'not_helpful', 'partially_helpful')),
    feedback_comment TEXT,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_chat_user ON chat_history(user_id);
CREATE INDEX idx_chat_session ON chat_history(session_id);
CREATE INDEX idx_chat_created ON chat_history(created_at DESC);
CREATE INDEX idx_chat_source_docs ON chat_history USING GIN(source_doc_ids);
CREATE INDEX idx_chat_sources_jsonb ON chat_history USING GIN(sources);
```

#### 4. Document Access Log (Audit trail)
```sql
CREATE TABLE document_access_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action TEXT NOT NULL CHECK (action IN ('view', 'download', 'search', 'delete', 'share')),
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for audit queries
CREATE INDEX idx_access_log_doc ON document_access_log(document_id);
CREATE INDEX idx_access_log_user ON document_access_log(user_id);
CREATE INDEX idx_access_log_created ON document_access_log(created_at DESC);
CREATE INDEX idx_access_log_action ON document_access_log(action);
```

#### 5. Document Sharing Table (Cross-department sharing)
```sql
CREATE TABLE document_shares (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    shared_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    shared_with_user UUID REFERENCES users(id) ON DELETE CASCADE,  -- NULL for department-wide share
    shared_with_department TEXT,
    share_message TEXT,
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_shares_doc ON document_shares(document_id);
CREATE INDEX idx_shares_user ON document_shares(shared_with_user);
CREATE INDEX idx_shares_dept ON document_shares(shared_with_department);
```

---

## 🏗️ ARCHITECTURE INTEGRATION

### Current Flow (Working)
```
Frontend (Port 8080) → ai-services (Port 8001) → OCR/Classification → Response
```

### New RAG Flow (Enhanced)
```
┌─────────────────────────────────────────────────────────────────────┐
│                         DOCUMENT UPLOAD FLOW                         │
└─────────────────────────────────────────────────────────────────────┘

Frontend Upload
      ↓
ai-services (/api/documents/process)
      ↓
┌─────────────────────┐
│  1. OCR Extraction  │ → Google Vision API / Gemini
└─────────────────────┘
      ↓
┌─────────────────────┐
│ 2. Language Detect  │ → 'en' / 'ml' / 'mixed'
└─────────────────────┘
      ↓
┌─────────────────────┐
│  3. Translation     │ → Google Translation (if Malayalam)
└─────────────────────┘
      ↓
┌─────────────────────┐
│ 4. Classification   │ → Google Natural Language API
└─────────────────────┘
      ↓
┌─────────────────────┐
│  5. S3 Upload       │ → Store in central KMRL document bucket
└─────────────────────┘    (Single shared repository for entire company)
      ↓
┌─────────────────────┐
│ 6. Supabase Insert  │ → Store metadata + full text (accessible to all)
└─────────────────────┘
      ↓
┌─────────────────────┐
│  7. Text Chunking   │ → Split into 800-char chunks
└─────────────────────┘
      ↓
┌─────────────────────┐
│ 8. Generate Embed   │ → Gemini Embeddings (768-dim)
└─────────────────────┘
      ↓
┌─────────────────────┐
│ 9. Pinecone Upsert  │ → Store vectors + metadata
└─────────────────────┘
      ↓
Response to Frontend (doc_id, s3_url, classification)


┌─────────────────────────────────────────────────────────────────────┐
│                         RAG QUERY FLOW                               │
└─────────────────────────────────────────────────────────────────────┘

User Query (Frontend)
      ↓
ai-services (/api/chat/query)
      ↓
┌─────────────────────┐
│ 1. Embed Query      │ → Gemini Embeddings
└─────────────────────┘
      ↓
┌─────────────────────┐
│ 2. Vector Search    │ → Pinecone similarity search (top 5 chunks)
└─────────────────────┘
      ↓
┌─────────────────────┐
│ 3. Get Doc Info     │ → Supabase (doc metadata + full text)
└─────────────────────┘
      ↓
┌─────────────────────┐
│ 4. Build Context    │ → Combine relevant chunks + metadata
└─────────────────────┘
      ↓
┌─────────────────────┐
│ 5. Generate Answer  │ → Gemini 2.5 Flash (RAG prompt)
└─────────────────────┘
      ↓
┌─────────────────────┐
│ 6. Get S3 URLs      │ → Pre-signed URLs for source docs
└─────────────────────┘
      ↓
┌─────────────────────┐
│ 7. Save History     │ → Store in chat_history table
└─────────────────────┘
      ↓
Response (Answer + Sources with S3 links + Confidence)
```

---

## 📋 IMPLEMENTATION PHASES

### Phase 1: Infrastructure Setup (Day 1-2)
**No code changes to existing features - Setup only**

#### 1.1 AWS S3 Setup (Central Repository)
- [ ] Create AWS account (if needed)
- [ ] Create **single central S3 bucket**: `kmrl-central-documents`
  - This bucket stores ALL company documents (shared by everyone)
  - No tenant/department folders - flat or date-based structure
- [ ] Configure bucket settings:
  - Enable versioning (important for audit trail)
  - Set up lifecycle rules (archive old documents)
  - Configure CORS for frontend access
  - Enable server-side encryption (AES-256)
- [ ] Create IAM user: `kmrl-s3-access`
- [ ] Attach policy: `AmazonS3FullAccess` (or custom restricted policy)
- [ ] Generate access keys
- [ ] Add to `.env`:
  ```env
  AWS_ACCESS_KEY_ID=AKIA...
  AWS_SECRET_ACCESS_KEY=...
  AWS_BUCKET_NAME=kmrl-central-documents
  AWS_REGION=us-east-1
  ```

#### 1.2 Pinecone Setup (Shared Vector Database)
- [ ] Create Pinecone account at https://www.pinecone.io/
- [ ] Create **single index** for all KMRL documents:
  - Name: `kmrl-rag-embeddings`
  - Dimensions: `768` (Gemini embeddings)
  - Metric: `cosine`
  - Cloud: `AWS`
  - Region: `us-east-1`
  - **No namespaces needed** - all vectors in default namespace
- [ ] Copy API key and host URL
- [ ] Add to `.env`:
  ```env
  PINECONE_API_KEY=pcsk_...
  PINECONE_HOST=https://kmrl-rag-embeddings-xxxxx.svc.aped-4627-b74a.pinecone.io
  PINECONE_INDEX_NAME=kmrl-rag-embeddings
  ```

#### 1.3 Supabase Setup
- [ ] Create Supabase project at https://supabase.com/
- [ ] Create new project: `DataTrack-KMRL`
- [ ] Run all SQL schemas (create tables):
  - users
  - documents
  - chat_history
  - document_access_log
  - document_shares
- [ ] Set up Row Level Security (RLS) policies
- [ ] Get connection credentials
- [ ] Add to `.env`:
  ```env
  SUPABASE_URL=https://xxxxx.supabase.co
  SUPABASE_KEY=eyJ... (anon key)
  SUPABASE_SERVICE_KEY=eyJ... (service_role key)
  ```

#### 1.4 Verify Existing Keys
- [ ] Confirm `GEMINI_API_KEY` is set ✓
- [ ] Confirm `GOOGLE_APPLICATION_CREDENTIALS_JSON` is set ✓

---

### Phase 2: Backend Services (Day 3-5)
**Add new service files without modifying existing working code**

#### 2.1 Create New Service Files

**File: `ai-services/src/services/s3_service.py`**
```python
"""AWS S3 service for central document storage"""
import boto3
import os
from typing import Optional
from datetime import datetime, timedelta

class S3Service:
    def upload_file(self, file_content: bytes, filename: str, 
                    metadata: dict) -> str:
        """Upload file to central KMRL S3 bucket and return object key"""
        # All files go to single central bucket
        # Object key format: YYYY/MM/DD/{uuid}_{filename}
        pass
    
    def get_presigned_url(self, s3_key: str, expiration: int = 3600) -> str:
        """Generate pre-signed URL for secure file access"""
        pass
    
    def delete_file(self, s3_key: str) -> bool:
        """Delete file from S3"""
        pass
```

**File: `ai-services/src/services/supabase_client.py`**
```python
"""Supabase database client for metadata storage"""
from supabase import create_client, Client
import os

class SupabaseClient:
    def __init__(self):
        self.client: Client = create_client(
            os.getenv("SUPABASE_URL"),
            os.getenv("SUPABASE_SERVICE_KEY")
        )
    
    # User operations
    def create_user(self, user_data: dict) -> str:
        pass
    
    def get_user_by_email(self, email: str) -> dict:
        pass
    
    # Document operations
    def create_document(self, doc_data: dict) -> str:
        pass
    
    def get_document(self, doc_id: str) -> dict:
        pass
    
    def list_documents(self, user_id: str, filters: dict) -> list:
        pass
    
    def delete_document(self, doc_id: str) -> bool:
        pass
    
    # Chat history operations
    def save_chat(self, chat_data: dict) -> str:
        pass
    
    def get_chat_history(self, user_id: str, session_id: str) -> list:
        pass
```

**File: `ai-services/src/services/pinecone_client.py`**
```python
"""Pinecone vector database client - Single shared index"""
from pinecone import Pinecone, ServerlessSpec
import os

class PineconeClient:
    def __init__(self):
        self.pc = Pinecone(api_key=os.getenv("PINECONE_API_KEY"))
        self.index = self.pc.Index(
            os.getenv("PINECONE_INDEX_NAME"),
            host=os.getenv("PINECONE_HOST")
        )
        # No namespace needed - all KMRL documents in default namespace
    
    def upsert_vectors(self, vectors: list) -> dict:
        """Insert or update vectors in shared Pinecone index"""
        pass
    
    def search(self, query_vector: list, top_k: int = 5, 
               filter: dict = None) -> list:
        """Search for similar vectors across all KMRL documents"""
        # Filter can be used for role-based restrictions if needed later
        pass
    
    def delete_vectors(self, ids: list) -> dict:
        """Delete vectors by ID"""
        pass
```

**File: `ai-services/src/services/embeddings_service.py`**
```python
"""Gemini embeddings generation service"""
import google.generativeai as genai
import os
from typing import List

class EmbeddingsService:
    def __init__(self):
        genai.configure(api_key=os.getenv("GEMINI_API_KEY"))
    
    def embed_text(self, text: str) -> List[float]:
        """Generate embedding for single text"""
        pass
    
    def embed_batch(self, texts: List[str]) -> List[List[float]]:
        """Generate embeddings for batch of texts"""
        pass
```

**File: `ai-services/src/services/rag_service.py`**
```python
"""Main RAG pipeline orchestration"""
from typing import Dict, Any, List

class RAGService:
    def __init__(self):
        # Initialize all services
        pass
    
    def process_document_for_rag(self, doc_id: str, text: str, 
                                  metadata: dict) -> dict:
        """Process document: chunk → embed → store in Pinecone"""
        pass
    
    def query_documents(self, query: str, user_id: str, 
                        filters: dict = None) -> Dict[str, Any]:
        """RAG query: embed → search → retrieve → generate answer"""
        pass
    
    def delete_document_vectors(self, doc_id: str) -> bool:
        """Delete all vectors for a document"""
        pass
```

**File: `ai-services/src/utils/chunking.py`**
```python
"""Text chunking utilities for RAG"""
from typing import List, Dict

def chunk_text(text: str, chunk_size: int = 800, 
               overlap: int = 200) -> List[Dict[str, Any]]:
    """Split text into overlapping chunks with metadata"""
    pass

def create_chunk_metadata(chunk_text: str, chunk_index: int, 
                          doc_metadata: dict) -> dict:
    """Create metadata for each chunk"""
    pass
```

#### 2.2 Install New Dependencies

**Add to `ai-services/requirements.txt`:**
```txt
# Existing dependencies...

# RAG Dependencies
boto3>=1.34.0              # AWS S3
supabase>=2.3.0            # Supabase client
pinecone-client>=3.0.0     # Pinecone vector DB
google-generativeai>=0.3.0 # Gemini embeddings
```

---

### Phase 3: API Integration (Day 6-8)
**Extend existing endpoints with RAG capabilities**

#### 3.1 Enhance Existing OCR Router

**File: `ai-services/src/routers/ocr.py`**

Add RAG processing after existing OCR flow:
```python
# After classification completes, add:

# Step 5: Upload to central S3 bucket
s3_key = s3_service.upload_file(
    file_content=file_content,
    filename=filename,
    metadata={
        "classification": classification_label,
        "language": language_code,
        "uploaded_by": user_id,
        "uploaded_by_role": user_role,
        "uploaded_at": datetime.now().isoformat()
    }
)
# All documents stored in single central bucket

# Step 6: Store in Supabase
doc_id = supabase_client.create_document({
    "filename": filename,
    "s3_object_key": s3_key,
    "extracted_text": ocr_text,
    "translated_text": translated_text,
    "classification_label": classification_label,
    "original_language": language_code,
    # ... other metadata
})

# Step 7: Process for RAG (async task)
rag_service.process_document_for_rag(
    doc_id=doc_id,
    text=translated_text or ocr_text,
    metadata={
        "filename": filename,
        "classification": classification_label,
        "s3_key": s3_key
    }
)
```

#### 3.2 Enhance Chat Router

**File: `ai-services/src/routers/chat.py`**

Replace simple chat with RAG-powered chat:
```python
@router.post("/query")
async def rag_query(request: ChatRequest, current_user: dict):
    """RAG-powered document query across all KMRL documents"""
    
    # Search across ALL documents in central repository
    # No tenant or department filtering - shared knowledge base
    result = rag_service.query_documents(
        query=request.query,
        user_id=current_user["id"],
        user_role=current_user["role"],
        # Optional: filters can be applied if is_restricted = true
        filters={}
    )
    
    return {
        "answer": result["answer"],
        "confidence": result["confidence"],
        "sources": result["sources"],  # with S3 URLs
        "response_time_ms": result["response_time"]
    }
```

#### 3.3 Create New Documents Router

**File: `ai-services/src/routers/documents.py`**
```python
"""Document management endpoints"""
from fastapi import APIRouter, Depends
from typing import List

router = APIRouter()

@router.get("/documents")
async def list_documents(current_user: dict):
    """List all documents accessible to user"""
    pass

@router.get("/documents/{doc_id}")
async def get_document(doc_id: str, current_user: dict):
    """Get document details"""
    pass

@router.get("/documents/{doc_id}/download")
async def download_document(doc_id: str, current_user: dict):
    """Download original file from S3"""
    pass

@router.delete("/documents/{doc_id}")
async def delete_document(doc_id: str, current_user: dict):
    """Delete document (S3 + Supabase + Pinecone)"""
    pass

@router.get("/documents/search")
async def search_documents(q: str, current_user: dict):
    """Full-text search in documents"""
    pass
```

---

### Phase 4: Frontend Updates (Day 9-11)
**Enhance existing UI with RAG features**

#### 4.1 Update Upload Page

**File: `client/app/(dashboard)/upload/page.tsx`**

Add new progress steps:
```typescript
// Add to processing stages
const stages = [
  "Uploading file...",
  "Extracting text...",
  "Detecting language...",
  "Translating content...",
  "Classifying document...",
  "Storing in cloud...",       // NEW
  "Generating embeddings...",  // NEW
  "Ready for search!"          // NEW
];
```

#### 4.2 Create Enhanced Search Page

**New File: `client/app/(dashboard)/search/page.tsx`**
```typescript
/**
 * Enhanced RAG-powered search interface
 * - Natural language queries
 * - Source citations with S3 links
 * - Document previews
 * - Confidence scores
 */
```

#### 4.3 Create Documents Management Page

**New File: `client/app/(dashboard)/documents/page.tsx`**
```typescript
/**
 * Document library interface
 * - List all uploaded documents
 * - Filter by department, type, date
 * - Download, view, delete actions
 * - Document sharing
 */
```

#### 4.4 Enhance Chat Interface

**File: `client/app/(dashboard)/search/RagChat.tsx`**

Add source display:
```typescript
// Show sources with each response
{response.sources.map(source => (
  <SourceCard
    filename={source.filename}
    excerpt={source.chunk_text}
    relevance={source.relevance_score}
    s3Url={source.s3_url}
    classification={source.classification}
  />
))}
```

---

### Phase 5: Testing & Optimization (Day 12-14)

#### 5.1 Test Cases

**Upload Flow:**
- [ ] Upload PDF document
- [ ] Upload image with Malayalam text
- [ ] Upload video file
- [ ] Upload audio file
- [ ] Verify S3 storage
- [ ] Verify Supabase entry
- [ ] Verify Pinecone vectors

**Search Flow:**
- [ ] Test English query
- [ ] Test Malayalam query
- [ ] Test complex multi-part query
- [ ] Verify source retrieval
- [ ] Verify S3 URLs work
- [ ] Check response quality

**Edge Cases:**
- [ ] Large files (100MB+)
- [ ] Malayalam-only documents
- [ ] Mixed language content
- [ ] Empty/corrupted files
- [ ] Network failures

**Performance:**
- [ ] Query response time < 2s
- [ ] Upload processing < 30s
- [ ] Embedding generation time
- [ ] Concurrent users handling

#### 5.2 Optimization Tasks

- [ ] Implement query caching (Redis)
- [ ] Batch embedding generation
- [ ] Optimize chunk size/overlap
- [ ] Tune Pinecone search parameters
- [ ] Add request rate limiting
- [ ] Implement error retries
- [ ] Add monitoring/logging

---

## 🔧 TECHNICAL SPECIFICATIONS

### Chunking Strategy
```python
CHUNK_SIZE = 800  # characters
CHUNK_OVERLAP = 200  # characters (25% overlap)
MAX_CHUNKS_PER_DOC = 100  # limit for very large docs
MIN_CHUNK_SIZE = 100  # skip chunks smaller than this
```

### Pinecone Vector Metadata Structure (Shared Repository)
```python
{
    # Document identifiers
    "doc_id": "uuid-string",
    "chunk_index": 0,
    
    # Content
    "text": "chunk text content here",
    "text_length": 785,
    
    # Document metadata
    "filename": "maintenance_report_Q3.pdf",
    "filetype": "pdf",
    "classification": "maintenance_jobs",
    "department": "maintenance",  # Relevant department (not access control)
    "priority": "high",
    
    # Storage references (Central bucket)
    "s3_key": "2025/11/20/{uuid}_maintenance_report_Q3.pdf",
    "s3_bucket": "kmrl-central-documents",
    "supabase_doc_id": "uuid-string",
    
    # Upload metadata
    "uploaded_by": "user-uuid",
    "uploaded_by_name": "John Doe",
    "uploaded_by_role": "engineer",
    "upload_date": "2025-11-20T10:30:00Z",
    
    # Language
    "language": "en",
    "has_translation": true,
    
    # Tags for filtering (optional)
    "tags": ["urgent", "maximo", "track-5"],
    "is_regulatory": false,
    
    # Access control (optional - for future use)
    "is_restricted": false  # If true, check allowed_roles in Supabase
}
```

### RAG Query Response Format
```python
{
    "answer": "Generated answer text based on retrieved documents...",
    "confidence": 0.85,  # 0.0 to 1.0
    "sources": [
        {
            "doc_id": "uuid",
            "filename": "maintenance_report.pdf",
            "classification": "maintenance_jobs",
            "department": "maintenance",
            "chunk_text": "Relevant excerpt from document...",
            "chunk_index": 3,
            "relevance_score": 0.92,
            "s3_url": "https://s3.../presigned-url",
            "page_number": 5,  # if available
            "uploaded_by": "John Doe",
            "upload_date": "2025-11-15T09:30:00Z"
        },
        # ... more sources (top 3-5)
    ],
    "response_time_ms": 450,
    "tokens_used": 1250,
    "model": "gemini-2.5-flash"
}
```

### Environment Variables (Complete List)
```env
# Existing (Already configured)
GOOGLE_APPLICATION_CREDENTIALS_JSON={"type":"service_account",...}
GEMINI_API_KEY=AIzaSy...
PORT=8001
DEBUG=true

# New (To be added)
# AWS S3 - Central Document Repository
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY=...
AWS_BUCKET_NAME=kmrl-central-documents
AWS_REGION=us-east-1

# Pinecone
PINECONE_API_KEY=pcsk_...
PINECONE_HOST=https://kmrl-rag-embeddings-xxxxx.svc.aped-4627-b74a.pinecone.io
PINECONE_INDEX_NAME=kmrl-rag-embeddings

# Supabase
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_KEY=eyJ... # anon key
SUPABASE_SERVICE_KEY=eyJ... # service_role key
```

---

## ❓ QUESTIONS TO ANSWER

### 1. AWS Account
- [ ] Do you have an AWS account?
- [ ] Do you have billing/payment method set up?
- [ ] Alternative: Use MinIO (self-hosted S3-compatible storage)?

### 2. Pinecone Account
- [ ] Free tier (100K vectors, 1 index) or paid?
- [ ] Expected number of documents: ___
- [ ] Expected total file size: ___

### 3. Supabase Account
- [ ] Free tier (500MB DB, 1GB storage) or paid?
- [ ] Expected number of users: ___
- [ ] Need for auto-scaling: Yes / No

### 4. User Authentication
- [ ] Implement full auth system (login/register/JWT)?
- [ ] Or simple demo mode with mock users?
- [ ] Integration with existing KMRL identity system?

### 5. Access Control & Document Sharing
- [x] **All documents accessible to all users by default** (shared repository)
- [ ] Need role-based restrictions for sensitive documents later?
- [ ] Document visibility rules (e.g., Board minutes only for managers)?
- [ ] Note: Access control can be implemented later using `is_restricted` flag in Supabase

### 6. Test Data
- [ ] Do you have sample KMRL documents ready?
- [ ] Document types available: ___
- [ ] Languages: English / Malayalam / Both

### 7. Priority Features
Rank from 1 (highest) to 8 (lowest):
- [ ] RAG document search & retrieval
- [ ] Chat interface with source citations
- [ ] Department-specific document routing
- [ ] Compliance deadline tracking
- [ ] User authentication & management
- [ ] Document sharing & collaboration
- [ ] Audit logging
- [ ] Analytics dashboard

### 8. Breaking Changes
- [ ] Keep `/api/documents/process` as-is, add RAG to new endpoint?
- [ ] Or replace existing endpoint with enhanced version?
- [ ] Preference: Parallel endpoints (safe) vs. Single endpoint (clean)

---

## 📝 RECOMMENDED APPROACH

### Strategy: Non-Breaking Integration
1. ✅ **Keep existing features 100% working**
2. ✅ **Add RAG as enhancement layer** on top
3. ✅ **Create parallel endpoints** for comparison
4. ✅ **Gradual rollout** with testing at each phase

### Implementation Order:
```
Phase 1 (Infrastructure) → Test → 
Phase 2 (Services) → Test → 
Phase 3 (API) → Test → 
Phase 4 (Frontend) → Test → 
Phase 5 (Optimization) → Production
```

### Success Criteria:
- [ ] All existing features continue to work
- [ ] RAG search returns relevant results
- [ ] Response time < 2 seconds
- [ ] Source citations are accurate
- [ ] S3 URLs work correctly
- [ ] User can download original documents
- [ ] Chat interface shows sources
- [ ] No data loss or corruption

---

## 🚀 NEXT STEPS

### To Begin Implementation:

1. **Answer the questions above** ☝️
2. **Set up accounts** (AWS, Pinecone, Supabase)
3. **Provide credentials** (we'll add to `.env`)
4. **I'll start with Phase 1** (infrastructure setup)
5. **Test each phase** before moving to next
6. **Deploy incrementally** to production

### Ready to Start? 
Let me know:
- Answers to the questions
- Which phase to start with
- Any concerns or modifications needed

**Once confirmed, we'll begin with Phase 1! 🎯**
