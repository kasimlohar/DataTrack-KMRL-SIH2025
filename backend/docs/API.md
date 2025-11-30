# DataTrack API Documentation

## Overview

DataTrack is an AI-powered document automation system for Kochi Metro Rail Limited (KMRL). This documentation covers both the AI processing service and the document management APIs.

### Base URLs
- **AI Service** (local development): `http://localhost:8001`
- **Document API** (local development): `http://localhost:8001/api`
- **Frontend** (local development): `http://localhost:8080`

### Interactive Documentation
- Swagger UI: `GET /docs`
- ReDoc: `GET /redoc`

---

## Authentication

DataTrack uses JWT-based authentication with role-based access control (RBAC).

### User Roles
- **ADMIN**: Full system access, user management
- **EXECUTIVE**: Document oversight, analytics access
- **MANAGER**: Department document management
- **STAFF**: Document upload and processing
- **VIEWER**: Read-only document access

### Authentication Flow
1. **Login**: `POST /auth/login` - Get JWT token
2. **Token Refresh**: `POST /auth/refresh` - Refresh expired token
3. **Logout**: `POST /auth/logout` - Invalidate session

### Headers
All authenticated requests must include:
```
Authorization: Bearer <jwt_token>
```

## Response Conventions

All JSON responses use a common envelope:

```ts
interface BaseResponse<T> {
  success: boolean;       // true if operation succeeded
  data?: T;               // typed payload on success
  message?: string;       // human-readable message
  error?: string;         // error message when failed
  processing_time_ms?: number; // server-side processing time
  timestamp: string;      // ISO-8601 timestamp
}
```

### Error Responses
- **400 Bad Request**: Invalid request data
- **401 Unauthorized**: Missing or invalid authentication
- **403 Forbidden**: Insufficient permissions
- **404 Not Found**: Resource not found
- **429 Too Many Requests**: Rate limit exceeded
- **500 Internal Server Error**: Server error

Example error response:
```json
{
  "success": false,
  "error": "Document not found",
  "message": "The requested document could not be located",
  "timestamp": "2025-11-30T10:30:00Z"
}
```

### Rate Limiting
- **AI Processing**: 100 requests per 60 seconds per user
- **Document Upload**: 50 uploads per hour per user
- **Search Queries**: 200 requests per minute per user

---

## Document Management API

### Document Status Flow
```
PENDING → UPLOADED → PROCESSING → PROCESSED/FAILED
                                ↓
                             ARCHIVED
```

### Document Categories
- **ENGINEERING**: Technical specifications, blueprints
- **MAINTENANCE**: Service reports, repair logs
- **SAFETY**: Incident reports, safety protocols
- **FINANCIAL**: Invoices, budgets, financial reports
- **REGULATORY**: Compliance documents, permits
- **HR**: Employee records, policies
- **LEGAL**: Contracts, legal notices
- **OPERATIONAL**: Daily reports, schedules

---

## Health & System Status

### 1. `GET /health` – System Health Check

Returns comprehensive system health status including all dependencies.

**Method & Path**
- `GET /health`

**Authentication**: None required

**Response Schema**

```ts
interface HealthStatus {
  status: string;                // "healthy" | "degraded" | "unhealthy"
  version: string;               // e.g. "1.0.0"
  uptime_seconds: number;
  services: {
    gemini: string;              // "healthy" | "unhealthy"
    google_natural_language: string; // "healthy" | "fallback_mode" | "unavailable"
    supabase: string;            // "healthy" | "unhealthy"
    cache: string;               // "healthy" | "disabled" | "unhealthy"
    sse: string;                 // "healthy (X connections)" | "unhealthy"
  };
}

type HealthResponse = BaseResponse<HealthStatus>;
```

**Example Response**

```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "version": "1.0.0",
    "uptime_seconds": 1234.56,
    "services": {
      "gemini": "healthy",
      "google_natural_language": "healthy",
      "supabase": "healthy",
      "cache": "disabled",
      "sse": "healthy (3 connections)"
    }
  },
  "message": "AI Service operational",
  "timestamp": "2025-11-30T08:30:00Z"
}
```

### 2. `GET /api/v1/services/google-cloud/status` – Google Cloud Services Status

Detailed status check for Google Cloud Natural Language API.

**Method & Path**
- `GET /api/v1/services/google-cloud/status`

**Authentication**: None required

**Response Schema**

```ts
interface GoogleCloudStatus {
  service_available: boolean;
  client_initialized: boolean;
  credentials_path: string | null;
  fallback_mode: boolean;
  error?: string;
}
```

**Example Response**

```json
{
  "success": true,
  "data": {
    "service_available": true,
    "client_initialized": true,
    "credentials_path": "/path/to/service-account.json",
    "fallback_mode": false
  },
  "message": "Available"
}
```

---

## Document Upload & Management API

### 1. `POST /api/documents/presign` – Generate Presigned Upload URL

Creates a document record and returns a presigned URL for direct browser-to-S3 upload.

**Method & Path**
- `POST /api/documents/presign?user_id={user_id}`

**Authentication**: Required

**Request Schema**

```ts
interface PresignedUploadRequest {
  filename: string;              // Original filename (1-255 chars)
  content_type: string;          // MIME type (application/pdf, image/jpeg, etc.)
  file_size: number;             // File size in bytes (max 50MB)
  category?: DocumentCategory;    // Optional expected category
  metadata?: Record<string, any>; // Additional metadata
}
```

**Response Schema**

```ts
interface PresignedUploadResponse {
  document_id: string;           // Generated document ID
  upload_url: string;            // Presigned S3 upload URL (PUT)
  s3_key: string;               // S3 object key for the file
  expires_at: string;           // URL expiration (ISO-8601)
  max_file_size: number;        // Maximum allowed file size
}

type DocumentUploadResponse = BaseResponse<PresignedUploadResponse>;
```

