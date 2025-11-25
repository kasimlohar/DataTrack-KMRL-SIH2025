# OCR Verification Plan: Frontend → API → Supabase

**Status**: 🟡 Ready for Testing
**Last Updated**: 2025-01-23
**Environment**: Development

---

## 📋 Overview

This document outlines the complete verification process for OCR functionality from frontend upload through backend processing to Supabase storage.

## ✅ Component Status

### 1. Backend OCR Service ✅
- **Status**: Fully Functional
- **Location**: `server/src/services/ocrService.ts`
- **Features**:
  - ✅ Google Cloud Vision API (images, scanned PDFs)
  - ✅ Document AI client initialized (needs processor setup)
  - ✅ Mammoth DOCX extraction (100% accuracy)
  - ✅ pdfjs-dist text extraction
  - ✅ Sharp image preprocessing
  - ✅ Malayalam language support (89-92% confidence)
  - ✅ Multi-level fallback strategy

**Test Results** (from `test-enhanced-ocr.ts`):
- ✅ 12/13 tests passing (92.3% success rate)
- ✅ English text: 92.2% confidence
- ✅ Malayalam text: 89.5% confidence
- ✅ Mixed language: 85% confidence
- ✅ DOCX extraction: 100% confidence, 16-44ms
- ✅ Text PDF: 95% confidence, 82-125ms

### 2. Backend API Endpoints ✅
- **Status**: Configured
- **Location**: `server/src/routes/documents.ts`, `server/src/controllers/documentController.ts`
- **Endpoints**:
  - ✅ `POST /api/documents/upload` - Single file upload
  - ✅ `POST /api/documents/batch-upload` - Multiple files
  - ✅ `GET /api/documents/:id` - Get document with OCR data
  - ✅ `POST /api/documents/:id/reprocess` - Re-run OCR

**Upload Flow**:
```
1. File uploaded via multer (10MB max, 10 files batch)
2. Document record created in DB (status: PENDING)
3. File uploaded to S3/Supabase Storage
4. AI processing started asynchronously:
   - OCR extraction
   - Classification
   - Entity extraction
   - Priority calculation
5. Document content stored in document_content table
6. Notification sent to user
7. Document status updated to COMPLETED
```

### 3. Frontend Upload Page ✅
- **Status**: Fully Implemented with Real API Integration
- **Location**: `client/app/(dashboard)/upload/page.tsx`
- **Features**:
  - ✅ Drag & drop file upload
  - ✅ Multi-file upload support
  - ✅ Real-time progress tracking (5-step pipeline)
  - ✅ OCR results display with tabs:
    - Summary (classification, department, key info)
    - Full text extraction with copy/edit
    - Entities (extracted entities, key-value pairs)
    - Classification (document type, department, priority)
    - Quality assessment (confidence, issues)
  - ✅ Sample documents (3 language variants)
  - ✅ Real API integration via `useDocumentUpload` hook
  - ✅ Backend response polling (retries for async processing)

**Processing Steps Displayed**:
1. **Upload** (0-25%) - File upload to server
2. **OCR** (25-50%) - Text extraction
3. **Classification** (50-75%) - Document categorization
4. **Extraction** (75-90%) - Entity & key-value extraction
5. **Complete** (100%) - Processing finished

### 4. Supabase Database Schema ✅
- **Status**: Fully Defined
- **Location**: `server/db/migrations/001_init.sql`

**Tables**:
- ✅ `document` - Main document metadata
  - `id`, `title`, `file_path`, `file_size`, `mime_type`
  - `category`, `department`, `priority_score`
  - `processing_status`, `processing_metadata`
  - `tags`, `search_vector`
  - `created_by`, `created_at`, `updated_at`

- ✅ `document_content` - OCR and AI results
  - `id`, `document_id` (FK)
  - `extracted_text` - Full OCR text ✅
  - `ocr_confidence` - DECIMAL(3,2) ✅
  - `language_detected` - VARCHAR(10) ✅
  - `page_count` - INTEGER ✅
  - `extracted_entities` - JSONB ✅
  - `key_value_pairs` - JSONB ✅
  - `summary_executive`, `summary_technical`
  - `processing_quality_score` - DECIMAL(3,2) ✅
  - `quality_issues` - TEXT[] ✅

