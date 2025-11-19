DataTrack-KMRL-SIH2025/
├── README.md
├── DIRECTORY_STRUCTURE.md
├── .gitignore
├── package.json                    # Root package.json for workspace
├── package-lock.json
├── .env.example
│
├── client/                         # Next.js 15 Frontend (App Router)
│   ├── package.json
│   ├── bun.lockb
│   ├── next.config.js
│   ├── next-env.d.ts
│   ├── tailwind.config.ts
│   ├── postcss.config.js
│   ├── components.json            # Shadcn/ui configuration
│   ├── tsconfig.json
│   ├── tsconfig.app.json
│   ├── eslint.config.js
│   ├── README.md
│   ├── public/
│   │   ├── robots.txt
│   │   └── logos/
│   ├── app/                        # Next.js 15 App Router
│   │   ├── layout.tsx
│   │   ├── page.tsx               # Main landing page
│   │   ├── globals.css
│   │   ├── (auth)/                # Auth route group
│   │   │   └── login/
│   │   │       └── page.tsx
│   │   └── (dashboard)/           # Dashboard route group
│   │       ├── layout.tsx         # Dashboard layout with sidebar
│   │       ├── dashboard/
│   │       │   └── page.tsx       # Main dashboard
│   │       ├── upload/
│   │       │   └── page.tsx       # Document upload with OCR (supports images, PDFs, DOC, video, audio)
│   │       ├── document/
│   │       │   └── page.tsx       # Document management
│   │       ├── search/
│   │       │   └── page.tsx       # Document search
│   │       ├── analytics/
│   │       │   └── page.tsx       # Analytics dashboard
│   │       ├── compliance/
│   │       │   └── page.tsx       # Compliance tracking
│   │       └── profile/
│   │           └── page.tsx       # User profile
│   ├── components/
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
│   │   │   └── alert.tsx
│   │   └── layout/
│   │       └── app-sidebar.tsx    # Main application sidebar
│   ├── lib/
│   │   └── utils.ts               # Utility functions (cn, etc.)
│   └── hooks/
│       ├── use-mobile.tsx
│       └── use-toast.ts
│
├── ai-services/                    # AI/ML processing services (Enhanced with video/audio)
│   ├── .env                       # Environment variables (Google Cloud, Gemini API)
│   ├── .gitignore
│   ├── requirements.txt           # Python dependencies
│   ├── Dockerfile
│   ├── service-account-file.json  # Google Cloud credentials (gitignored)
│   ├── debug_classify.py
│   ├── sample_classify.py
│   ├── test_api.py
│   ├── test_config.py
│   ├── test_server.py
│   ├── src/
│   │   ├── __init__.py
│   │   ├── main.py               # FastAPI server (DataTrack KMRL v2.0)
│   │   ├── DOCUMENT_CLASSIFICATION.md
│   │   ├── sample_classify.py
│   │   ├── config/
│   │   │   ├── __init__.py
│   │   │   ├── settings.py       # Google Cloud configuration
│   │   │   └── models.py
│   │   ├── services/
│   │   │   ├── __init__.py
│   │   │   ├── ocr_service.py
│   │   │   ├── classification_service.py
│   │   │   ├── extraction_service.py
│   │   │   ├── translation_service.py
│   │   │   ├── document_processor.py
│   │   │   ├── gemini_client.py
│   │   │   ├── video_analysis_service.py    # NEW: Video analysis
│   │   │   └── audio_analysis_service.py    # NEW: Audio transcription
│   │   ├── models/
│   │   │   ├── __init__.py
│   │   │   ├── ocr_models.py
│   │   │   ├── document_classifier.py
│   │   │   └── entity_extractor.py
│   │   ├── utils/
│   │   │   ├── preprocessing.py
│   │   │   ├── postprocessing.py
│   │   │   ├── helpers.py
│   │   │   └── document_detector.py
│   │   └── routers/
│   │       ├── __init__.py
│   │       ├── ocr.py            # Enhanced with video/audio support
│   │       ├── classify.py
│   │       ├── extract.py
│   │       ├── document.py
│   │       └── chat.py           # RAG chat endpoint
│   ├── tests/
│   │   ├── test_ocr.py
│   │   ├── test_classification.py
│   │   ├── test_extraction.py
│   │   └── test_document_processing_with_classification.md
│   └── uploads/                  # Temporary file storage
│