**Example Request**

```json
{
  "filename": "safety-report-nov2024.pdf",
  "content_type": "application/pdf",
  "file_size": 1024000,
  "category": "SAFETY",
  "metadata": {
    "department": "safety",
    "priority": "high"
  }
}
```

**Example Response**

```json
{
  "success": true,
  "data": {
    "document_id": "doc-550e8400-e29b-41d4-a716-446655440000",
    "upload_url": "https://s3.amazonaws.com/kmrl-docs/documents/user123/doc-550e8400.pdf?X-Amz-Algorithm=...",
    "s3_key": "documents/user123/doc-550e8400.pdf",
    "expires_at": "2025-11-30T11:15:00Z",
    "max_file_size": 1024000
  },
  "message": "Presigned upload URL generated successfully"
}
```

### 2. `POST /api/documents/{document_id}/uploaded` – Upload Completion Callback

Notifies backend that file upload to S3 is complete and starts processing.

**Method & Path**
- `POST /api/documents/{document_id}/uploaded?user_id={user_id}`

**Authentication**: Required

**Request Schema**

```ts
interface DocumentUploadedRequest {
  s3_key: string;                // S3 object key where file was uploaded
  file_size: number;             // Actual uploaded file size
  etag?: string;                 // S3 ETag for verification (optional)
}
```

**Response Schema**

```ts
interface DocumentUploadedResponse {
  document_id: string;
  job_id: string;               // Background processing job ID
  status: "PROCESSING";         // New document status
  message: string;
}
```

**Example Request**

```json
{
  "s3_key": "documents/user123/doc-550e8400.pdf",
  "file_size": 1024000,
  "etag": "\"9bb58f26192e4ba00f01e2e7b136bbd8\""
}
```

**Example Response**

```json
{
  "success": true,
  "document_id": "doc-550e8400-e29b-41d4-a716-446655440000",
  "job_id": "job-991234-processing",
  "status": "PROCESSING",
  "message": "Upload confirmed, processing job enqueued"
}
```

### 3. `GET /api/documents/{document_id}` – Get Document Metadata

Retrieves document metadata and processing results.

**Method & Path**
- `GET /api/documents/{document_id}?user_id={user_id}`

**Authentication**: Required

**Response Schema**

```ts
interface DocumentMetadata {
  id: string;
  filename: string;
  content_type: string;
  file_size: number;
  s3_key?: string;
  status: DocumentStatus;        // PENDING | UPLOADED | PROCESSING | PROCESSED | FAILED | ARCHIVED
  category?: DocumentCategory;
  created_by: string;
  created_at: string;           // ISO-8601
  updated_at: string;           // ISO-8601

  // Processing results (populated after processing)
  extracted_text?: string;
  classification_result?: {
    category: string;
    subcategory?: string;
    confidence: number;
    reasoning?: string;
  };
  extraction_result?: {
    entities: Array<{
      type: string;
      value: string;
      confidence: number;
    }>;
    key_information?: Record<string, any>;
  };
  priority_result?: {
    priority_score: number;       // 1-10
    priority_level: string;       // CRITICAL | HIGH | MEDIUM | LOW | ROUTINE
    recommended_routing: string[];
  };
  summary_result?: {
    executive_summary: string;
    key_points: string[];
    action_items: Array<{
      action: string;
      assignee?: string;
      deadline?: string;
    }>;
  };

  metadata?: Record<string, any>;
  error_message?: string;
  processing_time_ms?: number;
}

type DocumentMetadataResponse = BaseResponse<DocumentMetadata>;
```

### 4. `GET /api/documents` – List User Documents

Lists documents with filtering, search, and pagination.

**Method & Path**
- `GET /api/documents?user_id={user_id}&page=1&page_size=20&category={category}&status={status}&query={query}`

**Authentication**: Required

**Query Parameters**
- `user_id`: string (required) - User ID for access control
- `page`: number (default: 1) - Page number
- `page_size`: number (default: 20, max: 100) - Results per page
- `category`: DocumentCategory (optional) - Filter by category
- `status`: DocumentStatus (optional) - Filter by status
- `query`: string (optional) - Search query

**Response Schema**

```ts
interface DocumentListResponse {
  documents: DocumentMetadata[];
  total: number;                // Total documents matching criteria
  page: number;
  page_size: number;
  has_more: boolean;
}

type DocumentListAPIResponse = BaseResponse<DocumentListResponse>;
```

### 5. `GET /api/documents/{document_id}/download` – Generate Download URL

Creates a presigned URL for secure document download.

**Method & Path**
- `GET /api/documents/{document_id}/download?user_id={user_id}`

**Authentication**: Required

**Response Schema**

```ts
interface DocumentDownloadResponse {
  download_url: string;          // Presigned S3 download URL
  expires_at: string;           // URL expiration (ISO-8601)
  filename: string;
  content_type: string;
  file_size: number;
}

type DocumentDownloadAPIResponse = BaseResponse<DocumentDownloadResponse>;
```

### 6. `DELETE /api/documents/{document_id}` – Archive Document

Archives (soft deletes) a document.

**Method & Path**
- `DELETE /api/documents/{document_id}?user_id={user_id}`

**Authentication**: Required

**Response**

```json
{
  "success": true,
  "document_id": "doc-550e8400-e29b-41d4-a716-446655440000",
  "message": "Document archived successfully"
}
```

### 7. `POST /api/documents/{document_id}/process` – Manual Processing Trigger

Manually starts or restarts document processing.

**Method & Path**
- `POST /api/documents/{document_id}/process?user_id={user_id}`

