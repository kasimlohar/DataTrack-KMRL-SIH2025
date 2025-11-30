# DataTrack Complete Pipeline Verification Guide

## Overview
This document provides step-by-step verification of the complete DataTrack document processing pipeline, from frontend upload through backend processing to database storage and real-time notifications.

## Pipeline Architecture
```
Frontend (8080) → Backend API (8001) → Supabase DB → AI Services → SSE Notifications
     ↓
1. Upload Request → 2. Presign → 3. S3 Upload → 4. Callback → 5-8. Processing → 9. Notifications
```

---

## A. HTTP Requests & Expected Responses

### Step 1: Presign Request
**Endpoint**: `POST /api/documents/presign?user_id={UUID}`

**Request**:
```bash
curl -X POST "http://localhost:8001/api/documents/presign?user_id=18da6012-2c28-4eef-8f6e-90416211db48" \
  -H "Content-Type: application/json" \
  -d '{
    "filename": "test-safety-report.pdf",
    "content_type": "application/pdf",
    "file_size": 2048576,
    "client_id": "client-1732901234567",
    "category": "SAFETY",
    "metadata": {
      "original_filename": "test-safety-report.pdf",
      "upload_timestamp": "2025-11-30T10:30:00Z"
    }
  }'
```

**Expected Response (200 OK)**:
```json
{
  "success": true,
  "data": {
    "document_id": "550e8400-e29b-41d4-a716-446655440000",
    "upload_url": "https://s3.amazonaws.com/bucket/path?X-Amz-Algorithm=...",
    "s3_key": "documents/18da6012-2c28-4eef-8f6e-90416211db48/550e8400-e29b-41d4-a716-446655440000.pdf",
    "expires_at": "2025-11-30T11:30:00Z"
  },
  "message": "Presigned URL generated successfully",
  "timestamp": "2025-11-30T10:30:15.123Z"
}
```

**Required Fields**: `document_id`, `upload_url`, `s3_key`

---

### Step 2: S3 Upload
**Endpoint**: `PUT {upload_url}` (from Step 1 response)

**Request**:
```bash
curl -X PUT "{UPLOAD_URL_FROM_STEP_1}" \
  -H "Content-Type: application/pdf" \
  --data-binary "@test-document.pdf"
```

**Expected Response**: `200 OK` or `204 No Content` with ETag header

---

### Step 3: Upload Complete Callback
**Endpoint**: `POST /api/documents/{document_id}/uploaded?user_id={UUID}`

**Request**:
```bash
curl -X POST "http://localhost:8001/api/documents/550e8400-e29b-41d4-a716-446655440000/uploaded?user_id=18da6012-2c28-4eef-8f6e-90416211db48" \
  -H "Content-Type: application/json" \
  -d '{
    "client_id": "client-1732901234567",
    "file_size": 2048576,
    "etag": "d41d8cd98f00b204e9800998ecf8427e"
  }'
```

**Expected Response (200 OK)**:
```json
{
  "success": true,
  "data": {
    "document_id": "550e8400-e29b-41d4-a716-446655440000",
    "status": "PROCESSING",
    "processing_started": true
  },
  "message": "Upload confirmed, processing started"
}
```

---

### Step 4: Classification
**Endpoint**: `POST /api/v1/classify`

**Request**:
```bash
curl -X POST "http://localhost:8001/api/v1/classify" \
  -H "Content-Type: application/json" \
  -d '{
    "text": "URGENT Safety Incident Report - Platform 2 slippery conditions during monsoon",
    "include_confidence": true
  }'
```

**Expected Response (200 OK)**:
```json
{
  "success": true,
  "data": {
    "category": "SAFETY",
    "subcategory": "Incident Report",
    "confidence": 0.95,
    "reasoning": "Document contains safety incident keywords and KMRL operational context",
    "alternative_categories": [
      {"category": "OPERATIONAL", "confidence": 0.78}
    ]
  },
  "message": "Document classified as SAFETY with 95% confidence",
  "processing_time_ms": 1250.5
}
```

---

### Step 5: Entity Extraction
**Endpoint**: `POST /api/v1/extract`

