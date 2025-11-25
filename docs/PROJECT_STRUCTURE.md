# DataTrack-KMRL-SIH2025 - Project Structure

## 📁 Root Level Files
```
├── .gitignore
├── .env.example
├── package.json
├── README.md
├── docker-compose.yml
├── BACKEND_AUDIT_REPORT.md
├── DEMO_CHECKLIST.md
├── DIRECTORY_STRUCTURE.md
├── FIXES.md
├── FRONTEND_BACKEND_INTEGRATION.md
├── INTEGRATION_GUIDE.md
├── INTEGRATION_PROMPT.md
├── INTEGRATION_STATUS.md
├── MANUAL_TEST_CHECKLIST.md
├── OCR_QUICK_REFERENCE.md
├── OCR_QUICK_START.md
├── OCR_VERIFICATION_PLAN.md
├── OCR_VERIFICATION_SUMMARY.md
├── PHASE1_AUDIT_REPORT.md
├── QUICK_START.md
├── UPLOAD_SYNC_TEST_PROMPT.md
└── UPLOAD_SYSTEM_COMPLETE_SUMMARY.md
```

## 📂 Main Directories

### `/client` - Frontend (Next.js 14)
```
client/
├── package.json
├── next.config.js
├── tailwind.config.ts
├── tsconfig.json
├── components.json
├── bun.lockb
├── app/                          # Next.js App Router
│   ├── (auth)/                   # Auth pages (login, register)
│   ├── (dashboard)/              # Dashboard pages
│   │   ├── analytics/
│   │   ├── compliance/
│   │   ├── document/
│   │   ├── documents/
│   │   ├── notifications/
│   │   ├── profile/
│   │   ├── search/
│   │   ├── settings/
│   │   ├── test-upload/
│   │   └── upload/               # Document upload page
│   ├── layout.tsx
│   └── page.tsx
├── components/                   # React components
│   ├── ui/                       # Shadcn/UI components
│   ├── analytics/
│   ├── auth/
│   ├── compliance/
│   ├── dashboard/
│   ├── documents/
│   ├── layout/
│   ├── notifications/
│   ├── search/
│   └── shared/
├── contexts/                     # React contexts
│   ├── AuthContext.tsx
│   └── NotificationContext.tsx
├── hooks/                        # Custom React hooks
│   ├── use-document-upload.ts
│   ├── use-notifications.ts
│   └── use-toast.ts
├── lib/                          # Utilities
│   ├── api.ts
│   ├── supabase/
│   └── utils.ts
├── public/                       # Static assets
│   ├── images/
│   └── fonts/
├── services/                     # API services
│   ├── api.ts
│   ├── auth.ts
│   ├── documents.ts
│   └── notifications.ts
└── types/                        # TypeScript types
    └── api.ts
```