**Authentication**: Required

**Request Schema**

```ts
interface DocumentProcessingStart {
  document_id: string;
  force_reprocess: boolean;      // Force reprocessing if already processed
  include_ocr: boolean;          // Include OCR step
  include_classification: boolean;
  include_extraction: boolean;
  include_priority: boolean;
  include_summary: boolean;
}
```

### 8. Test Endpoints

#### `GET /api/documents/test/supabase` – Test Database Connection

Tests Supabase integration with write/read operations.

**Method & Path**
- `GET /api/documents/test/supabase`

**Authentication**: None required (test endpoint)

#### `POST /api/documents/test/workflow` – Test Complete Workflow

Simulates complete document processing workflow.

**Method & Path**
- `POST /api/documents/test/workflow?user_id={user_id}&filename={filename}`

---

## Real-time Updates API

### 1. `GET /api/realtime/updates` – Server-Sent Events Stream

Subscribe to real-time document processing updates.

**Method & Path**
- `GET /api/realtime/updates?client_id={client_id}`

**Authentication**: Optional (uses client_id if no auth)

**Event Types**
- `document_processed`: Document finished processing
- `job_progress`: Processing progress updates
- `notification`: System notifications

**Example Events**

```javascript
// Job Progress Event
data: {
  "type": "job_progress",
  "payload": {
    "id": "job-456",
    "document_id": "doc-789",
    "status": "RUNNING",
    "progress": 75,
    "stage": "classification",
    "message": "Classifying document type (75% complete)"
  }
}

// Document Processed Event
data: {
  "type": "document_processed",
  "payload": {
    "id": "doc-789",
    "title": "Safety Report Nov 2024",
    "category": "SAFETY",
    "status": "COMPLETED",
    "priority": 8,
    "summary": "Safety incident report processed successfully",
    "confidence": 0.95
  }
}
```

### 2. `GET /api/realtime/status` – Real-time Connection Status

Get current SSE connection statistics.

**Method & Path**
- `GET /api/realtime/status`

**Response**

```json
{
  "total_connections": 5,
  "user_connections": 2,
  "user_id": "user123"
}
```

### 3. Test Real-time Endpoints

- `POST /api/realtime/test/document-processed` – Send test document processed event
- `POST /api/realtime/test/job-progress` – Send test job progress event
- `POST /api/realtime/test/notification` – Send test notification

---

## Notification API

### 1. `POST /api/notifications/test/critical` – Test Critical Notification

Sends a test critical priority notification (email + in-app).

**Method & Path**
- `POST /api/notifications/test/critical?user_id={user_id}&recipient_email={email}`

**Example Response**

```json
{
  "success": true,
  "message": "Critical test notification sent to demo-user-123 (test@kmrl.gov.in)",
  "details": {
    "type": "CRITICAL SAFETY INCIDENT",
    "priority": 9,
    "channels": ["email", "in_app"],
    "recipients": ["Safety Officer", "Operations Manager", "Managing Director"]
  }
}
```

### 2. `POST /api/notifications/test/routine` – Test Routine Notification

Sends a test routine notification (in-app only).

### 3. `GET /api/notifications/config` – Get Notification Configuration

Returns current notification system configuration and routing rules.

**Response Schema**

```ts
interface NotificationConfig {
  email_enabled: boolean;
  notification_settings: {
    enable_email_notifications: boolean;
    critical_threshold: number;
    high_threshold: number;
    from_email: string;
    admin_email: string;
  };
  routing_rules: Record<string, string[]>;
  channels: {
    critical: string[];
    high: string[];
    normal: string[];
  };
}
```

---

## AI Processing Pipeline API

### 2. `POST /api/v1/process` – Full Document Processing Pipeline

Runs OCR (if needed), classification, entity extraction, priority scoring, and summarization in a single call.

**Method & Path**
- `POST /api/v1/process`

**Request Schema** (`DocumentProcessRequest`)

```ts
interface DocumentProcessRequest {
  document_id: string;              // required unique ID
  text?: string | null;             // pre-extracted text (optional)
  image_base64?: string | null;     // base64 image/PDF (optional)
  file_url?: string | null;         // URL to file (optional)
  file_type: string;                // default "pdf" (e.g. pdf, png, jpg)
  processing_mode: "full" | "classify_only" | "extract_only" | "ocr_only" | "priority_only";
  callback_url?: string | null;     // optional webhook URL
  metadata?: Record<string, any> | null; // arbitrary metadata
}
```

At least one of `text`, `image_base64`, or `file_url` must eventually yield non-empty text (otherwise `400`).

**Response Schema** (`DocumentProcessResponse`)

