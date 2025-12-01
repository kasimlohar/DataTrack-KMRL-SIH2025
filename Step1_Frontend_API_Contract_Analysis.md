Collecting workspace information# Comprehensive Frontend API Contract Analysis

## Executive Summary

After thorough analysis of the frontend codebase, I found **ONE real API integration point** - the RAG chat feature in `client/app/(dashboard)/chat/RagChat.tsx`. The rest of the frontend uses mock data. Additionally, there's a complete API client library in api.ts that's **already implemented but not being used** by most pages.

---

## 1. API Call Audit Results

### Files Scanned & Results:

#### ✅ Real API Calls Found:

**1. `client/app/(dashboard)/chat/RagChat.tsx` - Line 138-150**
```typescript
const fetchChatResponse = async (message: string) => {
  const response = await fetch('http://localhost:8001/api/chat/message', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ message }),
  });
  
  return await response.json();
};
```

**Endpoint:** `POST http://localhost:8001/api/chat/message`
**Request:** `{ message: string }`
**Expected Response:** 
```typescript
{
  response: string;
  sources?: Array<{
    document_id: string;
    filename: string;
    classification: string;
    target_department: string;
    relevance_score: number;
    s3_key: string;
    s3_url?: string;
  }>;
  confidence?: number;
}
```

#### ❌ No API Calls (Using Mock Data):

- `client/app/(dashboard)/upload/page.tsx` - Line 86: Uses mock upload simulation
- `client/app/(dashboard)/search/page.tsx` - No API calls, hardcoded documents
- `client/app/(dashboard)/dashboard/page.tsx` - No API calls, static mock data
- [`client/app/(dashboard)/document/[id]/page.tsx`](client/app/(dashboard)/document/[id]/page.tsx) - No API calls, single mock document
- `client/app/(dashboard)/analytics/page.tsx` - No API calls, hardcoded charts
- `client/app/(dashboard)/users/page.tsx` - No API calls, mock user list
- `client/app/(dashboard)/compliance/page.tsx` - No API calls, static metrics
- `client/app/(dashboard)/settings/page.tsx` - No API calls, local state only
- `client/app/(dashboard)/profile/page.tsx` - No API calls, mock profile data

---

## 2. Existing API Client Library (api.ts)

### 🎯 CRITICAL FINDING: Complete API Client Already Exists!

The api.ts file contains a **fully implemented, typed API client** that matches the ai-services backend structure. This is ready to use - pages just need to be updated to call it.

### API Client Structure:

#### Authentication Endpoints (Lines 31-130)

```typescript
interface LoginCredentials {
  email: string;
  password: string;
}

interface RegisterData {
  email: string;
  password: string;
  full_name: string;
  department?: string;
  role?: string;
}

interface AuthResponse {
  access_token: string;
  token_type: string;
  user: UserResponse;
}

// Implemented Methods:
api.register(data: RegisterData): Promise<AuthResponse>
api.login(credentials: LoginCredentials): Promise<AuthResponse>
api.logout(): Promise<void>
api.verifyToken(): Promise<boolean>
api.getCurrentUserInfo(): Promise<UserResponse>
```

**Endpoints Called:**
- `POST /api/auth/register` - Line 40
- `POST /api/auth/login` - Line 56
- `POST /api/auth/verify-token` - Line 79 (for token verification)

#### Document Operations (Lines 132-156)

```typescript
api.uploadDocument(
  file: File,
  options: {
    ocr_method?: string;
    include_translation?: boolean;
    target_language?: string;
  }
): Promise<any>
```

**Endpoint Called:**
- `POST /api/documents/process` - Line 148
- Uses FormData with file + options
- Includes JWT token authentication if available

---

## 3. ai-services Backend Router Analysis

### Implemented Endpoints in routers:

#### 1. Authentication Router (auth.py) - Lines 0-150+

**Base Path:** `/api/auth`