**Indexes**:
- ✅ Full-text search on `document.search_vector`
- ✅ GIN index on `document.tags`
- ✅ Index on `document_content.document_id`
- ✅ Index on `document_content.language_detected`

**RLS Policies**:
- ✅ Users can read own documents
- ✅ Department access for non-confidential docs
- ✅ Explicit access grants via `document_access` table
- ✅ Admin/Director full access

---

## 🧪 Verification Steps

### Step 1: Backend Server Status ✅

**Commands**:
```powershell
# Navigate to server directory
cd server

# Check if server is running
Get-Process | Where-Object {$_.ProcessName -like "*node*"}

# If not running, start server
npm run dev
```

**Expected Output**:
```
🚀 Server running on port 5000
✅ Supabase client initialized
✅ Google Cloud Vision initialized
✅ Document AI client initialized
✅ OCR service ready
```

**Verification**:
- [ ] Server starts without errors
- [ ] Port 5000 listening
- [ ] All services initialized
- [ ] No credential errors

---

### Step 2: Frontend Server Status ✅

**Commands**:
```powershell
# Navigate to client directory
cd client

# Check if running
Get-Process | Where-Object {$_.ProcessName -like "*node*"}

# If not running, start Next.js
npm run dev
```

**Expected Output**:
```
✓ Ready in 2.3s
○ Local:    http://localhost:3000
○ Network:  http://192.168.x.x:3000
```

**Verification**:
- [ ] Frontend starts without errors
- [ ] Accessible at http://localhost:3000
- [ ] No build errors
- [ ] Hot reload working

---

### Step 3: Database Schema Verification ✅

**Option A: Supabase Dashboard**
1. Open https://supabase.com/dashboard
2. Select project: `aiagent-465805` (or your project)
3. Navigate to **Database** → **Tables**
4. Verify tables exist:
   - [ ] `document` table with all columns
   - [ ] `document_content` table with OCR columns:
     - `extracted_text` (TEXT)
     - `ocr_confidence` (DECIMAL)
     - `language_detected` (VARCHAR)
     - `extracted_entities` (JSONB)
     - `key_value_pairs` (JSONB)
     - `quality_issues` (TEXT[])

**Option B: SQL Query** (via Supabase SQL Editor)
```sql
-- Check table structure
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'document_content'
ORDER BY ordinal_position;

-- Check existing documents with OCR data
SELECT
  d.id,
  d.title,
  d.category,
  d.processing_status,
  dc.extracted_text IS NOT NULL as has_ocr_text,
  dc.ocr_confidence,
  dc.language_detected,
  dc.page_count
FROM document d
LEFT JOIN document_content dc ON d.id = dc.document_id
ORDER BY d.created_at DESC
LIMIT 10;
```

**Expected Results**:
- [ ] All columns exist in `document_content`
- [ ] Data types match schema
- [ ] Indexes present
- [ ] RLS policies active

---

### Step 4: Frontend Upload Test (Sample Documents) ✅

**Steps**:
1. Open http://localhost:3000/upload in browser
2. Log in with test user account
3. Click on one of the **Sample Documents**:
   - 📄 "Safety Report Q2 2024.pdf" (English)
   - 💰 "Invoice Mixed Language.pdf" (English/Malayalam)
   - 👥 "Employee Notice Malayalam.pdf" (Malayalam)

**Expected Behavior**:
- [ ] File appears in processing queue
- [ ] 5-step progress pipeline shows:
  - [x] Upload (0-25%)
  - [ ] OCR (25-50%)
  - [ ] Classification (50-75%)
  - [ ] Extraction (75-90%)
  - [ ] Complete (100%)
- [ ] Each step shows animated spinner while processing
- [ ] "View Results" button appears when complete
- [ ] Confidence badge shows percentage (70-95%)
- [ ] Language badge shows detected language (en/ml/mixed)

**Click "View Results" → Verify Tabs**:

**1. Summary Tab**:
- [ ] Classification shows document type (e.g., "Safety Incident Report")
- [ ] Department badge visible (e.g., "Safety & Compliance")
- [ ] Key Information displays 3+ key-value pairs
- [ ] All fields populated from backend response