### `/server` - Backend (Node.js + Express)
```
server/
├── package.json
├── tsconfig.json
├── .env                          # Environment variables
├── Dockerfile
├── AI_PIPELINE_TEST_REPORT.md
├── AI_SERVICES_TEST_REPORT.md
├── DATABASE_SETUP.md
├── EMAIL_SETUP_GUIDE.md
├── IMPROVED_OCR_SERVICE_REPORT.md
├── INTEGRATION_PLAN.md
├── NOTIFICATION_IMPLEMENTATION.md
├── NOTIFICATION_SYSTEM_README.md
├── NOTIFICATION_TEST_RESULTS.md
├── OCR_QUICK_START.md
├── config/                       # Google Cloud credentials
│   └── google-cloud-credentials.json
├── db/
│   └── migrations/               # SQL migration files
│       ├── 001_init.sql
│       ├── 002_fix_user_rls.sql
│       ├── 003_analytics_indexes.sql
│       └── 008_create_notifications.sql
├── scripts/                      # Test and utility scripts
│   ├── create-test-user.ts
│   ├── generate-test-token.ts
│   ├── seed-database.ts
│   ├── setup-database.ts
│   ├── test-document-ai.ps1
│   ├── test-enhanced-ocr.ts
│   ├── test-notification-api.ts
│   ├── test-ocr-api.ts
│   ├── test-s3-integration.ts
│   └── websocket-test.html
├── src/
│   ├── app.ts                    # Express app setup
│   ├── index.ts                  # Server entry point
│   ├── config/                   # Configuration
│   │   ├── ai-services.ts
│   │   ├── database.ts
│   │   ├── env.ts
│   │   ├── postgres.ts
│   │   ├── redis.ts
│   │   └── storage.ts
│   ├── controllers/              # Request handlers
│   │   ├── analyticsController.ts
│   │   ├── authController.ts
│   │   ├── dashboardController.ts
│   │   ├── documentController.ts
│   │   ├── notificationController.ts
│   │   ├── searchController.ts
│   │   └── userController.ts
│   ├── jobs/                     # Background jobs
│   │   ├── classificationJob.ts
│   │   ├── documentProcessor.ts
│   │   └── notificationJob.ts
│   ├── middleware/               # Express middleware
│   │   ├── auth.ts
│   │   ├── errorHandler.ts
│   │   ├── rateLimiter.ts
│   │   ├── upload.ts
│   │   └── validation.ts
│   ├── models/                   # Data models
│   │   ├── Document.ts
│   │   ├── Notification.ts
│   │   ├── ProcessingJob.ts
│   │   └── User.ts
│   ├── routes/                   # API routes
│   │   ├── analytics.ts
│   │   ├── auth.ts
│   │   ├── dashboard.ts
│   │   ├── documents.ts
│   │   ├── index.ts
│   │   ├── notifications.ts
│   │   ├── search.ts
│   │   └── users.ts
│   ├── services/                 # Business logic
│   │   ├── aiProcessingService.ts
│   │   ├── analyticsService.ts
│   │   ├── authService.ts
│   │   ├── classificationService.ts
│   │   ├── documentService.ts
│   │   ├── emailService.ts
│   │   ├── entityExtractionService.ts
│   │   ├── notificationIntegration.ts
│   │   ├── notificationService.ts
│   │   ├── ocrService.ts          # OCR processing (Vision API, Document AI)
│   │   ├── priorityCalculationService.ts
│   │   ├── s3Service.ts
│   │   ├── searchService.ts
│   │   ├── storageService.ts
│   │   └── websocketService.ts
│   ├── types/                    # TypeScript definitions
│   │   ├── ai.types.ts
│   │   ├── analytics.types.ts
│   │   ├── api.ts
│   │   ├── auth.ts
│   │   ├── database.types.ts
│   │   ├── document.ts
│   │   ├── processing.ts
│   │   └── user.ts
│   └── utils/                    # Helper functions
│       ├── constants.ts
│       ├── helpers.ts
│       ├── imagePreprocessor.ts
│       ├── language.ts
│       ├── logger.ts
│       ├── priority-calculator.ts
│       └── validation.ts
├── uploads/                      # Uploaded files (local storage)
│   └── 2025/11/                  # Organized by year/month
└── __tests__/                    # Test files
    ├── fixtures/
    ├── integration/
    └── unit/
```

### `/shared` - Shared Types & Schemas
```
shared/
├── package.json
├── tsconfig.json
├── index.ts
└── src/
    ├── constants/                # Shared constants
    │   ├── departments.ts
    │   ├── documentTypes.ts
    │   ├── priorities.ts
    │   └── roles.ts
    ├── schemas/                  # Zod validation schemas
    │   ├── apiSchemas.ts
    │   ├── documentSchema.ts
    │   └── userSchema.ts
    ├── types/                    # Shared TypeScript types
    │   ├── API.ts
    │   ├── Classification.ts
    │   ├── Document.ts
    │   ├── Extraction.ts
    │   ├── index.ts
    │   └── User.ts
    └── utils/                    # Shared utilities
        ├── dateHelpers.ts
        ├── formatting.ts
        └── validation.ts
```