```python
@router.post("/register")
async def register(request: RegisterRequest) -> LoginResponse
# Request: { email, password, full_name, department?, role? }
# Response: { success, access_token, token_type, user, expires_at }

@router.post("/login")
async def login(request: LoginRequest) -> LoginResponse
# Request: { email, password }
# Response: { success, access_token, token_type, user, expires_at }

@router.post("/verify-token")
async def verify_token(credentials: HTTPAuthorizationCredentials)
# Headers: Authorization: Bearer <token>
# Response: { valid: bool, user: dict }

@router.get("/me")
async def get_current_user(current_user: dict)
# Headers: Authorization: Bearer <token>
# Response: User object
```

**Status:** ✅ Fully implemented, matches frontend API client expectations

---

#### 2. Document Router (document.py) - Lines 24-170+

**Base Path:** `/api/document`

```python
@router.post("/process")
async def process_document(file: UploadFile) -> dict
# Request: FormData with file
# Response: { success, document_id, filename, status, ... }

@router.get("/list")
async def list_documents(
  limit: int = 20,
  department?: str,
  filetype?: str,
  classification?: str
) -> dict
# Query params for filtering
# Response: { success, documents: [...], total }

@router.get("/search")
async def search_documents_by_filename(query: str, limit: int = 20)
# Query: ?query=<filename>&limit=20
# Response: { success, documents: [...] }
```

**Status:** ⚠️ Partial - Has upload & list, missing:
- GET `/documents/{id}` - Document detail
- DELETE `/documents/{id}` - Delete document
- PUT `/documents/{id}` - Update document metadata
- GET `/documents/{id}/status` - Real-time processing status

---

#### 3. OCR Router (ocr.py) - Lines 83-670+

**Base Path:** `/api/documents` (overlaps with document router!)

```python
@router.post("/process")
async def process_document(
  file: UploadFile,
  ocr_method: str = "document",
  include_translation: bool = False,
  target_language: str = "en",
  current_user: dict = optional
) -> dict
# Comprehensive document processing with:
# - OCR (images, PDFs, DOCX)
# - Video analysis (Gemini)
# - Audio analysis (Gemini)
# - Translation
# - S3 upload
# - Database storage
# - RAG embedding & indexing

@router.post("/classify/{processing_id}")
async def classify_document(processing_id: str, text_data: dict)
# Classification after OCR
```

**Status:** ✅ Sophisticated implementation
**Issue:** ⚠️ Path conflict with document.py - both use `/api/documents/process`

---

#### 4. RAG Router (rag.py) - Lines 40-150+

**Base Path:** `/api/rag`

```python
@router.post("/search")
async def search_documents(
  request: SearchRequest,
  current_user: dict
) -> dict
# Request: { query, top_k, department_filter?, classification_filter? }
# Response: { success, chunks: [...], sources: [...] }

@router.post("/query")
async def query_rag(
  request: QueryRequest,
  current_user: dict
) -> dict
# Request: { query, top_k?, filters? }
# Response: { success, answer, sources, confidence }
```

**Status:** ✅ Fully implemented RAG search

---

#### 5. Chat Router (chat.py) - Lines 156-200+

**Base Path:** `/api/chat`

```python
@router.post("/message")
async def message_only_chat(request: SimpleMessageRequest) -> ChatResponse
# Request: { message: string }
# Response: { response, sources, confidence, session_id }

@router.post("/simple")
async def simple_chat(request: SimpleChatRequest, current_user: dict)
# Request: { query, session_id? }
# Response: { success, response, session_id, sources }
```

**Status:** ✅ Implemented - **This is what RagChat.tsx calls!**

---

#### 6. Classification Router (`classify.py`) - Not fully visible

**Base Path:** `/api/classification`

Likely endpoints (based on naming):
- `POST /api/classification/document` - Classify document text

**Status:** ⚠️ Implementation not confirmed

---

#### 7. Entity Extraction Router (extract.py) - Lines 16-450+

**Base Path:** `/api/extract`