```ts
type ProcessingStatus = "success" | "partial" | "failed" | "pending" | "processing";

interface OCRResult {
  extracted_text: string;
  confidence: number;         // 0.0 – 1.0
  language_detected: string;  // "en" | "ml" | "mixed"
  page_count: number;
  word_count: number;
  quality_issues: string[];
  enhanced: boolean;          // true if post-processed
  corrections_made?: { original: string; corrected: string }[] | null;
}

interface ClassificationResult {
  category: string;                  // ENGINEERING, SAFETY, ...
  subcategory?: string | null;
  confidence: number;                // 0.0 – 1.0
  reasoning?: string | null;
  keywords_found: string[];
  language_detected: string;         // en/ml/mixed
  alternative_categories?: { category: string; confidence: number }[] | null;
}

interface Entity {
  type: string;                      // PERSON, ORGANIZATION, ...
  value: string;
  confidence: number;
  context?: string | null;
  normalized_value?: string | null;
  position?: Record<string, number> | null;
}

interface KeyInformation {
  primary_subject?: string | null;
  action_required: boolean;
  deadline?: string | null;
  responsible_party?: string | null;
}

interface ExtractionResult {
  entities: Entity[];
  summary?: string | null;
  key_information?: KeyInformation | null;
  entity_count: number;
}

interface UrgencyFactor {
  factor: string;
  weight: number;                // 0.0 – 1.0
  evidence?: string | null;
}

interface PriorityResult {
  priority_score: number;        // 1 – 10
  priority_level: string;        // CRITICAL/HIGH/MEDIUM/LOW/ROUTINE
  urgency_factors: UrgencyFactor[];
  deadline_detected?: string | null;
  action_required: boolean;
  recommended_routing: string[]; // target roles/departments
  escalation_needed: boolean;
  reasoning?: string | null;
}

interface ActionItem {
  action: string;
  assignee?: string | null;
  deadline?: string | null;
  priority?: string | null;
}

interface ImportantDate {
  date: string;
  description: string;
}

interface SummaryResult {
  executive_summary: string;
  key_points: string[];
  action_items: ActionItem[];
  important_dates: ImportantDate[];
  document_language: string;
}

interface FullProcessingResult {
  document_id: string;
  status: ProcessingStatus;
  ocr?: OCRResult | null;
  classification?: ClassificationResult | null;
  extraction?: ExtractionResult | null;
  priority?: PriorityResult | null;
  summary?: SummaryResult | null;
  total_processing_time_ms: number;
  steps_completed: string[];         // e.g. ["ocr","classification",...]
  errors: { step: string; error: string }[];
}

type DocumentProcessResponse = BaseResponse<FullProcessingResult>;
```

**Example Request**

```json
{
  "document_id": "kmrl-doc-001",
  "image_base64": "<base64-pdf-or-image>",
  "file_type": "pdf",
  "processing_mode": "full",
  "metadata": {
    "source": "upload",
    "filename": "safety_report.pdf"
  }
}
```

**Example Success Response (simplified)**

```json
{
  "success": true,
  "data": {
    "document_id": "kmrl-doc-001",
    "status": "success",
    "ocr": {
      "extracted_text": "...",
      "confidence": 0.92,
      "language_detected": "mixed",
      "page_count": 2,
      "word_count": 850,
      "quality_issues": [],
      "enhanced": true
    },
    "classification": {
      "category": "SAFETY",
      "subcategory": "incident_report",
      "confidence": 0.96,
      "reasoning": "Document mentions safety incident and inspection.",
      "keywords_found": ["incident", "inspection"],
      "language_detected": "mixed"
    },
    "extraction": {
      "entities": [
        { "type": "LOCATION", "value": "ALUVA", "confidence": 0.95 },
        { "type": "DATE", "value": "14/09/2024", "confidence": 0.98 }
      ],
      "summary": "Incident at Aluva station on 14/09/2024...",
      "key_information": {
        "primary_subject": "Safety incident at Aluva",
        "action_required": true,
        "deadline": null,
        "responsible_party": "Safety Officer"
      },
      "entity_count": 2
    },
    "priority": {
      "priority_score": 9,
      "priority_level": "CRITICAL",
      "urgency_factors": [
        { "factor": "Safety-related content", "weight": 0.2 }
      ],
      "deadline_detected": null,
      "action_required": true,
      "recommended_routing": ["SAFETY_OFFICER", "OPERATIONS_MANAGER", "EXECUTIVE_DIRECTOR"],
      "escalation_needed": true
    },
    "summary": {
      "executive_summary": "Safety incident report at Aluva station...",
      "key_points": ["Incident details", "Immediate actions", "Follow-up"],
      "action_items": [],
      "important_dates": [],
      "document_language": "mixed"
    },
    "total_processing_time_ms": 4100.5,
    "steps_completed": ["ocr", "classification", "extraction", "priority", "summarization"],
    "errors": []
  },
  "message": "Processed 5 steps",
  "processing_time_ms": 4100.5,
  "timestamp": "2025-11-25T08:35:00Z"
}
```

**Error Responses**
- `400` – no usable text:
  - `{"detail": "No text provided or extracted ..."}`
- `500` – internal error (`{"detail": "..."}`)

**Rate Limiting**
- Expensive operation; subject to global `RATE_LIMIT_REQUESTS` / `RATE_LIMIT_WINDOW`.

---

## 3. `POST /api/v1/ocr` – OCR Extraction

Extracts text from images or PDFs using Google Cloud Vision (if enabled) and Gemini Vision.

**Method & Path**
- `POST /api/v1/ocr`

**Request Schema** (`OCRRequest`)

```ts
interface OCRRequest {
  image_base64?: string | null; // base64 image/PDF (may include data URI prefix)
  image_url?: string | null;    // http/https URL
  file_type: "pdf" | "png" | "jpg" | "jpeg" | "tiff"; // default "pdf"
  enhance_text: boolean;        // default true – post-process with Gemini
  language_hints: string[];     // default ["en", "ml"]
}
```

At least one of `image_base64` or `image_url` must be provided.

**Response Schema**

```ts
type OCRResponse = BaseResponse<OCRResult>;
```

**Example Request**

```json
{
  "image_url": "https://example.com/kmrl/safety_notice.pdf",
  "file_type": "pdf",
  "enhance_text": true,
  "language_hints": ["en", "ml"]
}
```

**Example Success Response (simplified)**

```json
{
  "success": true,
  "data": {
    "extracted_text": "...",
    "confidence": 0.9,
    "language_detected": "mixed",
    "page_count": 2,
    "word_count": 530,
    "quality_issues": [],
    "enhanced": true
  },
  "message": "Extracted 530 words with 90.0% confidence",
  "processing_time_ms": 1800.2
}
```