**Request**:
```bash
curl -X POST "http://localhost:8001/api/v1/extract" \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Report by John Kumar dated 15/06/2024 at Aluva Station Platform 2. Cost Rs 45,000.",
    "category": "SAFETY",
    "entity_types": ["PERSON", "DATE", "LOCATION", "AMOUNT"],
    "include_summary": true
  }'
```

**Expected Response (200 OK)**:
```json
{
  "success": true,
  "data": {
    "entities": [
      {
        "type": "PERSON",
        "value": "John Kumar",
        "confidence": 0.98,
        "span": {"start": 10, "end": 20}
      },
      {
        "type": "DATE",
        "value": "15/06/2024",
        "normalized_value": "2024-06-15",
        "confidence": 0.92
      },
      {
        "type": "LOCATION",
        "value": "Aluva Station Platform 2",
        "confidence": 0.89
      },
      {
        "type": "AMOUNT",
        "value": "Rs 45,000",
        "normalized_value": 45000,
        "currency": "INR",
        "confidence": 0.95
      }
    ],
    "summary": "Safety report involving John Kumar at Aluva Station with cost implications"
  },
  "message": "Extracted 4 entities",
  "processing_time_ms": 856.2
}
```

---

### Step 6: Priority Scoring
**Endpoint**: `POST /api/v1/priority`

**Request**:
```bash
curl -X POST "http://localhost:8001/api/v1/priority" \
  -H "Content-Type: application/json" \
  -d '{
    "text": "URGENT Safety Incident Report - immediate action required",
    "category": "SAFETY",
    "entities": {
      "urgency_keywords": ["URGENT", "immediate"],
      "location": "Platform 2"
    }
  }'
```

**Expected Response (200 OK)**:
```json
{
  "success": true,
  "data": {
    "priority_score": 9,
    "priority_level": "CRITICAL",
    "urgency_factors": [
      {
        "factor": "urgent_keywords",
        "weight": 0.4,
        "detected": ["URGENT", "immediate"]
      },
      {
        "factor": "safety_category",
        "weight": 0.3,
        "detected": true
      }
    ],
    "deadline_detected": null,
    "action_required": true,
    "recommended_routing": ["safety-officer", "operations-manager", "station-supervisor"],
    "escalation_needed": true,
    "reasoning": "High priority due to safety urgency indicators and critical location"
  },
  "message": "Priority: CRITICAL (9/10)",
  "processing_time_ms": 432.1
}
```

---

### Step 7: Summarization
**Endpoint**: `POST /api/v1/summarize`

**Request**:
```bash
curl -X POST "http://localhost:8001/api/v1/summarize" \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Detailed safety incident report with investigation findings and recommendations...",
    "category": "SAFETY",
    "priority": 9,
    "max_summary_length": 500,
    "include_action_items": true
  }'
```

**Expected Response (200 OK)**:
```json
{
  "success": true,
  "data": {
    "executive_summary": "Critical safety incident at Platform 2 requiring immediate corrective action. Investigation revealed infrastructure issues during monsoon conditions affecting passenger safety.",
    "key_points": [
      "Platform 2 safety hazard identified",
      "Monsoon weather exacerbated conditions",
      "Immediate infrastructure review needed"
    ],
    "action_items": [
      {
        "action": "Install anti-slip mats on Platform 2",
        "assignee": "Maintenance Team",
        "deadline": "2025-12-07",
        "priority": "HIGH"
      },
      {
        "action": "Review drainage system effectiveness",
        "assignee": "Engineering Department",
        "deadline": "2025-12-15",
        "priority": "MEDIUM"
      }
    ],
    "important_dates": [
      {
        "date": "2025-12-07",
        "description": "Anti-slip installation deadline"
      }
    ],
    "document_language": "en"
  },
  "message": "Document summarized successfully",
  "processing_time_ms": 2140.8
}
```

---

### Step 8: SSE Real-time Updates
**Endpoint**: `GET /api/realtime/updates` (Server-Sent Events)

**Request**:
```bash
curl -N -H "Accept: text/event-stream" "http://localhost:8001/api/realtime/updates"
```

