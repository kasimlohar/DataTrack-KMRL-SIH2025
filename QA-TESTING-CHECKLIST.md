# DataTrack Frontend-Backend Integration QA Checklist

## Testing Environment Setup

### Prerequisites
```bash
# Ensure backend is running on http://localhost:8001
# Ensure frontend is running on http://localhost:8080
# Ensure database is accessible and seeded
```

### Health Check
```bash
# Test 1: Backend Health
curl -X GET http://localhost:8001/health
# Expected: {"status":"ok","timestamp":"2024-01-xx..."}
```

## API Endpoint Testing

### 1. Document List & Stats (Dashboard)
```bash
# Test: Get all documents
curl -X GET http://localhost:8001/api/documents
# Expected: {"success":true,"data":[...],"total_count":X}

# UI Test: Visit http://localhost:8080/dashboard
# Expected: Real document count, no mock "Sample Engineering Report"
# Expected: Health status badge (green if healthy)
```

### 2. Document Upload Flow
```bash
# Test: Get presign URL
curl -X POST http://localhost:8001/api/documents/presign \
  -H "Content-Type: application/json" \
  -d '{
    "filename": "test-document.pdf",
    "content_type": "application/pdf",
    "client_id": "test-client-123"
  }'
# Expected: {"success":true,"data":{"upload_url":"https://s3...","document_id":"uuid"}}

# Test: Notify upload complete
curl -X POST "http://localhost:8001/api/documents/{DOCUMENT_ID}/uploaded" \
  -H "Content-Type: application/json" \
  -d '{"client_id": "test-client-123"}'
# Expected: {"success":true,"message":"Upload notification received"}

# UI Test: Visit http://localhost:8080/upload
# Expected: No "Sample Documents Available" section
# Expected: Upload prevents duplicates (button disabled during upload)
# Expected: Upload shows progress and "Uploading..." state
```

### 3. Document Search
```bash
# Test: Search documents
curl -X POST http://localhost:8001/api/documents/search \
  -H "Content-Type: application/json" \
  -d '{
    "query": "safety report",
    "top_k": 10
  }'
# Expected: {"success":true,"data":[...],"query":"safety report"}

# UI Test: Visit http://localhost:8080/search
# Expected: Search uses real backend, no mock semantic search
# Expected: Search results show real documents from database
```

### 4. Document Viewer
```bash
# Test: Get single document
curl -X GET "http://localhost:8001/api/documents/{DOCUMENT_ID}"
# Expected: {"success":true,"data":{"id":"...","title":"..."}}

# Test: Get download URL
curl -X GET "http://localhost:8001/api/documents/{DOCUMENT_ID}/presign-download"
# Expected: {"success":true,"data":{"download_url":"https://s3..."}}

# UI Test: Visit http://localhost:8080/document/{DOCUMENT_ID}
# Expected: Shows real document data, no mock fallback
# Expected: Download button works with real S3 presigned URLs
# Expected: Document not found shows null state (no mock data)
```

### 5. Real-time Updates (SSE)
```bash
# Test: SSE connection (use curl or browser DevTools)
curl -N -H "Accept: text/event-stream" http://localhost:8001/api/realtime/updates
# Expected: Streaming connection with document processing events

# UI Test: Open multiple browser tabs
# Expected: Document processing updates appear in real-time
# Expected: New uploads show processing status across all tabs
# Expected: No duplicate document entries from SSE events
```

## User Interface Testing

### Dashboard (/dashboard)
- [ ] Shows real document count (not mock "156 documents")
- [ ] Health status badge reflects actual backend status
- [ ] Recent documents are from database (no "Sample Engineering Report")
- [ ] Real-time updates work for new document processing
- [ ] No mock data visible anywhere on page

### Upload (/upload)
- [ ] "Sample Documents Available" section removed completely
- [ ] Drag & drop works with real backend presign flow
- [ ] Upload button shows "Uploading..." with spinner during upload
- [ ] Upload button disabled when uploads in progress
- [ ] Duplicate uploads prevented (uploadingClientIds tracking)
- [ ] Error handling shows user-friendly messages
- [ ] Success shows real document data from response

### Search (/search)
- [ ] Search uses POST to /api/documents/search endpoint
- [ ] Results come from real database (no mock semantic search)
- [ ] Search query parameter sent correctly in request body
- [ ] Results display real document information
- [ ] Empty search shows appropriate message