**2. Text Tab**:
- [ ] Full extracted text displayed (Malayalam Unicode renders correctly)
- [ ] "Copy Text" button works
- [ ] "Edit Results" button enables editing
- [ ] Character and word count shown
- [ ] Text is readable and properly formatted

**3. Entities Tab**:
- [ ] Extracted entities shown as badges (names, dates, locations)
- [ ] Key-value pairs listed (Invoice No, Date, Amount, etc.)
- [ ] Malayalam entities render correctly

**4. Classification Tab**:
- [ ] Document Type card shows category
- [ ] Target Department card shows routing
- [ ] Priority Level badge (High/Medium/Low)

**5. Quality Tab**:
- [ ] OCR quality assessment indicator (green/yellow/red)
- [ ] Confidence score displayed
- [ ] Quality issues listed (if any)
- [ ] "No quality issues detected" message if clean

**Verification Checklist**:
- [ ] Sample upload triggers real API call
- [ ] Processing steps animate correctly
- [ ] OCR results load within 10 seconds
- [ ] All tabs show populated data
- [ ] No errors in browser console (F12 → Console)
- [ ] Malayalam text renders correctly (no � characters)

---

### Step 5: Real File Upload Test 🧪

**Test Files** (from `data/sample-documents/`):
1. `sample-safety-report-english.pdf` (English)
2. `sample-invoice-mixed.pdf` (English/Malayalam)
3. `sample-notice-malayalam.pdf` (Malayalam)
4. `sample-maintenance-report.docx` (DOCX)
5. `sample-scanned-invoice.jpg` (Image)

**Steps**:
1. Click **"Select Files"** or drag & drop files
2. Select one or more test files
3. Observe processing pipeline
4. Wait for completion (10-30 seconds per file)
5. Click "View Results"

**Expected Results**:
- [ ] All file types accepted (PDF, DOCX, JPG, PNG)
- [ ] 10MB limit enforced
- [ ] Multiple files process in parallel
- [ ] Each file shows independent progress
- [ ] OCR completes successfully for all formats
- [ ] Text extraction quality:
  - PDF text: 90-95% confidence
  - DOCX: 100% confidence
  - Scanned images: 80-92% confidence
  - Malayalam: 85-92% confidence

**Error Handling**:
- [ ] File too large → Error toast with message
- [ ] Invalid file type → Rejected with error
- [ ] Network error → Retry mechanism or error state
- [ ] Upload fails → "Error" status with red icon

---

### Step 6: Backend API Response Verification 🧪

**Method 1: Browser DevTools**
1. Open browser DevTools (F12)
2. Go to **Network** tab
3. Upload a document
4. Find POST request to `/api/documents/upload`
5. Click on request → **Response** tab

**Expected Response** (single upload):
```json
{
  "success": true,
  "data": {
    "document": {
      "id": "uuid-here",
      "title": "Sample Document.pdf",
      "file_name": "Sample Document.pdf",
      "file_type": "application/pdf",
      "file_size": 245678,
      "file_url": "https://s3.amazonaws.com/...",
      "category": "SAFETY",
      "department": "SAFETY",
      "status": "PROCESSING",
      "tags": ["uploaded-from-ui"],
      "created_at": "2025-01-23T10:30:00Z",
      "updated_at": "2025-01-23T10:30:00Z"
    },
    "message": "Document uploaded successfully. AI processing started."
  }
}
```

**Verification**:
- [ ] Response `success: true`
- [ ] Document ID returned
- [ ] File URL present (S3 or Supabase)
- [ ] Status is "PENDING" or "PROCESSING"
- [ ] No error messages

**Method 2: GET Document Details**
1. Find GET request to `/api/documents/{id}`
2. Verify response includes OCR data:

```json
{
  "success": true,
  "data": {
    "id": "uuid-here",
    "title": "Sample Document.pdf",
    "category": "SAFETY",
    "department": "SAFETY",
    "processing_status": "COMPLETED",
    "content": {
      "extracted_text": "Full extracted text here...",
      "ocr_confidence": 0.92,
      "language_detected": "en",
      "page_count": 3,
      "extracted_entities": {
        "dates": ["2024-06-15"],
        "persons": ["John Kumar", "Dr. Sarah Wilson"],
        "locations": ["Aluva Station"]
      },
      "key_value_pairs": {
        "Incident ID": "SIR/2024/067",
        "Date": "June 15, 2024",
        "Location": "Aluva Station Platform 2"
      },
      "processing_quality_score": 0.94,
      "quality_issues": []
    }
  }
}
```

**Verification**:
- [ ] `content` object present
- [ ] `extracted_text` populated
- [ ] `ocr_confidence` is numeric (0.0 to 1.0)
- [ ] `language_detected` correct (en/ml/ta)
- [ ] `extracted_entities` has data
- [ ] `key_value_pairs` has data
- [ ] `quality_issues` array (empty if no issues)

---

### Step 7: Supabase Database Verification 🧪

**Method 1: Supabase Table Editor**
1. Go to Supabase Dashboard → **Database** → **Table Editor**
2. Select `document` table
3. Find recently uploaded document
4. Note the document `id`
5. Switch to `document_content` table
6. Filter by `document_id` = {id from step 4}
7. Verify columns populated:
   - [ ] `extracted_text` has full text
   - [ ] `ocr_confidence` has decimal value (e.g., 0.92)
   - [ ] `language_detected` has language code
   - [ ] `extracted_entities` has JSON data
   - [ ] `key_value_pairs` has JSON data
   - [ ] `quality_issues` has array (may be empty)

**Method 2: SQL Query** (Supabase SQL Editor)
```sql
-- Get latest 5 documents with OCR data
SELECT
  d.id,
  d.title,
  d.file_type,
  d.category,
  d.processing_status,
  d.created_at,
  LENGTH(dc.extracted_text) as text_length,
  dc.ocr_confidence,
  dc.language_detected,
  dc.page_count,
  jsonb_pretty(dc.extracted_entities) as entities,
  jsonb_pretty(dc.key_value_pairs) as key_values,
  dc.quality_issues
FROM document d
JOIN document_content dc ON d.id = dc.document_id
WHERE d.deleted_at IS NULL
ORDER BY d.created_at DESC
LIMIT 5;
```

**Expected Results**:
- [ ] Records exist for uploaded documents
- [ ] `extracted_text` length > 100 characters
- [ ] `ocr_confidence` between 0.70 and 1.00
- [ ] `language_detected` matches file (en, ml, mixed)
- [ ] `entities` JSON has data
- [ ] `key_values` JSON has data
- [ ] `processing_status` = "COMPLETED"

**Method 3: Full-Text Search Test**
```sql
-- Test search functionality
SELECT
  d.title,
  d.category,
  ts_rank(d.search_vector, to_tsquery('english', 'safety | incident | report')) as rank,
  dc.extracted_text
FROM document d
JOIN document_content dc ON d.id = dc.document_id
WHERE d.search_vector @@ to_tsquery('english', 'safety | incident | report')
ORDER BY rank DESC
LIMIT 10;
```

**Verification**:
- [ ] Search returns relevant documents
- [ ] Rank scores are reasonable
- [ ] Extracted text searchable

---

### Step 8: End-to-End Flow Test 🧪

**Complete User Journey**:

1. **Upload Phase**:
   - [ ] Navigate to `/upload`
   - [ ] Upload `sample-invoice-mixed.pdf` (Malayalam + English)
   - [ ] Observe progress: Upload → OCR → Classification → Extraction → Complete
   - [ ] Processing completes in < 30 seconds

2. **Results Phase**:
   - [ ] Click "View Results"
   - [ ] **Summary tab**: Classification = "Bilingual Invoice", Department = "Finance"
   - [ ] **Text tab**: See both English and Malayalam text correctly rendered
   - [ ] **Entities tab**: See invoice number, dates, amounts
   - [ ] **Classification tab**: Priority = "Medium"
   - [ ] **Quality tab**: Confidence > 80%, quality issues noted for mixed language