```python
@router.post("/entities")
async def extract_entities(
  text: str,
  language: str = "en",
  entities?: List[str]
) -> dict
# Extract named entities from text

@router.post("/key-value-pairs")
async def extract_key_value_pairs(text: str, language: str = "en")
# Extract structured key-value data

@router.post("/tables")
async def extract_tables(
  file: UploadFile,
  include_table_text: bool = True,
  include_raw_data: bool = False
)
# Extract tables from documents

@router.post("/forms")
async def extract_form_fields(
  file: UploadFile,
  form_template?: str
)
# Extract form field data
```

**Status:** ✅ Comprehensive extraction capabilities

---

#### 8. Alerts Router (alerts.py) - Lines 44-100+

**Base Path:** `/api/alerts` (or `/alerts` - prefix unclear)

```python
@router.get("/pending")
async def get_all_pending_alerts() -> dict
# Response: { success, data: { pending_count, alerts: [...] } }

# Other endpoints likely exist for:
# - POST /send - Send alert
# - GET /{id} - Get alert details
# - PUT /{id} - Update alert status
```

**Status:** ⚠️ Partial visibility, alert system exists

---

## 4. API Compatibility Matrix

| Category | Endpoint | Frontend Calls | ai-services Implements | Status | Recommended Action |
|----------|----------|---------------|------------------------|--------|-------------------|
| **Authentication** |
| Register | `POST /api/auth/register` | ✅ `api.ts:40` | ✅ auth.py | 🟢 Match | **KEEP** - Already working |
| Login | `POST /api/auth/login` | ✅ `api.ts:56` | ✅ auth.py | 🟢 Match | **KEEP** - Already working |
| Verify Token | `POST /api/auth/verify-token` | ✅ `api.ts:79` | ✅ auth.py | 🟢 Match | **KEEP** - Already working |
| Get Current User | `GET /api/auth/me` | ✅ `api.ts:88` | ✅ auth.py | 🟢 Match | **KEEP** - Already working |
| Logout | N/A | ✅ `api.ts:73` | ❌ Client-side only | 🟡 Partial | **ADD** server-side session invalidation |
| **Document Management** |
| Upload Document | `POST /api/documents/process` | ✅ `api.ts:148` | ✅ `ocr.py:83` | 🟢 Match | **KEEP** - Already working |
| List Documents | `GET /api/document/list` | ❌ Not called | ✅ `document.py:79` | 🟡 Exists | **UPDATE** frontend to use this |
| Get Document by ID | `GET /api/documents/{id}` | ❌ Not called | ❌ Missing | 🔴 Gap | **CREATE** - Critical for detail page |
| Search Documents | `GET /api/document/search` | ❌ Not called | ✅ `document.py:150+` | 🟡 Exists | **UPDATE** frontend to use this |
| Update Document | `PUT /api/documents/{id}` | ❌ Not called | ❌ Missing | 🔴 Gap | **CREATE** - For editing metadata |
| Delete Document | `DELETE /api/documents/{id}` | ❌ Not called | ❌ Missing | 🔴 Gap | **CREATE** - For document management |
| Get Processing Status | `GET /api/documents/{id}/status` | ❌ Not called | ❌ Missing | 🔴 Gap | **CREATE** - For real-time progress |
| **RAG & Search** |
| RAG Chat | `POST /api/chat/message` | ✅ `RagChat.tsx:138` | ✅ `chat.py:156` | 🟢 Match | **KEEP** - Already working! |
| RAG Search | `POST /api/rag/search` | ❌ Not called | ✅ `rag.py:40` | 🟡 Exists | **UPDATE** search page to use |
| RAG Query | `POST /api/rag/query` | ❌ Not called | ✅ `rag.py:90+` | 🟡 Exists | **OPTIONAL** - Alternative to chat |
| Chat History | `GET /api/chat/history` | ❌ Not called | ❌ Not visible | 🔴 Gap | **CREATE** if needed for sessions |
| **Entity Extraction** |
| Extract Entities | `POST /api/extract/entities` | ❌ Not called | ✅ `extract.py:16` | 🟡 Exists | **USE** in document detail page |
| Extract Tables | `POST /api/extract/tables` | ❌ Not called | ✅ `extract.py:197` | 🟡 Exists | **USE** for structured docs |
| Extract Forms | `POST /api/extract/forms` | ❌ Not called | ✅ `extract.py:333` | 🟡 Exists | **USE** for form processing |
| **Analytics & Dashboard** |
| Dashboard Stats | `GET /api/analytics/dashboard` | ❌ Not called | ❌ Missing | 🔴 Gap | **CREATE** - Aggregate from DB |
| Compliance Metrics | `GET /api/analytics/compliance` | ❌ Not called | ❌ Missing | 🔴 Gap | **CREATE** - Calculate from docs |
| Analytics Charts | `GET /api/analytics/timeline` | ❌ Not called | ❌ Missing | 🔴 Gap | **CREATE** - Time-series data |
| **User Management** |
| List Users | `GET /api/users` | ❌ Not called | ❌ Missing | 🔴 Gap | **CREATE** - Admin only |
| Get User | `GET /api/users/{id}` | ❌ Not called | ❌ Missing | 🔴 Gap | **CREATE** |
| Update User | `PUT /api/users/{id}` | ❌ Not called | ❌ Missing | 🔴 Gap | **CREATE** - Admin only |
| Delete User | `DELETE /api/users/{id}` | ❌ Not called | ❌ Missing | 🔴 Gap | **CREATE** - Admin only |
| User Activity | `GET /api/users/{id}/activity` | ❌ Not called | ❌ Missing | 🔴 Gap | **CREATE** for audit logs |
| **Alerts & Notifications** |
| Get Pending Alerts | `GET /api/alerts/pending` | ❌ Not called | ✅ `alerts.py:44` | 🟡 Exists | **UPDATE** dashboard to use |
| Send Alert | `POST /api/alerts/send` | ❌ Not called | ⚠️ Likely exists | 🟡 Exists | **VERIFY** & document |
| Mark as Read | `PUT /api/notifications/{id}/read` | ❌ Not called | ❌ Missing | 🔴 Gap | **CREATE** for notification system |
| **Settings & Configuration** |
| Get Settings | `GET /api/settings` | ❌ Not called | ❌ Missing | 🔴 Gap | **CREATE** - System config |
| Update Settings | `PUT /api/settings` | ❌ Not called | ❌ Missing | 🔴 Gap | **CREATE** - Admin only |
| Get Profile | `GET /api/profile` | ❌ Not called | ⚠️ Similar to `/auth/me` | 🟡 Partial | **MERGE** with `/auth/me` |
| Update Profile | `PUT /api/profile` | ❌ Not called | ❌ Missing | 🔴 Gap | **CREATE** for user settings |