**Error Responses**
- `400` – invalid URL or missing image data
- `500` – OCR pipeline failure

---

## 4. `POST /api/v1/classify` – Document Classification

Classifies document text into KMRL-specific categories.

**Method & Path**
- `POST /api/v1/classify`

**Request Schema** (`ClassifyRequest`)

```ts
interface ClassifyRequest {
  text: string;                       // 10 – 100000 chars
  language_hint?: "en" | "ml" | "mixed";
  include_reasoning: boolean;         // default true
}
```

**Response Schema**

```ts
type ClassifyResponse = BaseResponse<ClassificationResult>;
```

**Example Request**

```json
{
  "text": "Safety inspection report for Aluva station...",
  "language_hint": "mixed",
  "include_reasoning": true
}
```

**Example Success Response (simplified)**

```json
{
  "success": true,
  "data": {
    "category": "SAFETY",
    "subcategory": "inspection_report",
    "confidence": 0.97,
    "reasoning": "Document describes safety inspection and findings.",
    "keywords_found": ["inspection", "safety"],
    "language_detected": "mixed"
  },
  "message": "Document classified successfully",
  "processing_time_ms": 520.4
}
```

**Caching**
- Uses Redis/in-memory cache with key `classify:<hash(first-1000-chars)>`, TTL 3600s.

**Error Responses**
- `422` – validation error (e.g., text too short)
- `500` – Gemini / internal error

---

## 5. `POST /api/v1/extract` – Entity Extraction

Extracts named entities and key information from document text.

**Method & Path**
- `POST /api/v1/extract`

**Request Schema** (`ExtractRequest`)

```ts
interface ExtractRequest {
  text: string;                       // 10 – 100000 chars
  category?: "ENGINEERING" | "MAINTENANCE" | "SAFETY" | "FINANCIAL" |
             "REGULATORY" | "HR" | "LEGAL" | "OPERATIONAL";
  entity_types?: string[];           // e.g. ["PERSON","DATE","AMOUNT"]
  include_summary: boolean;          // default true
}
```

**Response Schema**

```ts
type ExtractResponse = BaseResponse<ExtractionResult>;
```

**Example Request**

```json
{
  "text": "Report by R. SHAJI dated 14/09/2024 at ALUVA station. Cost Rs 450.",
  "category": "SAFETY",
  "entity_types": ["PERSON", "DATE", "LOCATION", "AMOUNT"],
  "include_summary": true
}
```

**Example Success Response (simplified)**

```json
{
  "success": true,
  "data": {
    "entities": [
      { "type": "PERSON", "value": "R. SHAJI", "confidence": 0.95 },
      { "type": "DATE", "value": "14/09/2024", "confidence": 0.98 },
      { "type": "LOCATION", "value": "ALUVA", "confidence": 0.95 },
      { "type": "AMOUNT", "value": "Rs 450", "confidence": 0.98 }
    ],
    "summary": "Report by R. SHAJI about ALUVA station costing Rs 450.",
    "key_information": {
      "primary_subject": "Station report",
      "action_required": false,
      "deadline": null,
      "responsible_party": "R. SHAJI"
    },
    "entity_count": 4
  },
  "message": "Extracted 4 entities",
  "processing_time_ms": 640.1
}
```

**Error Responses**
- `422` – validation error
- `500` – Gemini / parsing error

---

## 6. `POST /api/v1/priority` – Priority Scoring

Calculates a priority score (1–10) and routing suggestions based on content and entities.

**Method & Path**
- `POST /api/v1/priority`

**Request Schema** (`PriorityRequest`)

```ts
interface PriorityRequest {
  text: string;                       // 10 – 100000 chars
  category?: DocumentCategory;
  entities?: Record<string, any> | null; // typically extraction result
  deadline_context?: string | null;      // free-text deadline info
}
```

**Response Schema**

```ts
type PriorityResponse = BaseResponse<PriorityResult>;
```

**Example Request**

```json
{
  "text": "Urgent safety incident reported at Aluva station...",
  "category": "SAFETY"
}
```

**Example Success Response (simplified)**

```json
{
  "success": true,
  "data": {
    "priority_score": 9,
    "priority_level": "CRITICAL",
    "urgency_factors": [
      {
        "factor": "Urgency keywords detected",
        "weight": 0.25,
        "evidence": "urgent, incident"
      }
    ],
    "deadline_detected": null,
    "action_required": true,
    "recommended_routing": [
      "SAFETY_OFFICER",
      "OPERATIONS_MANAGER",
      "EXECUTIVE_DIRECTOR"
    ],
    "escalation_needed": true
  },
  "message": "Priority: CRITICAL (9/10)",
  "processing_time_ms": 730.0
}
```

**Error Responses**
- `422` – validation error
- `500` – AI scoring failure (falls back where possible)

---

## 7. `POST /api/v1/summarize` – Document Summarization

Generates an executive summary, key points, action items, and important dates.

**Method & Path**
- `POST /api/v1/summarize`

**Request Schema** (`SummarizeRequest`)

```ts
interface SummarizeRequest {
  text: string;                       // 50 – 100000 chars
  category?: DocumentCategory;
  priority?: number | null;          // 1 – 10, optional signal
  max_summary_length: number;        // 100 – 2000, default 500
  include_action_items: boolean;     // default true
}
```

**Response Schema**

```ts
type SummarizeResponse = BaseResponse<SummaryResult>;
```

**Example Request**

```json
{
  "text": "Long KMRL operational report ...",
  "category": "OPERATIONAL",
  "priority": 5,
  "max_summary_length": 400,
  "include_action_items": true
}
```

**Example Success Response (simplified)**