### `/ai-services` - AI Microservices (Python)
```
ai-services/
├── Dockerfile
├── package.json
├── requirements.txt
├── src/
│   ├── __init__.py
│   ├── main.py
│   ├── classification/
│   ├── extraction/
│   ├── ocr/
│   └── utils/
└── tests/
```

### `/data` - Sample & Seed Data
```
data/
├── mock-responses/               # Mock API responses
├── sample-documents/             # Test documents
└── seed-data/                    # Database seed data
```

### `/docs` - Documentation
```
docs/
├── ANALYTICS_IMPLEMENTATION_SUMMARY.md
├── analytics-api.md
├── api-routes.md
├── ARCHITECTURE.md
├── copilot-usage-guide.md
├── database-schema.md
├── FRONTEND_INTEGRATION_GUIDE.md
├── PRD.md
├── prompt-templates.md
├── tech-stack.md
└── Screenshots/
```

### `/deployment` - Deployment Configs
```
deployment/
├── docker/
├── kubernetes/
├── scripts/
└── terraform/
```

### `/lib` - Shared Libraries
```
lib/
└── supabase/
    ├── client.ts
    └── server.ts
```

### `/scripts` - Project Scripts
```
scripts/
├── deploy.sh
├── seed-data.sh
├── setup.sh
├── test-db.js
├── test-db.ts
├── test-upload-e2e.ts
├── tsconfig.json
├── verify-ocr-quick.ps1
└── verify-ocr-system.ps1
```

### `/.github` - GitHub Configs
```
.github/
└── copilot-instructions.md
```

### `/ai-rules` - AI Coding Standards
```
ai-rules/
├── 01-general-coding-standards.md
├── 02-nextjs-patterns.md
├── 03-supabase-conventions.md
├── 04-api-patterns.md
├── 05-react-component-patterns.md
├── 06-state-management.md
├── 07-kmrl-domain-knowledge.md
├── 08-bilingual-support.md
├── 09-common-pitfalls.md
└── 10-demo-readiness.md
```

## 🔑 Key Files by Function

### **Authentication & Authorization**
- `server/src/middleware/auth.ts` - JWT authentication
- `server/src/services/authService.ts` - Auth business logic
- `server/src/controllers/authController.ts` - Auth endpoints
- `client/contexts/AuthContext.tsx` - Frontend auth state

### **Document Management**
- `server/src/controllers/documentController.ts` - Upload, CRUD
- `server/src/services/documentService.ts` - Document business logic
- `server/src/services/storageService.ts` - File storage (S3/Supabase)
- `client/app/(dashboard)/upload/page.tsx` - Upload UI
- `client/app/(dashboard)/documents/page.tsx` - Document list

### **OCR & AI Processing**
- `server/src/services/ocrService.ts` - Google Vision API, Document AI
- `server/src/services/aiProcessingService.ts` - AI pipeline orchestration
- `server/src/services/classificationService.ts` - Document classification
- `server/src/services/entityExtractionService.ts` - Entity extraction
- `server/src/utils/imagePreprocessor.ts` - Image enhancement

### **Search**
- `server/src/services/searchService.ts` - Full-text & semantic search
- `server/src/controllers/searchController.ts` - Search endpoints
- `client/app/(dashboard)/search/page.tsx` - Search UI

### **Analytics & Dashboard**
- `server/src/services/analyticsService.ts` - Analytics calculations
- `server/src/controllers/analyticsController.ts` - Analytics API
- `server/src/controllers/dashboardController.ts` - Dashboard data
- `client/app/(dashboard)/analytics/page.tsx` - Analytics UI
- `client/components/analytics/` - Chart components

### **Notifications**
- `server/src/services/notificationService.ts` - Notification logic
- `server/src/services/websocketService.ts` - Real-time updates
- `server/src/controllers/notificationController.ts` - Notification API
- `client/contexts/NotificationContext.tsx` - Frontend notifications