3. **Document View Phase**:
   - [ ] Navigate to `/documents` (document list page)
   - [ ] Find uploaded document in list
   - [ ] Click to open document detail page
   - [ ] Verify OCR data displayed in document view
   - [ ] Extracted text visible
   - [ ] Metadata shows OCR confidence and language

4. **Database Phase**:
   - [ ] Check Supabase `document` table → document record exists
   - [ ] Check `document_content` table → OCR data saved
   - [ ] Verify `extracted_text` contains Malayalam Unicode correctly
   - [ ] Verify `key_value_pairs` has invoice details
   - [ ] Verify `language_detected` = "ml" or "mixed"

5. **Search Phase** (if search implemented):
   - [ ] Search for invoice number or Malayalam keyword
   - [ ] Document appears in results
   - [ ] Full-text search works on extracted text

**Success Criteria**:
- [ ] All 5 phases complete without errors
- [ ] Malayalam text displays correctly throughout
- [ ] OCR confidence > 80%
- [ ] Data persists in database
- [ ] Document searchable

---

## 🐛 Troubleshooting

### Issue 1: OCR Results Not Displaying

**Symptoms**:
- Processing completes but "View Results" shows empty data
- Tabs have no content

**Diagnosis**:
1. Check browser console (F12) for errors
2. Check Network tab → GET `/api/documents/{id}` response
3. Verify `content` object exists in response

**Solutions**:
- If `content` is null: Backend OCR failed, check server logs
- If `content` exists but not displaying: Frontend mapping issue
- Check `client/app/(dashboard)/upload/page.tsx` line ~490 (OCR result mapping)

---

### Issue 2: Backend Processing Fails

**Symptoms**:
- Document stuck in "OCR" or "Classification" step
- Status never reaches "Completed"
- Error icon appears

**Diagnosis**:
1. Check server terminal logs:
   ```powershell
   # Look for errors
   cd server
   npm run dev
   # Watch for "❌" emoji errors
   ```
2. Check `server/logs/` directory (if logging enabled)
3. Verify Google Cloud credentials:
   ```powershell
   $env:GOOGLE_APPLICATION_CREDENTIALS
   # Should output: D:/SIH 2025/KMRL Project/DataTrack-KMRL-SIH2025/server/config/google-cloud-credentials.json
   ```

**Solutions**:
- **Credential Error**: Fix path in `server/.env`
- **OCR Service Error**: Check `ocrService.ts` line 50-100 (initialization)
- **Document AI Processor Missing**: Skip Document AI, use Vision API fallback
- **File Type Unsupported**: Check `ocrService.ts` supported formats

---

### Issue 3: Database Connection Error

**Symptoms**:
- 500 error on upload
- "Failed to connect to database" error

**Diagnosis**:
1. Check Supabase credentials in `server/.env`:
   ```
   SUPABASE_URL=https://xxx.supabase.co
   SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1N...
   SUPABASE_SERVICE_KEY=eyJhbGciOiJIUzI1N...
   ```
2. Verify internet connection
3. Check Supabase project status (not paused)

**Solutions**:
- Update credentials in `.env`
- Restart server after env changes
- Check Supabase dashboard for service status

---

### Issue 4: Malayalam Text Shows as �

**Symptoms**:
- Malayalam text displays as boxes or question marks
- Unicode not rendering

**Diagnosis**:
1. Check browser encoding (should be UTF-8)
2. Verify database column encoding:
   ```sql
   SELECT
     table_name,
     column_name,
     character_set_name,
     collation_name
   FROM information_schema.columns
   WHERE table_name = 'document_content' AND column_name = 'extracted_text';
   ```

**Solutions**:
- Ensure database uses UTF-8 encoding
- Check frontend font supports Malayalam (use system fonts)
- Verify API response headers include `Content-Type: application/json; charset=utf-8`
- Test with known Malayalam text: "കൊച്ചി മെട്രോ" should render as "Kochi Metro"

---

### Issue 5: File Upload Fails (413 Entity Too Large)

**Symptoms**:
- Upload fails with 413 error
- Files over 10MB rejected

**Diagnosis**:
1. Check file size limit in `server/src/routes/documents.ts` (line 20-30)
2. Check multer configuration

**Solutions**:
- Increase limit in multer:
  ```typescript
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB
  }
  ```