```json
{
  "success": true,
  "data": {
    "executive_summary": "This report summarizes operations ...",
    "key_points": ["Key update 1", "Key update 2"],
    "action_items": [],
    "important_dates": [],
    "document_language": "en"
  },
  "message": "Document summarized successfully",
  "processing_time_ms": 850.2
}
```

**Error Responses**
- `422` – validation error
- `500` – Gemini / internal error

---

## 8. `POST /api/v1/embed` – Generate Embeddings

Generates numeric vector embeddings for text(s) using Gemini text-embedding-004.

**Method & Path**
- `POST /api/v1/embed`

**Request Schema** (`EmbeddingRequest`)

```ts
interface EmbeddingRequest {
  texts: string[];              // 1 – 100 texts
  model: string;                // default "text-embedding-004"
  task_type: "retrieval_document" | "retrieval_query" | "semantic_similarity";
}
```

**Response Schema**

```ts
interface EmbeddingResult {
  embeddings: number[][];      // one vector per input text
  model: string;               // model used
  dimensions: number;          // vector dimension
  token_count: number;         // rough token estimate
}

type EmbeddingResponse = BaseResponse<EmbeddingResult>;
```

**Example Request**

```json
{
  "texts": [
    "Kochi Metro Rail maintenance schedule for December 2025",
    "Safety inspection report for elevated corridor section"
  ],
  "model": "text-embedding-004",
  "task_type": "retrieval_document"
}
```

**Example Success Response (simplified)**

```json
{
  "success": true,
  "data": {
    "embeddings": [[0.01, -0.02, ...], [0.03, 0.11, ...]],
    "model": "text-embedding-004",
    "dimensions": 768,
    "token_count": 40
  },
  "message": "Generated 2 embeddings",
  "processing_time_ms": 620.0
}
```

**Error Responses**
- `422` – validation error
- `500` – Gemini / embeddings error

**Rate Limiting**
- Embedding operations are subject to Gemini rate limits and internal batching.

---

## 9. `POST /api/v1/search` – Semantic Search

Searches Pinecone for documents semantically similar to a query.

**Method & Path**
- `POST /api/v1/search`

**Request Schema** (`SemanticSearchRequest`)

```ts
interface SemanticSearchRequest {
  query: string;                   // 3 – 1000 chars
  top_k: number;                   // default 10, 1 – 100
  filters?: Record<string, any> | null; // Pinecone metadata filters
  include_metadata: boolean;       // default true
}
```

**Response Schema**

```ts
interface SearchResult {
  document_id: string;
  score: number;                   // similarity score from Pinecone
  metadata?: Record<string, any> | null;
  snippet?: string | null;         // short text preview if stored
}

interface SemanticSearchResult {
  query: string;
  results: SearchResult[];
  total_results: number;
  search_time_ms: number;
}

type SemanticSearchResponse = BaseResponse<SemanticSearchResult>;
```

**Example Request**

```json
{
  "query": "metro rail safety inspection",
  "top_k": 5,
  "include_metadata": true
}
```

**Example Success Response (simplified)**

```json
{
  "success": true,
  "data": {
    "query": "metro rail safety inspection",
    "results": [
      {
        "document_id": "kmrl-doc-001",
        "score": 0.87,
        "metadata": {
          "text_preview": "Safety inspection report ...",
          "text_length": 1200
        },
        "snippet": "Safety inspection report ..."
      }
    ],
    "total_results": 1,
    "search_time_ms": 220.0
  },
  "message": "Found 1 results",
  "processing_time_ms": 220.0
}
```

**Error Responses**
- `200` with empty results if Pinecone not configured or no matches
- `500` – severe Pinecone/embedding failure

---

## 10. `POST /api/v1/index` – Index Document in Pinecone

Indexes a document by generating its embedding and upserting into Pinecone.

**Method & Path**
- `POST /api/v1/index`

**Parameters**
- Sent as **query parameters** (not JSON body) in current implementation:

```ts
// Query parameters
{
  document_id: string;                 // required
  text: string;                        // required
  metadata?: Record<string, any>;      // optional (ignored as query string)
}
```

Note: `metadata` is currently only supported when called from server code. For HTTP, send just `document_id` and `text`.

**Response Schema** (raw JSON, not wrapped in `BaseResponse`)

```ts
interface IndexResponse {
  success: boolean;
  document_id: string;
  message: string;               // "Document indexed successfully" | "Indexing failed" | Pinecone disabled
  processing_time_ms: number;
}
```

**Example Request (curl)**

```bash
curl -X POST "http://localhost:8001/api/v1/index?document_id=test-doc-001" \
  --data-urlencode "text=This is a test document about Kochi Metro safety procedures."
```

**Example Success Response**

```json
{
  "success": true,
  "document_id": "test-doc-001",
  "message": "Document indexed successfully",
  "processing_time_ms": 310.5
}
```

If Pinecone is not configured, response will be:

```json
{
  "success": false,
  "document_id": "test-doc-001",
  "message": "Indexing failed",
  "processing_time_ms": 5.3
}
```

**Error Responses**
- `500` – embedding or Pinecone failure

---

## 11. `GET /api/v1/similar/{document_id}` – Find Similar Documents

Finds documents similar to a given document ID using Pinecone.

**Method & Path**
- `GET /api/v1/similar/{document_id}`

**Path Parameters**
- `document_id` – source document ID

**Query Parameters**
- `top_k` (optional, default 5)

**Response Schema** (raw JSON)

```ts
interface SimilarDocumentsResponse {
  success: boolean;
  source_document_id: string;
  similar_documents: {
    document_id: string;
    score: number;
    metadata?: Record<string, any>;
  }[];
  processing_time_ms: number;
}
```

**Example Request**

```bash
curl "http://localhost:8001/api/v1/similar/test-doc-001?top_k=5"
```

