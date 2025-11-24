# DataTrack KMRL - AI-Powered Document Management System

> Smart Document Management System for Kochi Metro Rail Limited (KMRL) with Advanced AI Processing

[![Next.js](https://img.shields.io/badge/Next.js-15.5-black)](https://nextjs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.10+-blue)](https://www.python.org/)

## 🚀 Features

### Document Processing
- **Multi-format OCR:** Extract text from images, PDFs, DOC/DOCX with Google Cloud Vision
- **Video Analysis:** AI-powered video transcription and content analysis using Gemini
- **Audio Analysis:** Audio transcription with speaker detection and timestamps
- **Language Detection:** Auto-detect from 100+ languages
- **Smart Translation:** Malayalam ↔ English translation with context preservation
- **Auto-Classification:** ML-based document categorization (Safety, Financial, Engineering, HR, Operations)

### Search & Retrieval
- **RAG-Powered Chat:** Semantic search with AI-generated responses using Pinecone + Gemini
- **Keyword Search:** Traditional filename-based document search
- **Source Citations:** Every AI response includes clickable document sources
- **Smart Chunking:** Enterprise-grade text chunking with semantic boundaries

### Document Management
- **Cloud Storage:** AWS S3 integration with presigned URLs
- **Metadata Database:** Supabase PostgreSQL with priority scoring and source tracking
- **Vector Database:** Pinecone for semantic search
- **Real-time Updates:** Live document status and processing feedback
- **Analytics Ready:** Priority scores and upload sources stored for comprehensive reporting

### Intelligent Alert System (NEW)
- **Priority Scoring:** Automatic document prioritization (0-100 points) - stored in database for analytics
- **Smart Routing:** Alerts sent only to relevant departments
- **AI-Generated Emails:** Gemini creates subject lines and summaries
- **10-Second Countdown:** User confirmation before sending
- **Non-Blocking:** Zero performance impact on uploads
- **Source Tracking:** Records upload method (user portal, sharepoint, email cc) for auditing

### Analytics & Compliance
- **Real-time Analytics:** Document processing metrics, classification accuracy, department stats
- **Department Insights:** Track document flow across Operations, Finance, HR, Engineering, Safety
- **Performance Monitoring:** Processing time, accuracy rates, query metrics
- **Export Options:** Download reports in multiple formats

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                       Frontend (Next.js 15)                  │
│  React 18 • Tailwind CSS • Shadcn/UI • TypeScript          │
└────────────────┬────────────────────────────────────────────┘
                 │ HTTP/REST
                 ↓
┌─────────────────────────────────────────────────────────────┐
│                   AI Services (FastAPI)                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ OCR Service  │  │ RAG Service  │  │ Classification│     │
│  │ (Vision AI)  │  │ (Gemini)     │  │ Service       │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ Translation  │  │ Audio/Video  │  │ S3 Storage   │     │
│  │ Service      │  │ Analysis     │  │ Service      │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└────────────────┬────────────────────────────────────────────┘
                 │
      ┌──────────┴──────────┬──────────────┐
      ↓                     ↓              ↓
┌──────────┐        ┌──────────┐    ┌──────────┐
│ Supabase │        │ Pinecone │    │   AWS    │
│(Metadata)│        │ (Vectors)│    │   S3     │
└──────────┘        └──────────┘    └──────────┘
```

## 🛠️ Technology Stack

### AI Services (Backend)
- **Framework:** FastAPI 0.115+
- **AI/ML:**
  - Google Cloud Vision API (OCR)
  - Google Cloud Translation API
  - Google Gemini 2.0 Flash (Chat, Video, Audio)
  - Sentence Transformers (Embeddings)
- **Vector DB:** Pinecone (Semantic Search)
- **Database:** Supabase (PostgreSQL)
- **Storage:** AWS S3
- **Email Service:** Resend API (Alert System)
- **Language:** Python 3.10+

### Frontend
- **Framework:** Next.js 15.5 (App Router)
- **UI Library:** React 18
- **Styling:** Tailwind CSS 3.4
- **Components:** Shadcn/UI
- **Language:** TypeScript 5.3+
- **Charts:** Recharts

### Infrastructure
- **Containerization:** Docker
- **Cloud Services:** AWS S3, Google Cloud, Supabase
- **API Communication:** REST, Server-Sent Events (SSE)

## API Endpoints

### Document Processing Endpoint

```
POST /api/documents/process
```

Process a document with OCR, language detection, translation, and classification.

**Parameters:**
- `file`: Document image file
- `ocr_method`: 'document' (recommended) or 'text'
- `target_language`: Language for translation (default: 'en')
- `include_translation`: Whether to include translation in processing (default: false)
- `include_classification`: Whether to include document classification in processing (default: false)

**Response:**
```json
{
  "success": true,
  "data": {
    "processing_info": {
      "filename": "sample.jpg",
      "file_size": 123456,
      "upload_timestamp": "2023-08-15T10:30:15.123Z",
      "processing_id": "a1b2c3d4-e5f6-7890-1234-567890abcdef",
      "processing_time_seconds": 2.45,
      "success": true,
      "errors": []
    },
    "ocr": {
      "text": "Extracted document text...",
      "confidence": 0.98,
      "method": "document",
      "error": null
    },
    "language_detection": {
      "language_code": "en",
      "language_name": "English",
      "confidence": 0.99,
      "error": null
    },
    "translation": {
      "original_text": "Original text...",
      "translated_text": "Translated text...",
      "source_language": "ml",
      "target_language": "en",
      "source_language_name": "Malayalam",
      "target_language_name": "English",
      "error": null
    },
    "classification": {
      "category": "Safety circulars",
      "category_name": "Safety circulars",
      "confidence": 0.85,
      "department": "Safety",
      "priority": "high",
      "priority_score": 70,
      "error": null
    },
    "metadata": {
      "sent_by_method": "user portal",
      "uploaded_by_department": "Safety"
    }
  }
}
```

## 🚀 Quick Start

See [SETUP.md](SETUP.md) for detailed installation instructions.

### Prerequisites
- Python 3.10+
- Node.js 18+
- Google Cloud Account (Vision, Translation APIs)
- Gemini API Key
- AWS Account (S3)
- Supabase Account
- Pinecone Account

### Basic Setup

```bash
# 1. Clone the repository
git clone https://github.com/kasimlohar/DataTrack-KMRL-SIH2025.git
cd DataTrack-KMRL-SIH2025

# 2. Set up AI Services
cd ai-services
pip install -r requirements.txt
cp .env.example .env  # Configure your API keys
python src/main.py    # Starts on http://localhost:8001

# 3. Set up Frontend
cd client
npm install
cp .env.local.example .env.local  # Configure API URLs
npm run dev           # Starts on http://localhost:8080
```

## 📚 Documentation

- **[SETUP.md](SETUP.md)** - Complete setup and installation guide
- **[DIRECTORY_STRUCTURE.md](DIRECTORY_STRUCTURE.md)** - Project structure overview
- **[API Documentation](http://localhost:8001/docs)** - Interactive API docs (when server is running)

## 🎯 Key Endpoints

### Document Processing
- `POST /api/document/process` - Upload and process documents
- `GET /api/document/{id}` - Get document details
- `GET /api/document/list` - List recent documents (with filters)
- `GET /api/document/search` - Search documents by filename

### RAG & Chat
- `POST /api/rag/query` - Semantic search with AI responses
- `POST /api/chat/message` - Chat with document context

### Analytics
- `GET /api/analytics/overview` - Dashboard metrics
- `GET /api/analytics/timeline` - Document processing timeline
- `GET /api/analytics/languages` - Language distribution

## 🧪 Testing

```bash
# AI Services tests
cd ai-services
pytest tests/

# Frontend (when implemented)
cd client
npm test
```

## 📦 Project Structure

```
DataTrack-KMRL-SIH2025/
├── ai-services/          # FastAPI backend (Python)
│   ├── src/
│   │   ├── routers/     # API endpoints
│   │   ├── services/    # Business logic
│   │   ├── models/      # Data models
│   │   └── config/      # Configuration
│   ├── db/              # Database clients
│   └── requirements.txt
│
├── client/              # Next.js frontend (TypeScript)
│   ├── app/            # App Router pages
│   ├── components/     # React components
│   └── lib/            # Utilities
│
└── docs/               # Documentation
