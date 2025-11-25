# DataTrack AI Service – API Documentation

Base URL (local development): `http://localhost:8001`

FastAPI auto-docs:
- Swagger UI: `GET /docs`
- ReDoc: `GET /redoc`

---

## Conventions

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

Unless otherwise noted, error responses follow:

```json
{
  "detail": "Error message here"
}
```

Rate limiting (logical, enforced via settings):
- `RATE_LIMIT_REQUESTS`: default 100 requests
- `RATE_LIMIT_WINDOW`: 60 seconds

---

## 1. `GET /health` – Health Check

Returns service health status, version, uptime, and dependency health.

**Method & Path**
- `GET /health`

**Response Schema**

```ts
interface HealthStatus {
  status: string;                // "healthy" | "degraded"
  version: string;               // e.g. "1.0.0"
  uptime_seconds: number;
  services: Record<string, string>; // e.g. { gemini: "healthy", cache: "disabled" }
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
      "cache": "disabled"
    }
  },
  "message": "AI Service operational",
  "timestamp": "2025-11-25T08:30:00Z"
}
```

**Error Responses**
- `500` – if startup dependencies fail (Gemini, cache); FastAPI-style `{ "detail": "..." }`.

**Rate Limiting**
- Very lightweight; typically exempt from strict throttling.

---

## 2. `POST /api/v1/process` – Full Document Processing Pipeline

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