**Example Success Response (simplified)**

```json
{
  "success": true,
  "source_document_id": "test-doc-001",
  "similar_documents": [
    {
      "document_id": "test-doc-002",
      "score": 0.91,
      "metadata": {
        "text_preview": "Another safety procedure document ..."
      }
    }
  ],
  "processing_time_ms": 190.4
}
```

**Error Responses**
- `200` with empty `similar_documents` if Pinecone not configured or document not found
- `500` – unexpected error

---

## 12. `POST /api/v1/similarity` – Text Similarity

Computes semantic similarity between two texts using embeddings.

**Method & Path**
- `POST /api/v1/similarity`

**Parameters**
- Sent as **query parameters** (`text1`, `text2`) in current implementation:

```ts
// Query parameters
{
  text1: string;   // required
  text2: string;   // required
}
```

**Response Schema** (raw JSON)

```ts
interface TextSimilarityResponse {
  success: boolean;
  similarity_score: number;      // 0.0 – 1.0
  interpretation: string;        // human-friendly label
  processing_time_ms: number;
}
```

Interpretation mapping:
- `>= 0.9` – "Nearly identical"
- `>= 0.8` – "Very similar"
- `>= 0.6` – "Similar"
- `>= 0.4` – "Somewhat related"
- `< 0.4` – "Different"

**Example Request (similar texts)**

```bash
curl -X POST "http://localhost:8001/api/v1/similarity" \
  --data-urlencode "text1=Kochi Metro Rail maintenance schedule for train coaches" \
  --data-urlencode "text2=KMRL coach maintenance timetable and service plan"
```

**Example Success Response**

```json
{
  "success": true,
  "similarity_score": 0.84,
  "interpretation": "Very similar",
  "processing_time_ms": 310.2
}
```

**Error Responses**
- `500` – embedding or compute failure

---

## 13. `GET /metrics` – Service Metrics

Returns metrics for the Gemini client and embeddings service in a JSON-like structure.

**Method & Path**
- `GET /metrics`

**Response Schema** (from `EmbeddingsService.get_metrics()` if wired there; currently `GeminiClient.get_metrics()` is returned in `main.py`)

```ts
interface MetricsResponse {
  total_requests: number;
  error_count: number;
  error_rate: number;            // 0.0 – 1.0
  total_tokens: number;
  rate_limiter_status: {
    request_tokens: number;
    token_bucket: number;
  };
}
```

**Example Response**

```json
{
  "total_requests": 120,
  "error_count": 3,
  "error_rate": 0.025,
  "total_tokens": 45000,
  "rate_limiter_status": {
    "request_tokens": 45.3,
    "token_bucket": 75000.0
  }
}
```

**Prometheus-style Metrics**

Internal `MetricsCollector` can export Prometheus metrics, but the public `/metrics` endpoint currently returns AI client metrics, not Prometheus text. For Prometheus-compatible output, you can expose `MetricsCollector.get_prometheus_metrics()` via a separate endpoint if needed.

---

## 14. Rate Limiting & Quotas

Rate limiting is handled primarily at the Gemini client and embeddings level:

- `GEMINI_RPM_LIMIT` (default 60 requests/minute)
- `GEMINI_TPM_LIMIT` (default 100000 tokens/minute)

Internally, a token-bucket `RateLimiter` ensures these limits are respected. When capacity is exceeded, calls may wait briefly or fail with a timeout.

Application-level logical limits:

- `RATE_LIMIT_REQUESTS` (default 100)
- `RATE_LIMIT_WINDOW` seconds (default 60)

You can tighten these for production deployments using environment variables.

---

## Frontend API Integration

The DataTrack frontend integrates with the backend APIs through a normalized API client that handles authentication, error handling, and request/response formatting.

### API Client Configuration

**Base Configuration**
```typescript
// frontend/lib/api-client.ts
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001'

// Normalized API response
interface APIResponse<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: any;
  raw?: Response;
}
```

**Authentication Integration**
```typescript
// Automatic token inclusion
const token = await AuthService.getToken?.()
if (token) {
  headers['Authorization'] = `Bearer ${token}`
}
```

### Frontend API Usage Patterns

**Document Upload Flow**
```typescript
// 1. Request presigned URL
const presignResp = await api.post(`/api/documents/presign?user_id=${userId}`, {
  filename: file.name,
  content_type: file.type,
  file_size: file.size,
  category: 'SAFETY'
});

// 2. Upload to S3 directly
const uploadResult = await xhrUpload(presignData.upload_url, file);

// 3. Notify backend of completion
const notifyResp = await api.post(`/api/documents/${document_id}/uploaded?user_id=${userId}`, {
  s3_key: s3_key,
  file_size: file.size,
  etag: uploadResult.etag
});
```

**Real-time Updates Integration**
```typescript
// SSE connection with automatic reconnection
const sse = useSSE({
  autoConnect: true,
  showToasts: true,
  handlers: {
    onDocumentProcessed: handleDocumentUpdate,
    onJobProgress: handleProgressUpdate,
    onNotification: handleNotification
  }
});
```

**Authentication Flow**
```typescript
// Login with credential validation
const { signIn } = useAuth();
await signIn(username, password);

// Quick login for demo users
await quickLogin("admin@kmrl.gov.in", "admin123");
await quickLogin("safety@kmrl.gov.in", "safety123");
```

### Expected API Endpoints (Frontend Requirements)

The frontend expects these endpoints to be available:

**Authentication APIs**
- `POST /auth/login` - User authentication
- `POST /auth/refresh` - Token refresh
- `POST /auth/logout` - User logout
- `GET /auth/me` - Get current user profile

