# Upload Page Integration Plan

**Document:** Step-by-step guide to fully integrate the upload page with backend
**Target:** Complete end-to-end document upload, storage, and processing

---

## Prerequisites

Before starting, ensure you have:

- [ ] Node.js 18+ installed
- [ ] Python 3.11+ installed
- [ ] Docker installed (for Redis)
- [ ] AWS/S3 credentials configured OR MinIO running locally
- [ ] Supabase project with service role key
- [ ] Gemini API key

---

## Step 1: Database Schema Fix (Critical)

The documents table is missing required columns. Run this migration:

### Create Migration File

```sql
-- backend/migrations/004_add_document_upload_columns.sql

BEGIN;

-- Add missing columns for document upload flow
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS filename TEXT;
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS content_type TEXT;
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS file_size BIGINT;
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS s3_key TEXT;

-- Add index for S3 key lookups
CREATE INDEX IF NOT EXISTS idx_documents_s3_key ON public.documents (s3_key);
CREATE INDEX IF NOT EXISTS idx_documents_filename ON public.documents (filename text_pattern_ops);

-- Update migration history
INSERT INTO public.migration_history (version, description, checksum)
VALUES (
  '004_add_document_upload_columns',
  'Add filename, content_type, file_size, s3_key columns to documents table',
  'sha256:' || encode(digest('004_upload_columns_2025_11_29', 'sha256'), 'hex')
)
ON CONFLICT (version) DO NOTHING;

COMMIT;
```

### Run Migration

Option A - Via Supabase Dashboard:
1. Go to Supabase Dashboard → SQL Editor
2. Paste the migration SQL
3. Run

Option B - Via Python script:
```bash
cd backend
python -c "
from src.clients.supabase_client import get_supabase_admin
supabase = get_supabase_admin()
# Run migration via RPC or direct SQL
"
```

### Verify Migration

```bash
curl -X GET "http://localhost:8001/api/documents/test/supabase"
```

Expected: `"success": true`

---

## Step 2: Environment Configuration

### Backend (.env)

Ensure `backend/.env` has:

```env
# Required for upload flow
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...your-service-role-key
S3_BUCKET=datatrack-documents
S3_REGION=ap-south-1
S3_ACCESS_KEY=your-access-key
S3_SECRET_KEY=your-secret-key
# For AWS S3, leave S3_ENDPOINT_URL empty or unset
# For MinIO, set S3_ENDPOINT_URL=http://localhost:9000
REDIS_URL=redis://localhost:6379/0
GEMINI_API_KEY=your-gemini-key
```

### Frontend (.env.local)

Ensure `frontend/.env.local` has:

```env
# CRITICAL: Use port 8001 to match backend
NEXT_PUBLIC_API_URL=http://localhost:8001
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...your-anon-key
NEXT_PUBLIC_ENABLE_REAL_UPLOAD=true
```

---

## Step 3: Start Infrastructure

### Terminal 1: Redis

```bash
docker run -d --name redis-datatrack -p 6379:6379 redis:alpine

# Verify
docker ps | grep redis
```

### Terminal 2: Backend API

```powershell
cd backend
$env:PYTHONPATH = "D:\SIH 2025\KMRL Project\DataTrack-KMRL-SIH2025\backend"
python -m uvicorn src.main:app --host 0.0.0.0 --port 8001 --reload
```

### Terminal 3: Frontend

```bash
cd frontend
npm run dev
```

### Terminal 4: Worker (for AI processing)

```powershell
cd backend
$env:PYTHONPATH = "D:\SIH 2025\KMRL Project\DataTrack-KMRL-SIH2025\backend"
python worker.py --worker-id local-worker
```

---

## Step 4: Test API Endpoints

### Health Check

```bash
curl http://localhost:8001/health
```

Expected:
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "services": { "gemini": "healthy", "supabase": "healthy" }
  }
}
```

### Test Presigned URL Generation

```bash
curl -X POST "http://localhost:8001/api/documents/presign?user_id=test-user-123" \
  -H "Content-Type: application/json" \
  -d '{
    "filename": "test-document.pdf",
    "content_type": "application/pdf",
    "file_size": 102400
  }'
```

Expected:
```json
{
  "success": true,
  "data": {
    "document_id": "uuid-here",
    "upload_url": "https://s3...presigned-url",
    "s3_key": "documents/test-user-123/uuid.pdf",
    "expires_at": "2025-11-29T01:00:00Z"
  }
}
```

### Test Direct S3 Upload (with curl)

```bash
# Replace <upload_url> with URL from previous step
# Replace <file_path> with actual file
curl -X PUT "<upload_url>" \
  -H "Content-Type: application/pdf" \
  --data-binary @<file_path>
```

### Test Upload Callback

```bash
curl -X POST "http://localhost:8001/api/documents/<document_id>/uploaded?user_id=test-user-123" \
  -H "Content-Type: application/json" \
  -d '{
    "s3_key": "documents/test-user-123/<document_id>.pdf",
    "file_size": 102400
  }'