### Legend:
- 🟢 **Match** - Frontend client & backend implementation align perfectly
- 🟡 **Exists** - Backend implements it but frontend doesn't use it
- 🔴 **Gap** - Neither frontend nor backend has this
- ⚠️ **Partial** - Partial implementation or unclear status

---

## 5. TypeScript Interface Analysis (API Contracts)

### Defined in api.ts:

```typescript
// Lines 8-30: Authentication Types
interface LoginCredentials {
  email: string;
  password: string;
}

interface RegisterData {
  email: string;
  password: string;
  full_name: string;
  department?: string;
  role?: string;
}

interface UserResponse {
  id: string;
  email: string;
  full_name: string;
  role: string;
  department?: string;
  is_active: boolean;
  created_at: string;
}

interface AuthResponse {
  access_token: string;
  token_type: string;
  user: UserResponse;
}
```

### Defined in index.ts:

```typescript
// Lines 1-36: Shared Types (NOT USED by frontend currently!)
export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  department?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Document {
  id: string;
  title: string;
  filename: string;
  category: string;
  department: string;
  uploadedBy: string;
  uploadDate: Date;
  status: string;
  tags?: string[];
  metadata?: Record<string, any>;
}

export interface Notification {
  id: string;
  userId: string;
  type: string;
  message: string;
  read: boolean;
  createdAt: Date;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface UploadResponse {
  documentId: string;
  filename: string;
  size: number;
  processingStatus: string;
}

export interface SearchQuery {
  q?: string;
  category?: string;
  department?: string;
  dateFrom?: string;
  dateTo?: string;
  limit?: number;
  offset?: number;
}
```