**User Management APIs**
- `GET /api/users` - List users (admin only)
- `GET /api/users/{user_id}` - Get user profile
- `PUT /api/users/{user_id}` - Update user profile
- `POST /api/users` - Create new user (admin only)

**Analytics APIs**
- `GET /api/analytics/dashboard` - Dashboard statistics
- `GET /api/analytics/documents` - Document processing metrics
- `GET /api/analytics/departments` - Department-wise analytics

**Search APIs**
- `POST /api/search/documents` - Document search with filters
- `POST /api/search/semantic` - Semantic document search
- `GET /api/search/suggestions` - Search autocomplete

**Compliance APIs**
- `GET /api/compliance/reports` - Compliance reports
- `GET /api/compliance/audit-trail` - Audit trail for documents

---

## Missing Endpoints Implementation Status

Based on the frontend analysis, the following endpoints are referenced but not yet fully implemented:

### 🔴 Missing Authentication Endpoints
- `POST /auth/login` - **MISSING** (frontend expects this)
- `POST /auth/refresh` - **MISSING**
- `POST /auth/logout` - **MISSING**
- `GET /auth/me` - **MISSING**

### 🔴 Missing User Management Endpoints
- `GET /api/users` - **MISSING**
- `GET /api/users/{user_id}` - **MISSING**
- `PUT /api/users/{user_id}` - **MISSING**
- `POST /api/users` - **MISSING**

### 🔴 Missing Analytics Endpoints
- `GET /api/analytics/dashboard` - **MISSING**
- `GET /api/analytics/documents` - **MISSING**
- `GET /api/analytics/departments` - **MISSING**

### 🔴 Missing Search Endpoints
- `POST /api/search/documents` - **PARTIALLY IMPLEMENTED** (semantic search exists)
- `GET /api/search/suggestions` - **MISSING**

### 🔴 Missing Compliance Endpoints
- `GET /api/compliance/reports` - **MISSING**
- `GET /api/compliance/audit-trail` - **MISSING**

### 🟡 Partially Implemented
- Document search functionality exists via semantic search but lacks traditional filtering
- Real-time notifications work but lack persistent notification management
- User profile management exists in frontend but no backend API

### 🟢 Fully Implemented
- Document upload and processing workflow
- Real-time updates via SSE
- AI processing pipeline (classification, extraction, etc.)
- Document metadata management
- Health monitoring and system status

---

## Data Models & Database Schema

### Core Document Model
```typescript
interface Document {
  id: string;                    // UUID primary key
  filename: string;              // Original filename
  content_type: string;          // MIME type
  file_size: number;            // Size in bytes
  s3_key: string;               // S3 storage key
  status: DocumentStatus;        // Processing status
  category: DocumentCategory;    // Document classification
  created_by: string;           // User ID (foreign key)
  created_at: timestamp;        // Creation time
  updated_at: timestamp;        // Last update time

  // Processing results
  extracted_text?: text;
  classification_result?: jsonb;
  extraction_result?: jsonb;
  priority_result?: jsonb;
  summary_result?: jsonb;

  // Metadata
  metadata?: jsonb;
  error_message?: text;
  processing_time_ms?: number;
}
```

### User Model
```typescript
interface User {
  id: string;                   // UUID primary key
  email: string;               // Unique email
  username: string;            // Unique username
  password_hash: string;       // Hashed password
  role: UserRole;              // RBAC role
  department: string;          // Department assignment
  created_at: timestamp;
  updated_at: timestamp;
  last_login?: timestamp;
  is_active: boolean;
}
```

### Job Queue Model
```typescript
interface Job {
  id: string;                  // UUID primary key
  document_id: string;         // Foreign key to documents
  job_type: JobType;           // DOCUMENT_PROCESSING, etc.
  status: JobStatus;           // PENDING, RUNNING, SUCCESS, FAILED
  payload: jsonb;              // Job parameters
  priority: number;            // Priority level (1-10)
  created_at: timestamp;
  started_at?: timestamp;
  completed_at?: timestamp;
  error_message?: text;
}
```

### Notification Model
```typescript
interface Notification {
  id: string;                  // UUID primary key
  user_id: string;            // Recipient user ID
  document_id?: string;       // Related document (optional)
  type: NotificationType;     // DOCUMENT_PROCESSED, CRITICAL_ALERT, etc.
  title: string;              // Notification title
  message: text;              // Notification content
  read: boolean;              // Read status
  created_at: timestamp;
  read_at?: timestamp;
}
```

---

## Production Deployment Notes

### Environment Variables Required
```bash
# Database
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_KEY=your_service_key

# AI Services
GEMINI_API_KEY=your_gemini_key
GOOGLE_APPLICATION_CREDENTIALS=path_to_service_account.json

# Storage
AWS_ACCESS_KEY_ID=your_aws_key
AWS_SECRET_ACCESS_KEY=your_aws_secret
S3_BUCKET=your_s3_bucket

# Email
RESEND_API_KEY=your_resend_key

# Authentication (when implemented)
JWT_SECRET=your_jwt_secret
JWT_EXPIRATION=24h
```

### Required Infrastructure
- **Supabase**: PostgreSQL database with Row Level Security (RLS)
- **AWS S3**: Document storage with presigned URLs
- **Google Cloud**: Natural Language API and Vision API
- **Gemini**: AI processing and embeddings
- **Pinecone**: Vector database for semantic search (optional)
- **Resend**: Email notification service

### Security Considerations
- All API endpoints should validate JWT tokens when implemented
- S3 bucket should not be public (use presigned URLs only)
- Supabase RLS policies should enforce user isolation
- File uploads should be validated for type and size
- Rate limiting should be enforced in production

This documentation reflects the current state of the DataTrack API as of November 30, 2025, based on the actual codebase analysis.