### Document Viewer (/document/[id])
- [ ] Document data fetched from /api/documents/{id}
- [ ] Download uses /api/documents/{id}/presign-download
- [ ] Download opens real S3 URLs in new tab
- [ ] Document not found shows null state (no mock fallback)
- [ ] All document fields show real database values

## Error Handling Testing

### Backend Down Scenarios
```bash
# Stop backend service, then test UI
# Expected: Proper error messages, no crashes
# Expected: Health badge shows offline status
```

### Invalid Document IDs
```bash
# Test: Non-existent document
curl -X GET http://localhost:8001/api/documents/invalid-id-123
# Expected: 404 with proper error message

# UI Test: Visit http://localhost:8080/document/invalid-id-123
# Expected: Shows "document not found" state, no mock data
```

### Upload Errors
```bash
# Test: Invalid file type or too large file
# Expected: Proper error handling and user feedback
```

## Performance & UX Testing

### Upload Flow
- [ ] Large file uploads show progress appropriately
- [ ] Multiple file selection works without UI freezing
- [ ] Upload cancellation works (if implemented)
- [ ] Duplicate prevention works across multiple quick clicks

### Real-time Updates
- [ ] SSE connection recovers from network interruptions
- [ ] Document updates don't cause UI flicker or duplicate entries
- [ ] Processing status updates appear promptly
- [ ] Memory usage stays stable during long SSE sessions

## Mock Data Removal Verification

### Complete Mock Removal Checklist
- [ ] No "Sample Engineering Report" or mock documents anywhere
- [ ] No hardcoded document arrays in any component
- [ ] No mock OCR results or classification data
- [ ] No getSampleOCRResults() function calls
- [ ] All API calls go to real backend endpoints
- [ ] No fallback mock data in error scenarios

### Key Files to Verify
- [ ] `frontend/app/(dashboard)/dashboard/page.tsx` - No sampleDocuments array
- [ ] `frontend/app/(dashboard)/upload/page.tsx` - No sample documents section
- [ ] `frontend/app/(dashboard)/search/page.tsx` - No mock semantic search
- [ ] `frontend/app/(dashboard)/document/[id]/page.tsx` - No mock document fallback

## Integration Flow Testing

### Complete Upload-to-View Flow
1. Upload document via /upload page
2. Verify presign → S3 → notify flow works
3. Check real-time processing updates via SSE
4. Verify document appears in /dashboard
5. Search for document via /search
6. View document via /document/[id]
7. Download document via presign-download
8. Verify all steps use real backend data

### Multi-user Simulation
1. Open multiple browser tabs/windows
2. Upload documents from different tabs
3. Verify real-time updates appear in all tabs
4. Verify no duplicate documents from SSE events
5. Verify search works consistently across tabs

## Curl Commands Quick Reference

```bash
# Health check
curl -X GET http://localhost:8001/health

# List documents
curl -X GET http://localhost:8001/api/documents

# Get presign URL
curl -X POST http://localhost:8001/api/documents/presign \
  -H "Content-Type: application/json" \
  -d '{"filename":"test.pdf","content_type":"application/pdf","client_id":"test-123"}'

# Notify upload complete
curl -X POST "http://localhost:8001/api/documents/{DOCUMENT_ID}/uploaded" \
  -H "Content-Type: application/json" \
  -d '{"client_id":"test-123"}'

# Search documents
curl -X POST http://localhost:8001/api/documents/search \
  -H "Content-Type: application/json" \
  -d '{"query":"safety","top_k":10}'

# Get document
curl -X GET "http://localhost:8001/api/documents/{DOCUMENT_ID}"

# Get download URL
curl -X GET "http://localhost:8001/api/documents/{DOCUMENT_ID}/presign-download"

# SSE connection
curl -N -H "Accept: text/event-stream" http://localhost:8001/api/realtime/updates
```

## Success Criteria

### Frontend Integration Complete When:
- [ ] All pages use real backend APIs exclusively
- [ ] No mock data visible anywhere in UI
- [ ] Upload duplicate prevention works reliably
- [ ] Real-time updates work without duplicates
- [ ] Error handling graceful for all failure scenarios
- [ ] Performance acceptable for demo scenarios
- [ ] All curl commands return expected results
- [ ] Complete upload-to-view flow works end-to-end

### Demo Readiness Indicators:
- [ ] Fresh browser load shows real data immediately
- [ ] Document upload and processing demo works smoothly
- [ ] Search finds real documents reliably
- [ ] Download works with real S3 integration
- [ ] Real-time updates impress during multi-tab demo
- [ ] No obvious bugs or error states during normal flow