- Update frontend validation to match

---

## 📊 Success Metrics

After completing all verification steps, check:

- ✅ **Frontend**: Upload UI works, progress tracking accurate
- ✅ **Backend**: API endpoints return correct data
- ✅ **OCR Service**: Text extraction working for all formats
- ✅ **Database**: Data persists correctly with all OCR fields
- ✅ **Language Support**: Malayalam Unicode renders correctly
- ✅ **Performance**: Processing completes within 30 seconds
- ✅ **Error Handling**: Failures handled gracefully with user feedback
- ✅ **Quality**: OCR confidence > 80% for good quality documents

---

## 🚀 Next Steps (Optional Enhancements)

### 1. Document AI Processor Setup (Recommended)
**Time**: 5 minutes
**Benefit**: 95%+ accuracy, table detection, layout preservation

**Steps**:
1. Go to https://console.cloud.google.com/ai/document-ai/processors?project=aiagent-465805
2. Click **"Create Processor"**
3. Select **"Document OCR"**
4. Name: `kmrl-document-ocr`
5. Region: `us` (match GOOGLE_DOCUMENT_AI_LOCATION in .env)
6. Copy processor ID (format: `abc123def456...`)
7. Add to `server/.env`:
   ```
   GOOGLE_DOCUMENT_AI_PROCESSOR_ID=abc123def456...
   ```
8. Restart backend server
9. Test with sample PDF

**Verification**:
```powershell
cd server
npx tsx scripts/test-document-ai.ps1
```

### 2. Real-Time Updates with WebSockets
- Show OCR progress in real-time (not just polling)
- Notify when processing completes
- Display extracted text as it streams

### 3. Advanced Search
- Enable full-text search on extracted_text
- Search by entity (person names, dates, amounts)
- Multilingual search (English + Malayalam)

### 4. OCR Quality Improvement
- Implement preprocessing enhancements (deskew, denoise)
- Add confidence threshold for manual review triggers
- Enable human-in-the-loop corrections

### 5. Batch Processing Dashboard
- Show processing queue status
- Display OCR success rates by document type
- Export OCR results to CSV/Excel

---

## 📝 Test Execution Log

**Date**: _____________
**Tester**: _____________
**Environment**: Development / Staging / Production

| Step | Test Case | Status | Notes |
|------|-----------|--------|-------|
| 1 | Backend server running | ☐ Pass ☐ Fail | |
| 2 | Frontend server running | ☐ Pass ☐ Fail | |
| 3 | Database schema verified | ☐ Pass ☐ Fail | |
| 4 | Sample document upload | ☐ Pass ☐ Fail | |
| 5 | Real file upload (PDF) | ☐ Pass ☐ Fail | |
| 6 | Real file upload (DOCX) | ☐ Pass ☐ Fail | |
| 7 | Real file upload (Image) | ☐ Pass ☐ Fail | |
| 8 | Malayalam text rendering | ☐ Pass ☐ Fail | |
| 9 | API response validation | ☐ Pass ☐ Fail | |
| 10 | Database data persistence | ☐ Pass ☐ Fail | |
| 11 | OCR results display | ☐ Pass ☐ Fail | |
| 12 | End-to-end flow | ☐ Pass ☐ Fail | |

**Overall Result**: ☐ All Tests Passed ☐ Some Tests Failed
**Issues Found**: _____________________________________________
**Resolution**: ______________________________________________

---

## 📞 Support

**Documentation**:
- [OCR Quick Start Guide](./OCR_QUICK_START.md)
- [Document AI Setup](./DOCUMENT_AI_SETUP.md)
- [Database Schema](./docs/database-schema.md)

**Logs**:
- Backend: `server/logs/` (if enabled) or terminal output
- Frontend: Browser DevTools Console (F12)
- Supabase: Dashboard → Logs

**Common Commands**:
```powershell
# Backend logs
cd server
npm run dev | Out-File -FilePath logs.txt

# Check OCR service status
npx tsx scripts/test-enhanced-ocr.ts

# Check Document AI
npx tsx scripts/test-document-ai.ps1

# Database query
# (Use Supabase SQL Editor)
```

---

**End of Verification Plan** ✅