**Expected Response Stream**:
```
data: {"event": "job_progress", "data": {"id": "job-550e8400", "document_id": "550e8400-e29b-41d4-a716-446655440000", "status": "RUNNING", "step": "classification", "progress": 25}}

data: {"event": "job_progress", "data": {"id": "job-550e8400", "document_id": "550e8400-e29b-41d4-a716-446655440000", "status": "RUNNING", "step": "extraction", "progress": 50}}

data: {"event": "job_progress", "data": {"id": "job-550e8400", "document_id": "550e8400-e29b-41d4-a716-446655440000", "status": "RUNNING", "step": "priority", "progress": 75}}

data: {"event": "document_processed", "data": {"id": "550e8400-e29b-41d4-a716-446655440000", "title": "test-safety-report.pdf", "category": "SAFETY", "status": "COMPLETED", "priority": 9, "summary": "Critical safety incident...", "confidence": 0.95}}
```

---

## B. Database Verification Queries

### Supabase REST API Calls

**Check Document Record**:
```bash
curl -X GET "https://your-project.supabase.co/rest/v1/documents?id=eq.550e8400-e29b-41d4-a716-446655440000&select=*" \
  -H "apikey: your-anon-key" \
  -H "Authorization: Bearer your-jwt-token"
```

**Expected DB Row (documents table)**:
```json
[{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "title": "test-safety-report.pdf",
  "status": "COMPLETED",
  "category": "SAFETY",
  "subcategory": "Incident Report",
  "priority": 9,
  "confidence": 0.95,
  "summary": "Critical safety incident at Platform 2...",
  "created_by": "18da6012-2c28-4eef-8f6e-90416211db48",
  "created_at": "2025-11-30T10:30:00.000Z",
  "updated_at": "2025-11-30T10:35:00.000Z",
  "metadata": {
    "classification": {"category": "SAFETY", "confidence": 0.95},
    "priority": {"score": 9, "level": "CRITICAL"},
    "processing_completed": "2025-11-30T10:35:00.000Z"
  }
}]
```

### SQL Queries (if direct DB access)

**Check Entities**:
```sql
SELECT entity_type, entity_value, confidence
FROM entities
WHERE document_id = '550e8400-e29b-41d4-a716-446655440000';
```

**Check Processing Jobs**:
```sql
SELECT type, status, started_at, finished_at, error_text, payload
FROM jobs
WHERE document_id = '550e8400-e29b-41d4-a716-446655440000'
ORDER BY created_at;
```

**Check Embeddings**:
```sql
SELECT vector_id, pinecone_namespace, dims
FROM embeddings
WHERE document_id = '550e8400-e29b-41d4-a716-446655440000';
```

---

## C. Frontend DevTools Verification

### Network Tab Monitoring

1. **Upload Flow**:
   - `POST /api/documents/presign` → 200 OK with `document_id`
   - `PUT https://s3...` → 200/204 OK
   - `POST /api/documents/{id}/uploaded` → 200 OK

2. **SSE Connection**:
   - `GET /api/realtime/updates` → 200 OK (streaming)
   - EventSource connection status: OPEN
   - Events received: `job_progress`, `document_processed`

3. **Document Retrieval**:
   - `GET /api/documents?user_id=...` → 200 OK with document list
   - Document appears in list with correct metadata

### Console Monitoring

```javascript
// Check SSE connection in DevTools Console
console.log('SSE Connection:', window.eventSource?.readyState);
// 0=CONNECTING, 1=OPEN, 2=CLOSED

// Monitor document updates
window.addEventListener('document_processed', (event) => {
  console.log('Document processed:', event.detail);
});
```

### Application State

- Upload progress shows correctly (0% → 25% → 50% → 75% → 100%)
- Document status updates: PENDING → PROCESSING → COMPLETED
- Real-time notifications appear in UI
- Document visible in dashboard/search results

---

## D. Common Troubleshooting

### 1. FK Errors on Presign
**Error**: `{"detail": "Foreign key constraint violation"}`

**Causes**:
- Invalid `user_id` UUID format
- User doesn't exist in `auth.users` table

**Fix**:
```bash
# Use test UUID or create user
curl -X POST "http://localhost:8001/api/documents/test/workflow?user_id=18da6012-2c28-4eef-8f6e-90416211db48"
```

### 2. Presign Field Mismatches
**Error**: `400 Bad Request - content_type required`