### **Database**
- `server/db/migrations/001_init.sql` - Main schema
- `server/src/config/database.ts` - Supabase client
- `lib/supabase/client.ts` - Frontend Supabase client

### **Configuration**
- `server/.env` - Backend environment variables
- `client/.env.local` - Frontend environment variables
- `server/src/config/env.ts` - Environment validation
- `server/config/google-cloud-credentials.json` - GCP credentials

## 📊 File Statistics

### Backend (Server)
- **Total Source Files**: ~60 TypeScript files
- **Routes**: 8 route files
- **Controllers**: 7 controllers
- **Services**: 15 services
- **Middleware**: 5 middleware
- **Models**: 4 models
- **Test Scripts**: 20+ test files

### Frontend (Client)
- **Total Source Files**: ~80+ TypeScript/TSX files
- **Pages**: 15+ pages
- **Components**: 50+ components
- **Hooks**: 10+ custom hooks
- **Contexts**: 2 contexts
- **Services**: 4 API services

### Shared
- **Types**: 6 type definition files
- **Schemas**: 3 Zod schema files
- **Constants**: 4 constant files
- **Utils**: 3 utility files

### Documentation
- **Markdown Files**: 30+ documentation files
- **AI Rules**: 10 coding standard files
- **Reports**: 10+ audit/test reports

## 🗄️ Database Tables (Supabase/PostgreSQL)

```
├── user                          # Users
├── document                      # Document metadata
├── document_content              # OCR results & extracted data
├── document_version              # Version history
├── document_compliance           # Compliance tracking
├── document_comment              # Comments & collaboration
├── document_access               # Sharing & permissions
├── notification                  # Notifications
├── user_activity                 # Audit logs
├── processing_job                # Background jobs queue
└── analytics_cache               # Cached analytics data
```

## 🚀 API Endpoints

### Authentication
- `POST /api/auth/login`
- `POST /api/auth/register`
- `POST /api/auth/logout`
- `GET /api/auth/me`

### Documents
- `POST /api/documents/upload`
- `POST /api/documents/batch-upload`
- `GET /api/documents`
- `GET /api/documents/:id`
- `PUT /api/documents/:id`
- `DELETE /api/documents/:id`
- `POST /api/documents/:id/reprocess`

### Search
- `GET /api/search`
- `GET /api/search/semantic`
- `GET /api/search/filters`

### Analytics
- `GET /api/analytics/dashboard`
- `GET /api/analytics/summary`
- `GET /api/analytics/trends`
- `GET /api/analytics/compliance`

### Notifications
- `GET /api/notifications`
- `GET /api/notifications/unread-count`
- `PUT /api/notifications/:id/read`
- `PUT /api/notifications/mark-all-read`

### Dashboard
- `GET /api/dashboard/stats`
- `GET /api/dashboard/recent-documents`
- `GET /api/dashboard/activities`

### Users
- `GET /api/users`
- `GET /api/users/:id`
- `PUT /api/users/:id`

## 🔧 Technology Stack

### Frontend
- Next.js 14 (App Router)
- React 18
- TypeScript
- Tailwind CSS
- Shadcn/UI
- Zustand (State Management)
- React Query
- Socket.io Client

### Backend
- Node.js
- Express.js
- TypeScript
- Supabase (PostgreSQL)
- Google Cloud Vision API
- Google Document AI
- Socket.io
- AWS S3
- Sharp (Image Processing)
- Mammoth (DOCX)
- pdfjs-dist (PDF)

### DevOps
- Docker
- Git
- GitHub Actions (planned)
- Vercel (Frontend)
- Azure (Backend)

## 📝 Notes

- **OCR Stage 1**: ✅ Completed (committed)
- **Frontend-Backend Integration**: 🟡 In Progress
- **Current Branch**: `feature/frontend-backend-integration`
- **Test Coverage**: Manual tests + test scripts
- **Documentation**: Comprehensive (30+ MD files)
