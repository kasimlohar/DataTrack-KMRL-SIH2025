# DataTrack KMRL - Project Structure

Complete directory structure and file organization for the DataTrack KMRL Document Management System.

```
DataTrack-KMRL-SIH2025/
├── README.md                       # Project overview and quick start
├── SETUP.md                        # Detailed setup instructions
├── DIRECTORY_STRUCTURE.md          # This file
├── .gitignore                      # Root gitignore
├── package.json                    # Root workspace configuration
├── package-lock.json
├── problem_statement.md            # SIH problem statement
├── ERROR_REPORT_RAG_INFINITE_LOOP.md  # Bug fix documentation
│
├── client/                         # Next.js 15 Frontend (TypeScript)
│   ├── package.json
│   ├── package-lock.json
│   ├── next.config.js
│   ├── next-env.d.ts
│   ├── tailwind.config.ts
│   ├── postcss.config.js
│   ├── components.json            # Shadcn/ui configuration
│   ├── tsconfig.json
│   ├── tsconfig.app.json
│   ├── eslint.config.js
│   ├── .gitignore
│   ├── README.md
│   │
│   ├── public/
│   │   ├── robots.txt
│   │   └── logos/
│   │
│   ├── app/                        # Next.js 15 App Router
│   │   ├── layout.tsx             # Root layout
│   │   ├── page.tsx               # Landing page
│   │   ├── globals.css            # Global styles
│   │   │
│   │   ├── (auth)/                # Auth route group
│   │   │   └── login/
│   │   │       └── page.tsx       # Login page
│   │   │
│   │   └── (dashboard)/           # Dashboard route group
│   │       ├── layout.tsx         # Dashboard layout with sidebar
│   │       │
│   │       ├── dashboard/
│   │       │   └── page.tsx       # Main dashboard overview
│   │       │
│   │       ├── upload/
│   │       │   └── page.tsx       # Document upload (images, PDFs, DOC, video, audio)
│   │       │
│   │       ├── document/
│   │       │   └── page.tsx       # Document list/management
│   │       │
│   │       ├── search/
│   │       │   ├── page.tsx       # Document search & browse
│   │       │   └── RagChat.tsx    # RAG chat component
│   │       │
│   │       ├── analytics/
│   │       │   └── page.tsx       # Analytics dashboard (real-time)
│   │       │
│   │       ├── compliance/
│   │       │   └── page.tsx       # Compliance tracking
│   │       │
│   │       └── profile/
│   │           └── page.tsx       # User profile
│   │
│   ├── components/
│   │   ├── DocumentDetailDialog.tsx  # Document detail popup
│   │   │
│   │   ├── alerts/
│   │   │   └── AlertCountdown.tsx # Alert confirmation dialog
│   │   │
│   │   ├── ui/                    # Shadcn/ui components
│   │   │   ├── button.tsx
│   │   │   ├── input.tsx
│   │   │   ├── card.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── toast.tsx
│   │   │   ├── badge.tsx
│   │   │   ├── progress.tsx
│   │   │   ├── tabs.tsx
│   │   │   ├── label.tsx
│   │   │   ├── textarea.tsx
│   │   │   ├── select.tsx
│   │   │   ├── skeleton.tsx
│   │   │   └── alert.tsx
│   │   │
│   │   └── layout/
│   │       └── app-sidebar.tsx    # Application sidebar navigation
│   │
│   ├── lib/
│   │   └── utils.ts               # Utility functions (cn, etc.)
│   │
│   └── hooks/
│       ├── use-mobile.tsx
│       └── use-toast.ts
│
├── ai-services/                    # AI/ML Backend (Python FastAPI)
│   ├── .env                       # Environment variables (GITIGNORED)
│   ├── .env.example               # Environment template
│   ├── .gitignore
│   ├── requirements.txt           # Python dependencies
│   ├── service-account-file.json  # Google Cloud credentials (GITIGNORED)
│   ├── debug_classify.py          # Classification debugging script
│   ├── sample_classify.py         # Classification testing script
│   ├── delete_all_pinecone.py     # Pinecone vector deletion utility
│   │
│   ├── db/                        # Database clients
│   │   ├── __init__.py
│   │   ├── supabase_client.py    # Supabase PostgreSQL client
│   │   ├── pinecone_client.py    # Pinecone vector DB client
│   │   └── supabase_schema.txt   # Database schema (includes priority_score, sent_by_method)
│   │
│   ├── email_alerts/              # Intelligent Alert System
│   │   ├── __init__.py
│   │   ├── ALERT_SYSTEM_OVERVIEW.md  # System documentation
│   │   ├── priority_scorer.py    # Document priority calculation
│   │   ├── department_router.py  # Smart department routing
│   │   ├── content_generator.py  # AI email generation (Gemini)
│   │   ├── alert_sender.py       # Email sending (Resend API)
│   │   └── test_alert_system.py  # Comprehensive test suite
│   │
│   ├── src/
│   │   ├── __init__.py
│   │   ├── main.py               # FastAPI application entry point
│   │   ├── DOCUMENT_CLASSIFICATION.md
│   │   ├── sample_classify.py
│   │   │
│   │   ├── config/
│   │   │   ├── __init__.py
│   │   │   ├── settings.py       # Google Cloud & API configuration
│   │   │   └── models.py         # Pydantic models
│   │   │
│   │   ├── services/             # Business logic services
│   │   │   ├── __init__.py
│   │   │   ├── ocr_service.py           # Google Cloud Vision OCR
│   │   │   ├── classification_service.py # Document classification
│   │   │   ├── extraction_service.py    # Entity extraction
│   │   │   ├── translation_service.py   # Google Translate
│   │   │   ├── document_processor.py    # Main document processor
│   │   │   ├── gemini_client.py         # Gemini AI client
│   │   │   ├── video_analysis_service.py # Video transcription
│   │   │   ├── audio_analysis_service.py # Audio transcription
│   │   │   ├── s3_service.py            # AWS S3 storage
│   │   │   ├── rag_service.py           # RAG query processing
│   │   │   ├── embeddings_service.py    # Text embeddings
│   │   │   └── chunking_service.py      # Enterprise text chunking
│   │   │
│   │   ├── models/               # AI Models
│   │   │   ├── __init__.py
│   │   │   ├── ocr_models.py
│   │   │   ├── document_classifier.py
│   │   │   └── entity_extractor.py
│   │   │
│   │   ├── utils/                # Helper utilities
│   │   │   ├── __init__.py
│   │   │   ├── preprocessing.py
│   │   │   ├── postprocessing.py
│   │   │   ├── helpers.py
│   │   │   └── document_detector.py
│   │   │
│   │   └── routers/              # API endpoints
│   │       ├── __init__.py
│   │       ├── auth.py           # Authentication (login/register)
│   │       ├── ocr.py            # OCR + Classification + Priority Scoring + RAG
│   │       ├── classify.py       # Classification endpoints
│   │       ├── extract.py        # Entity extraction
│   │       ├── document.py       # Document CRUD (list, search, details)
│   │       ├── chat.py           # Chat endpoints
│   │       ├── rag.py            # RAG query endpoints
│   │       └── alerts.py         # Alert countdown API
│   │
│   └── uploads/                  # Temporary file storage (GITIGNORED)
│
└── sample_documents/             # Sample files for testing
    ├── engineering/
    ├── financial/
    ├── hr/
    ├── multilingual/
    └── safety/
```

