# DataTrack Pipeline Quick Reference

## 🚀 Run Complete Verification

### Bash (Linux/Mac/WSL)
```bash
chmod +x verify-pipeline.sh
./verify-pipeline.sh
```

### PowerShell (Windows)
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
.\verify-pipeline.ps1 -Verbose
```

---

## 🔍 Manual Step-by-Step Testing

### 1. Health Check
```bash
curl http://localhost:8001/health
# Expected: {"success": true, "data": {"status": "ok"}}
```

### 2. Presign Upload
```bash
curl -X POST "http://localhost:8001/api/documents/presign?user_id=18da6012-2c28-4eef-8f6e-90416211db48" \
  -H "Content-Type: application/json" \
  -d '{"filename":"test.pdf","content_type":"application/pdf","file_size":1024,"client_id":"test-123"}'
```

### 3. Upload Complete Callback
```bash
curl -X POST "http://localhost:8001/api/documents/{DOCUMENT_ID}/uploaded?user_id=18da6012-2c28-4eef-8f6e-90416211db48" \
  -H "Content-Type: application/json" \
  -d '{"client_id":"test-123","file_size":1024}'
```

### 4. AI Processing Tests
```bash
# Classification
curl -X POST "http://localhost:8001/api/v1/classify" \
  -H "Content-Type: application/json" \
  -d '{"text":"URGENT Safety incident at metro station"}'

# Entity Extraction
curl -X POST "http://localhost:8001/api/v1/extract" \
  -H "Content-Type: application/json" \
  -d '{"text":"Report by John Kumar on 15/06/2024","category":"SAFETY"}'

# Priority Scoring
curl -X POST "http://localhost:8001/api/v1/priority" \
  -H "Content-Type: application/json" \
  -d '{"text":"URGENT immediate action required","category":"SAFETY"}'

# Summarization
curl -X POST "http://localhost:8001/api/v1/summarize" \
  -H "Content-Type: application/json" \
  -d '{"text":"Long document text...","category":"SAFETY","max_summary_length":200}'
```

### 5. SSE Real-time Events
```bash
# Stream events (Ctrl+C to stop)
curl -N -H "Accept: text/event-stream" http://localhost:8001/api/realtime/updates

# Test notification
curl -X POST "http://localhost:8001/api/realtime/test/document-processed?user_id=18da6012-2c28-4eef-8f6e-90416211db48"
```

---

## 🗄️ Database Verification

### Supabase REST API
```bash
# Get documents
curl "https://your-project.supabase.co/rest/v1/documents?select=*" \
  -H "apikey: your-key" -H "Authorization: Bearer your-jwt"

# Get entities
curl "https://your-project.supabase.co/rest/v1/entities?document_id=eq.{DOCUMENT_ID}&select=*" \
  -H "apikey: your-key" -H "Authorization: Bearer your-jwt"
```

### Direct SQL (if accessible)
```sql
-- Document status
SELECT id, title, status, category, priority FROM documents ORDER BY created_at DESC LIMIT 5;

-- Processing jobs
SELECT document_id, type, status, started_at, finished_at FROM jobs ORDER BY created_at DESC LIMIT 10;

-- Extracted entities
SELECT document_id, entity_type, entity_value, confidence FROM entities ORDER BY created_at DESC LIMIT 10;
```

---

## 🌐 Frontend Testing

### URL Endpoints
- Dashboard: http://localhost:8080/dashboard
- Upload: http://localhost:8080/upload
- Search: http://localhost:8080/search
- Document View: http://localhost:8080/document/{DOCUMENT_ID}

### Browser DevTools Checks
1. **Network Tab**: Watch for API calls during upload
2. **Console Tab**: Check for SSE connection logs
3. **Application Tab**: Verify local storage/session data

---

## 🔧 Quick Troubleshooting

### Common Issues & Fixes

**Backend Not Responding**
```bash
# Check if backend is running
curl -I http://localhost:8001/health
# Start backend if needed
cd backend && python -m uvicorn src.main:app --host 0.0.0.0 --port 8001 --reload
```

**Frontend Not Loading**
```bash
# Check if frontend is running
curl -I http://localhost:8080
# Start frontend if needed
cd frontend && npm run dev
```

**Database Connection Issues**
```bash
# Test Supabase connection
curl -X POST "http://localhost:8001/api/documents/test/supabase"
```

**S3/Storage Issues**
```bash
# Check S3 configuration
curl -X GET "http://localhost:8001/api/documents/test/storage"
```

**User/Auth Issues**
```bash
# Test with demo user workflow
curl -X POST "http://localhost:8001/api/documents/test/workflow?user_id=18da6012-2c28-4eef-8f6e-90416211db48"
```

---

## 📊 Expected Response Codes

| Endpoint | Method | Success Code | Response Contains |
|----------|--------|--------------|-------------------|
| /health | GET | 200 | `"success": true` |
| /api/documents/presign | POST | 200 | `document_id`, `upload_url` |
| S3 Upload URL | PUT | 200/204 | Empty body |
| /api/documents/{id}/uploaded | POST | 200 | `"processing_started": true` |
| /api/v1/classify | POST | 200 | `"category"` field |
| /api/v1/extract | POST | 200 | `"entities"` array |
| /api/v1/priority | POST | 200 | `"priority_score"` |
| /api/v1/summarize | POST | 200 | `"executive_summary"` |
| /api/realtime/updates | GET | 200 | SSE stream |

---

## 📝 Test Data Templates

### Test Document Content
```
URGENT Safety Incident Report
Date: 2025-11-30
Location: Aluva Station Platform 2
Incident: Passenger slip during monsoon
Contact: Safety Officer John Kumar
Priority: High - Immediate action required
```

### Test UUIDs
```
User ID: 18da6012-2c28-4eef-8f6e-90416211db48
Document ID: 550e8400-e29b-41d4-a716-446655440000
Client ID: client-1732901234567
```

---

## ⚡ One-Line Tests

```bash
# Full pipeline test
./verify-pipeline.sh && echo "✅ PIPELINE WORKING" || echo "❌ PIPELINE ISSUES"

# Backend connectivity
curl -s http://localhost:8001/health | jq '.success' | grep -q true && echo "✅ BACKEND UP" || echo "❌ BACKEND DOWN"

# AI services test
curl -s -X POST http://localhost:8001/api/v1/classify -H "Content-Type: application/json" -d '{"text":"safety incident"}' | jq '.success' | grep -q true && echo "✅ AI WORKING" || echo "❌ AI ISSUES"

# SSE test
timeout 3s curl -N -H "Accept: text/event-stream" http://localhost:8001/api/realtime/updates >/dev/null 2>&1 && echo "✅ SSE UP" || echo "❌ SSE DOWN"
```

This quick reference provides everything needed for rapid DataTrack pipeline verification! 🚀