**⚠️ CRITICAL ISSUE:** The `shared/types` are defined but **NOT imported or used** by the frontend pages! They're using inline mock objects instead.

---

## 6. Path Conflicts & Issues

### 🚨 Critical Path Conflict:

**Both routers use the same path:**
- document.py - Line 24: `@router.post("/process")`
- ocr.py - Line 83: `@router.post("/process")`

**Result:** One will override the other depending on router registration order in main.py

**Current Registration Order (Lines 42-50):**
```python
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(rag.router, prefix="/api/rag", tags=["RAG & Search"])
app.include_router(alerts.router)  # ⚠️ No prefix!
app.include_router(classify.router)
app.include_router(chat.router)
app.include_router(document.router)
app.include_router(extract.router)
app.include_router(ocr.router)
```

**Issue:** `ocr.router` is registered AFTER `document.router`, so OCR's `/process` likely overrides document's `/process`.

**Recommendation:**
1. **Rename** document.py's `/process` to `/upload` or `/submit`
2. **OR** merge document.py into ocr.py since OCR router is more comprehensive
3. **OR** give `ocr.router` a unique prefix like `/api/ocr`

---

## 7. Frontend Pages Using Mock Data (Need Updates)

### Pages to Update:

#### 1. Upload Page (page.tsx)
**Current:** Lines 86-110 - Mock upload simulation with setTimeout
**Needs:**
- Replace mock upload with `api.uploadDocument(file, options)`
- Add real progress tracking via WebSocket or polling
- Display actual OCR/classification results from response
- Store returned document ID for navigation to detail page

**Expected API Response:**
```typescript
{
  success: boolean;
  document_id: string;
  filename: string;
  status: "processing" | "completed" | "failed";
  s3_key?: string;
  processing_stages: {
    ocr: { status, progress? },
    translation: { status, progress? },
    classification: { status, progress? },
    // ...
  }
}
```

---

#### 2. Dashboard Page (page.tsx)
**Current:** Lines 27-60 - Hardcoded mock statistics
**Needs:**
- **NEW ENDPOINT:** `GET /api/analytics/dashboard`
- Should return:
  ```typescript
  {
    totalDocuments: number;
    processingQueue: number;
    activeUsers: number;
    complianceRate: number;
    documentStats: Array<{ name: string; value: number }>;
    complianceData: Array<{ name: string; value: number; color: string }>;
    recentDocuments: Array<{ id, title, uploadDate, status }>;
    recentActivity: Array<{ user, action, document, time }>;
  }
  ```

---

#### 3. Document Detail Page (page.tsx)
**Current:** Lines 48-75 - Single hardcoded mock document
**Needs:**
- **NEW ENDPOINT:** `GET /api/documents/{id}`
- Should return full document object with:
  - Basic metadata (filename, size, upload date, etc.)
  - OCR extracted text
  - Classification results
  - Extracted entities
  - Priority score
  - Summary (if generated)
  - S3 download URL
  - Processing status history

**Expected Response:**
```typescript
{
  success: boolean;
  document: {
    id: string;
    filename: string;
    title: string;
    type: string;
    department: string;
    category: string;
    classification: string;
    uploadedBy: string;
    uploadDate: string;
    modifiedDate: string;
    size: string;
    tags: string[];
    status: "processing" | "completed" | "failed";
    compliance: boolean;
    priorityScore: number;
    summary?: string;
    extractedText?: string;
    extractedEntities: Array<{
      type: string;
      value: string;
      confidence: number;
    }>;
    s3Key: string;
    downloadUrl: string;
    version: string;
    retentionPeriod?: string;
    nextReview?: string;
  }
}
```

---