## 🔑 Key Files Description

### Frontend (Client)

- **app/(dashboard)/search/page.tsx** - Main search interface with RAG chat and document browser
- **app/(dashboard)/analytics/page.tsx** - Real-time analytics dashboard with Supabase data
- **components/DocumentDetailDialog.tsx** - Reusable document detail popup
- **app/(dashboard)/search/RagChat.tsx** - RAG-powered chat component

### Backend (AI Services)

- **src/main.py** - FastAPI server with CORS, all routers registered
- **src/routers/rag.py** - RAG query processing with Pinecone search
- **src/routers/ocr.py** - Document upload with OCR + RAG indexing
- **src/routers/document.py** - Document list/search/details endpoints
- **src/services/rag_service.py** - RAG query logic with citation tracking
- **src/services/chunking_service.py** - Enterprise text chunking algorithm
- **db/supabase_client.py** - Supabase PostgreSQL client
- **db/pinecone_client.py** - Pinecone vector database client

### Configuration

- **.env** (ai-services) - API keys, database credentials (GITIGNORED)
- **.env.local** (client) - Frontend environment variables (GITIGNORED)
- **requirements.txt** - Python dependencies
- **package.json** - Node.js dependencies

## 🚫 Gitignored Files

These files should **NEVER** be committed:

```
# Credentials
service-account-file.json
credentials.json
.env
.env.local

# Dependencies
node_modules/
__pycache__/
venv/

# Build outputs
.next/
dist/
build/

# Temporary
uploads/
.tmp/
```

## 📝 Important Notes

1. **Database Schema**: Check `ai-services/db/supabase_schema.txt` for table structure
2. **API Documentation**: Visit http://localhost:8001/docs when server is running
3. **Sample Documents**: Use `sample_documents/` for testing different document types
4. **Utilities**: `delete_all_pinecone.py` for resetting vector database
5. **Error Logs**: `ERROR_REPORT_RAG_INFINITE_LOOP.md` documents critical bug fixes

## 🔄 Data Flow

```
User Upload → Frontend (Next.js)
            ↓
    AI Services (FastAPI)
            ↓
    ┌───────┴───────┐
    ↓               ↓
  OCR → Translation → Classification
    ↓               ↓
  Chunking → Embeddings
    ↓               ↓
Pinecone     Supabase     S3
(Vectors)   (Metadata)  (Files)
```

## 🧪 Testing Files

- `ai-services/debug_classify.py` - Test classification
- `ai-services/sample_classify.py` - Sample classification examples
- `ai-services/delete_all_pinecone.py` - Reset vector database

## 📚 Documentation Files

- `README.md` - Project overview
- `SETUP.md` - Installation guide
- `DIRECTORY_STRUCTURE.md` - This file
- `problem_statement.md` - SIH challenge details
- `ERROR_REPORT_RAG_INFINITE_LOOP.md` - Bug fix documentation
- `ai-services/src/DOCUMENT_CLASSIFICATION.md` - Classification details