```

Expected:
```json
{
  "success": true,
  "document_id": "uuid",
  "job_id": "job-uuid",
  "status": "PROCESSING"
}
```

---

## Step 5: Test Full Upload Flow via UI

1. Open browser: http://localhost:8080
2. Navigate to Upload page
3. Drag and drop a PDF file
4. Watch progress indicators:
   - Preparing (10%) - Getting presigned URL
   - Uploading (20-80%) - S3 upload
   - Uploaded (85%) - Notifying backend
   - Processing (90-95%) - AI pipeline
   - Complete (100%) - Results displayed

### Debug If Upload Fails

1. **Check browser console** for errors
2. **Check backend logs** in Terminal 2
3. **Check S3 CORS** if direct upload fails:
   - Frontend will automatically fall back to proxy upload
   - Apply CORS config from `AWS/s3-cors-policy.json`

---

## Step 6: Verify Database Records

### Check document in Supabase

```sql
SELECT id, filename, status, category, priority, s3_key, created_at
FROM documents
ORDER BY created_at DESC
LIMIT 5;
```

### Check processing job

```sql
SELECT id, document_id, type, status, started_at, finished_at
FROM jobs
ORDER BY created_at DESC
LIMIT 5;
```

### Check extracted entities

```sql
SELECT id, document_id, entity_type, entity_value, confidence
FROM entities
WHERE document_id = '<your-document-id>'
ORDER BY confidence DESC;
```

---

## Step 7: Test SSE Real-time Updates

### Manual SSE Test

```bash
curl -N http://localhost:8001/api/realtime/updates?client_id=test-client
```

Should output SSE events:
```
event: connection_established
data: {"connection_id":"...","timestamp":"..."}

event: ping
data: {"timestamp":"..."}
```

### Trigger Test Events

```bash
# Send test notification
curl -X POST "http://localhost:8001/api/realtime/test/notification?user_id=test-user-123&title=Test&message=Hello"
```

### Verify in Frontend

1. Open DevTools → Network → Filter by EventStream
2. Look for `/api/realtime/updates` connection
3. Upload a document and watch for events

---

## Step 8: Troubleshooting Guide

### Issue: "Failed to get upload URL"

**Cause:** Backend not running or wrong port
**Fix:**
```bash
# Check backend is running
curl http://localhost:8001/health

# If not, start it
cd backend
python -m uvicorn src.main:app --port 8001 --reload
```

### Issue: "S3 upload failed: CORS error"

**Cause:** S3 bucket CORS not configured
**Fix:**
1. Go to AWS S3 Console → Bucket → Permissions → CORS
2. Add configuration from `AWS/s3-cors-policy.json`
3. Or use proxy upload (automatic fallback)

### Issue: "Document stuck in PROCESSING"

**Cause:** Worker not running
**Fix:**
```bash
cd backend
python worker.py --worker-id local-worker

# Check Redis has jobs
redis-cli LLEN datatrack:jobs:pending
```

### Issue: "Supabase connection failed"

**Cause:** Missing or invalid credentials
**Fix:**
1. Verify `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in backend/.env
2. Test: `curl http://localhost:8001/api/documents/test/supabase`

### Issue: "No SSE events received"

**Cause:** SSE connection not established or wrong user ID
**Fix:**
1. Check DevTools Network tab for SSE connection
2. Verify client_id matches user_id used for upload
3. Check backend logs for SSE events

---

## Step 9: Production Checklist

Before deploying:

- [ ] All `.env` files have production values
- [ ] S3 bucket has proper CORS and policies
- [ ] Redis is running as managed service
- [ ] Worker is running as background service
- [ ] Database migrations applied to production
- [ ] SSL/HTTPS configured for all endpoints
- [ ] Rate limiting configured in production
- [ ] Error monitoring (Sentry) configured
- [ ] Health checks enabled for all services

---

## Quick Reference Commands

```bash
# Start everything (PowerShell)
# Terminal 1
docker run -d -p 6379:6379 redis:alpine

# Terminal 2
cd backend; python -m uvicorn src.main:app --port 8001 --reload

# Terminal 3
cd frontend; npm run dev

# Terminal 4
cd backend; python worker.py

# Test health
curl http://localhost:8001/health
curl http://localhost:8080

# Test upload
curl -X POST "http://localhost:8001/api/documents/presign?user_id=test" \
  -H "Content-Type: application/json" \
  -d '{"filename":"test.pdf","content_type":"application/pdf","file_size":1024}'
```

---

**Integration Complete!** 🎉

Once all steps are verified, the upload page should be fully functional with:
- ✅ Presigned URL generation
- ✅ Direct S3 uploads (or proxy fallback)
- ✅ Document record creation in Supabase
- ✅ AI processing pipeline execution
- ✅ Real-time SSE updates
- ✅ Classification, extraction, and summarization results