#### 4. Search/Browse Page (page.tsx)
**Current:** Lines 35-70 - Hardcoded document array
**Needs:**
- Use existing `GET /api/document/search?query=<q>&limit=20` from document.py
- **OR** use `POST /api/rag/search` for semantic search
- Add filters for:
  - Department
  - Classification
  - Date range
  - File type
- Support both keyword and semantic search modes

**Existing Endpoint Response:**
```typescript
{
  success: boolean;
  documents: Array<Document>;
  total?: number;
}
```

---

#### 5. Analytics Page (page.tsx)
**Current:** Lines 35-95 - Mock KPI and chart data
**Needs:**
- **NEW ENDPOINT:** `GET /api/analytics/performance`
- Should return:
  ```typescript
  {
    kpis: {
      avgProcessingTime: string;
      accuracyRate: string;
      costSavings: string;
      documentsPerHour: string;
    };
    documentTrends: Array<{ month, processed, accuracy }>;
    categoryDistribution: Array<{ category, count, percentage }>;
    languageStats: Array<{ language, count }>;
  }
  ```

---

#### 6. Compliance Page (page.tsx)
**Current:** Lines 26-80 - Mock compliance metrics
**Needs:**
- **NEW ENDPOINT:** `GET /api/analytics/compliance`
- Should return:
  ```typescript
  {
    overallCompliance: number;  // percentage
    documentsReviewed: number;
    pendingReviews: number;
    criticalIssues: number;
    complianceTrends: Array<{ month, compliant, nonCompliant }>;
    byDepartment: Array<{ department, rate, total }>;
  }
  ```

---

#### 7. Users Page (page.tsx)
**Current:** Lines 38-75 - Mock user array
**Needs:**
- **NEW ENDPOINT:** `GET /api/users?role=&department=&status=&page=1&limit=50`
- Admin-only access
- Should return:
  ```typescript
  {
    success: boolean;
    users: Array<{
      id: string;
      name: string;
      email: string;
      role: string;
      department: string;
      status: "Active" | "Inactive";
      lastLogin: string;
      permissions: string[];
    }>;
    total: number;
    page: number;
    limit: number;
  }
  ```

---

#### 8. Settings Page (page.tsx)
**Current:** Lines 12-200+ - Local state only
**Needs:**
- **NEW ENDPOINTS:**
  - `GET /api/settings` - Fetch current settings
  - `PUT /api/settings` - Update settings
- Admin-only access
- Settings structure matches the existing mock (general, fileProcessing, notifications, security, ai, performance, backup)

---

#### 9. Profile Page (page.tsx)
**Current:** Lines 13-100+ - Mock profile data
**Needs:**
- Use existing `GET /api/auth/me` to fetch current user
- **NEW ENDPOINT:** `PUT /api/auth/profile` for updates
- Should handle:
  - Profile information
  - Notification preferences
  - Active sessions
  - Activity history

---

## 8. Backend Services from backend to Integrate

Based on the migration plan and backend structure, these backend services should be ported to ai-services:

### Priority Services to Port:

1. **Priority Scorer** (scorer.py)
   - Calculate document urgency (1-10 scale)
   - Routing recommendations
   - Deadline detection
   - **Action:** Copy to `ai-services/src/services/priority_service.py`

2. **Summarizer** (summarizer.py)
   - Executive summaries
   - Key points extraction
   - Action items identification
   - **Action:** Copy to `ai-services/src/services/summarization_service.py`

3. **Enhanced Classifier** (classifier.py)
   - Improved KMRL category classification
   - Better prompts and confidence scoring
   - **Action:** Merge with existing classification_service.py

4. **Enhanced Extractor** (extractor.py)
   - Better entity extraction
   - More entity types (dates, amounts, people, orgs)
   - **Action:** Merge with existing extraction_service.py

5. **Vision OCR** (vision_ocr.py)
   - Google Cloud Vision integration
   - Better OCR quality
   - Multi-page PDF support
   - **Action:** Merge with existing ocr_service.py

---