**Check**: Ensure all required fields in presign request:
- `filename` (string)
- `content_type` (MIME type)
- `file_size` (integer bytes)
- `client_id` (unique string)

### 3. CORS Issues
**Error**: `Access-Control-Allow-Origin header is missing`

**Fix**: Ensure backend CORS settings include frontend URL:
```python
# In backend main.py
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8080"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

### 4. Duplicate Optimistic UI Rows
**Symptom**: Document appears multiple times in frontend

**Fix**: Check `client_id` uniqueness and SSE deduplication:
```typescript
// Frontend: Ensure unique client IDs
const clientId = crypto.randomUUID();

// SSE: Check for duplicate document IDs
if (!existingDocuments.find(d => d.id === newDoc.id)) {
  setDocuments(prev => [...prev, newDoc]);
}
```

### 5. S3 Upload Failures
**Error**: `403 Forbidden` or `SignatureDoesNotMatch`

**Check**:
- S3/MinIO credentials in backend
- Presigned URL not expired
- Correct Content-Type header

---

## E. Simulating Processing Steps

### Force Individual Steps (when worker not running)

**Test Classification**:
```bash
curl -X POST "http://localhost:8001/api/v1/classify" \
  -H "Content-Type: application/json" \
  -d '{"text": "Safety incident at metro station", "include_confidence": true}'
```

**Test Complete Workflow**:
```bash
curl -X POST "http://localhost:8001/api/documents/test/workflow?filename=test.pdf"
```

**Test SSE Events**:
```bash
curl -X POST "http://localhost:8001/api/realtime/test/document-processed?user_id=18da6012-2c28-4eef-8f6e-90416211db48"
```

**Test Notifications**:
```bash
curl -X POST "http://localhost:8001/api/notifications/test/upload-and-notify?document_title=Test%20Report&category=SAFETY&priority=9&user_id=18da6012-2c28-4eef-8f6e-90416211db48"
```

---

## F. Automated Test Script

**Run Complete Pipeline Test**:
```bash
chmod +x verify-pipeline.sh
./verify-pipeline.sh
```

**Individual Step Testing**:
```bash
# Health check
curl -s http://localhost:8001/health | jq '.success'

# Document count
curl -s "http://localhost:8001/api/documents?user_id=18da6012-2c28-4eef-8f6e-90416211db48" | jq '.data.total'

# SSE test (5 second timeout)
timeout 5s curl -N -H "Accept: text/event-stream" http://localhost:8001/api/realtime/updates
```

---

## G. Success Criteria Checklist

### Backend Integration ✅
- [ ] Health endpoint returns 200 OK
- [ ] Presign generates valid S3 URLs
- [ ] Upload callback starts processing
- [ ] All AI endpoints (classify, extract, priority, summarize) return 200
- [ ] SSE endpoint streams events

### Database Persistence ✅
- [ ] Document record created in `documents` table
- [ ] Entities saved to `entities` table
- [ ] Jobs logged in `jobs` table with status progression
- [ ] Embeddings stored (if vector indexing enabled)

### Frontend Integration ✅
- [ ] Upload UI shows progress correctly
- [ ] Real-time updates received via SSE
- [ ] Documents appear in dashboard
- [ ] Search finds processed documents
- [ ] No duplicate entries in UI

### End-to-End Flow ✅
- [ ] File upload → presign → S3 → callback → processing → completion
- [ ] Status progression: PENDING → PROCESSING → COMPLETED
- [ ] AI results stored and retrievable
- [ ] Notifications sent (SSE + in-app)

---

## Quick Commands Summary

```bash
# 1. Run full pipeline test
./verify-pipeline.sh

# 2. Test individual endpoints
curl http://localhost:8001/health
curl -X POST "http://localhost:8001/api/v1/classify" -H "Content-Type: application/json" -d '{"text":"test"}'

# 3. Check SSE
curl -N -H "Accept: text/event-stream" http://localhost:8001/api/realtime/updates

# 4. Verify frontend
open http://localhost:8080

# 5. Test complete workflow
curl -X POST "http://localhost:8001/api/documents/test/workflow"
```

This comprehensive guide ensures every aspect of the DataTrack pipeline is properly tested and verified! 🚀