## 9. Recommended Implementation Priority

### 🔴 CRITICAL (Week 1):

1. **Fix Path Conflict** - Resolve document.py vs ocr.py `/process` endpoint clash
2. **Document Detail Endpoint** - `GET /api/documents/{id}` - Most pages need this
3. **Dashboard Analytics** - `GET /api/analytics/dashboard` - Core homepage feature
4. **Update Upload Page** - Connect to real API instead of mock
5. **Update Document Detail Page** - Fetch real data via ID

### 🟡 HIGH PRIORITY (Week 2):

6. **Document CRUD** - Add PUT, DELETE endpoints for `/documents/{id}`
7. **Compliance Metrics** - `GET /api/analytics/compliance`
8. **User Management** - Full CRUD for `/api/users`
9. **Update Search Page** - Use existing `/api/document/search` or RAG search
10. **Processing Status** - `GET /api/documents/{id}/status` for real-time updates

### 🟢 MEDIUM PRIORITY (Week 3):

11. **Settings Management** - GET/PUT `/api/settings`
12. **Profile Management** - PUT `/api/auth/profile`
13. **Notification System** - Mark as read, list notifications
14. **Analytics Charts** - Time-series data endpoints
15. **Update remaining mock pages** - Analytics, Compliance, Users, Settings, Profile

---

## 10. API Response Format Standardization

### Current Inconsistency:

- Some endpoints return `{ success, data, message }` (like auth.py)
- Some return raw objects without wrapper (like document.py)
- Some return different field names (`documents` vs `data`)

### Recommended Standard (based on index.ts):

```typescript
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  timestamp?: string;  // ISO 8601
  processingTime?: number;  // milliseconds
}
```

### Apply to All Endpoints:

**Document Detail:**
```json
{
  "success": true,
  "data": { /* Document object */ },
  "message": "Document retrieved successfully",
  "timestamp": "2024-01-20T10:30:00Z"
}
```

**List Documents:**
```json
{
  "success": true,
  "data": {
    "documents": [ /* array */ ],
    "total": 150,
    "page": 1,
    "limit": 20
  },
  "message": "Found 150 documents",
  "timestamp": "2024-01-20T10:30:00Z"
}
```

**Error Response:**
```json
{
  "success": false,
  "error": "Document not found",
  "message": "No document exists with ID abc123",
  "timestamp": "2024-01-20T10:30:00Z"
}
```

---

## 11. Authentication Flow Verification

### Current Implementation:

**Frontend (api.ts):**
- Stores JWT in `localStorage` as `auth_token`
- Stores user object in `localStorage` as `current_user`
- Adds `Authorization: Bearer <token>` header to authenticated requests

**Backend (auth.py):**
- Issues JWT tokens with 24-hour expiration
- Uses `HTTPBearer` security scheme
- Has `get_current_user` dependency for protected routes
- Has `get_current_user_optional` for routes that work with/without auth

**Status:** ✅ **Working correctly** - Authentication flow is properly implemented

**Recommendations:**
1. Add token refresh endpoint for long sessions
2. Implement server-side logout (invalidate token)
3. Add session management (track active sessions)
4. Consider adding refresh tokens for better security

---

## 12. Real-Time Features Gap

### Missing Infrastructure:

1. **WebSocket Support** - For:
   - Document processing status updates
   - Live chat sessions
   - Real-time notifications
   - Dashboard live updates

2. **Server-Sent Events (SSE)** - Alternative to WebSocket for:
   - Processing progress bars
   - Alert notifications

3. **Polling Endpoints** - Temporary solution:
   - `GET /api/documents/{id}/status` - Processing status
   - `GET /api/notifications/unread-count` - New notification count

**Recommendation:** Start with polling, migrate to WebSocket later for better UX.

---

## 13. Database Schema Alignment

### Frontend Expects (from mock data):

```typescript
interface Document {
  id: string;
  title: string;
  filename: string;
  type: string;  // "PDF", "DOCX", etc.
  department: string;
  category: string;
  classification: string;
  uploadedBy: string;
  uploadDate: string;
  modifiedDate: string;
  size: string;
  tags: string[];
  status: "processing" | "completed" | "failed" | "approved" | "pending";
  compliance: boolean;
  description?: string;
  summary?: string;
  version: string;
  retentionPeriod?: string;
  nextReview?: string;
  priorityScore?: number;
  extractedEntities?: ExtractedEntity[];
  s3Key?: string;
  downloadUrl?: string;
}
```

### Supabase Schema Should Include:

**documents table:**
- `id` (UUID, PK)
- `title` (TEXT)
- `filename` (TEXT)
- `filetype` (TEXT) - Maps to `type`
- `department` (TEXT)
- `category` (TEXT)
- `classification` (TEXT)
- `target_department` (TEXT) - For routing
- `uploaded_by` (UUID, FK to users)
- `created_at` (TIMESTAMPTZ)
- `updated_at` (TIMESTAMPTZ)
- `file_size` (BIGINT) - In bytes
- `tags` (TEXT[] or JSONB)
- `status` (TEXT)
- `compliance` (BOOLEAN)
- `description` (TEXT, nullable)
- `summary` (TEXT, nullable)
- `version` (TEXT)
- `retention_period` (TEXT, nullable)
- `next_review_date` (DATE, nullable)
- `priority_score` (INTEGER, 0-100)
- `s3_key` (TEXT)
- `extracted_text` (TEXT, nullable)
- `metadata` (JSONB) - For additional fields

**entities table (for extracted entities):**
- `id` (UUID, PK)
- `document_id` (UUID, FK to documents)
- `entity_type` (TEXT) - "Person", "Date", "Amount", etc.
- `entity_value` (TEXT)
- `confidence` (NUMERIC) - 0.0 to 1.0
- `context` (TEXT, nullable)
- `created_at` (TIMESTAMPTZ)

**Check Current Schema:** Review supabase_schema.txt to ensure alignment.

---

## 14. Final Recommendations Summary

### ✅ DO IMMEDIATELY:

1. **Fix path conflict** between document.py and ocr.py
2. **Create missing critical endpoints:**
   - `GET /api/documents/{id}` - Document detail
   - `GET /api/analytics/dashboard` - Dashboard stats
   - `GET /api/analytics/compliance` - Compliance metrics
3. **Standardize API response format** across all routers
4. **Update Upload page** to use real API instead of mock
5. **Update Dashboard page** to fetch real stats

### 🟡 DO SOON:

6. **Port backend services** (priority scorer, summarizer, enhanced classifier/extractor)
7. **Add document CRUD** (PUT, DELETE endpoints)
8. **Implement user management** endpoints
9. **Add settings management** endpoints
10. **Update remaining mock pages** to use real APIs

### 🟢 DO LATER:

11. **Add WebSocket support** for real-time updates
12. **Implement token refresh** mechanism
13. **Add comprehensive logging** and monitoring
14. **Create admin dashboard** for system health
15. **Add rate limiting** per user/role

---

## Summary

### Current State:
- ✅ **1 working API integration** - RAG chat (RagChat.tsx → chat.py)
- ✅ **Complete API client library exists** - Just needs to be used (api.ts)
- ✅ **Strong backend foundation** - Auth, document upload, RAG, entity extraction all work
- ⚠️ **Path conflict** - document.py and ocr.py both use `/process`
- ❌ **Most pages still use mock data** - Not connected to API client

### Immediate Next Steps:
1. Resolve `/api/documents/process` path conflict
2. Create `GET /api/documents/{id}` endpoint
3. Create `GET /api/analytics/dashboard` endpoint
4. Update Upload page to use `api.uploadDocument()`
5. Update Dashboard to fetch real stats
6. Update Document Detail page to fetch by ID

**Estimated Effort:** 
- Critical fixes: 1-2 days
- High priority endpoints: 3-5 days  
- Medium priority features: 1-2 weeks
- **Total: 2-3 weeks** for full frontend-backend integration