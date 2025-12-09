# 📋 Manual Testing Guide: DataTrack Document Tracking System

## 🎯 Overview
This guide will help you manually test the complete document tracking workflow from upload to task management.

---

## 👥 Test User Accounts

### Available Test Users (from migration)

| Email | Password | Role | ID (UUID from DB) | Use Case |
|-------|----------|------|-------------------|----------|
| `admin@kmrl.gov.in` | `Demo@123` | **admin** | Check DB | Full system access, user management |
| `md@kmrl.gov.in` | `Demo@123` | **manager** | Check DB | Managing Director - approves all |
| `engg.manager@kmrl.gov.in` | `Demo@123` | **manager** | Check DB | Engineering Manager - engineering docs |
| `finance.manager@kmrl.gov.in` | `Demo@123` | **manager** | Check DB | Finance Manager - finance/budget docs |
| `safety@kmrl.gov.in` | `Demo@123` | **officer** | Check DB | Safety Officer - safety reports |
| `ops.staff@kmrl.gov.in` | `Demo@123` | **staff** | Check DB | Operations Staff - daily tasks |
| `maint.staff@kmrl.gov.in` | `Demo@123` | **staff** | Check DB | Maintenance Staff - maintenance tasks |
| `hr@kmrl.gov.in` | `Demo@123` | **officer** | Check DB | HR Officer - HR documents |
| `legal@kmrl.gov.in` | `Demo@123` | **officer** | Check DB | Legal Advisor - legal documents |
| `viewer@kmrl.gov.in` | `Demo@123` | **viewer** | Check DB | Read-only access |

---

## 🔍 Troubleshooting: Documents Not Showing in Frontend

### Issue: Uploaded documents don't appear in search/browse

This is likely due to one of these reasons:

### ✅ Solution 1: Check Backend API is Running

**Verify backend is accessible:**
```powershell
# Test backend health
Test-NetConnection -ComputerName localhost -Port 8001

# Test API endpoint
Invoke-WebRequest -Uri "http://localhost:8001/health" -UseBasicParsing
```

**Expected Response:**
```json
{
  "status": "healthy",
  "timestamp": "2025-12-09T...",
  "services": {
    "database": "connected",
    "s3": "configured"
  }
}
```

---

### ✅ Solution 2: Verify Authentication Token

The frontend needs a valid authentication token to fetch documents.

**Check in Browser DevTools:**
1. Open browser DevTools (F12)
2. Go to **Application** → **Local Storage** → `http://localhost:3000`
3. Look for: `auth_token` or `supabase.auth.token`
4. Check **Network** tab for API calls to `/api/documents`
5. Verify `Authorization` header is present

**Check API Response:**
```javascript
// In browser console (F12)
fetch('http://localhost:8001/api/documents?page=1&page_size=20', {
  headers: {
    'Authorization': 'Bearer YOUR_TOKEN_HERE',
    'Content-Type': 'application/json'
  }
})
.then(r => r.json())
.then(d => console.log(d))
```

---

### ✅ Solution 3: Check Database for Documents

**Verify documents exist in database:**

```powershell
# Connect to Supabase/PostgreSQL
# Replace with your database connection details
```

**SQL Query:**
```sql
-- Check if documents exist
SELECT id, title, filename, status, created_by, created_at
FROM public.documents
ORDER BY created_at DESC
LIMIT 10;

-- Check document count by user
SELECT created_by, COUNT(*) as doc_count, status
FROM public.documents
GROUP BY created_by, status;

-- Check specific user's documents
SELECT id, title, filename, status, created_at
FROM public.documents
WHERE created_by = 'admin@kmrl.gov.in'  -- Replace with your user email
ORDER BY created_at DESC;
```

---

### ✅ Solution 4: Check API Endpoint Configuration

**Verify frontend API configuration:**

**File:** `frontend/.env.local` or `frontend/.env`

```bash
NEXT_PUBLIC_API_URL=http://localhost:8001
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-key
```

**File:** `frontend/lib/api-service.ts`

Check `API_BASE_URL` constant:
```typescript
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001';
```

---

### ✅ Solution 5: Check CORS Configuration

**Backend CORS must allow frontend origin:**

**File:** `backend/src/main.py`

```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",  # Frontend dev server
        "http://localhost:3001",  # Alternative port
        # Add your deployed frontend URL
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

**Test CORS:**
```powershell
# Send OPTIONS request to check CORS
Invoke-WebRequest -Uri "http://localhost:8001/api/documents" `
  -Method OPTIONS `
  -Headers @{"Origin"="http://localhost:3000"}
```

---

### ✅ Solution 6: Force Refresh & Clear Cache

1. **Hard refresh browser:** `Ctrl + Shift + R` (Windows) or `Cmd + Shift + R` (Mac)
2. **Clear browser cache:**
   - Open DevTools (F12)
   - Right-click refresh button → **Empty Cache and Hard Reload**
3. **Clear localStorage:**
   ```javascript
   // In browser console
   localStorage.clear();
   sessionStorage.clear();
   // Then refresh page
   ```

---

## 🧪 Complete Testing Workflow

### Step 1: Upload Document as Admin

**User:** `admin@kmrl.gov.in` | Password: `Demo@123`

1. **Login to Frontend:**
   ```
   URL: http://localhost:3000/login
   Email: admin@kmrl.gov.in
   Password: Demo@123
   ```

2. **Navigate to Upload Page:**
   ```
   URL: http://localhost:3000/upload
   ```

3. **Upload a Test Document:**
   - Click **Browse** or drag & drop
   - Select file: Use `test-files/urgent_safety_report.txt`
   - Fill metadata:
     - **Title:** "Safety Incident Report - Station Alpha"
     - **Category:** SAFETY
     - **Priority:** 8 (High)
     - **Description:** "Urgent safety incident requiring immediate review"
   - Click **Upload**

4. **Monitor Upload Progress:**
   - Watch progress bar (0% → 100%)
   - Status transitions:
     - `Preparing` → `Uploading` → `Processing` → `Completed`
   - Copy **Document ID** from the UI or URL

5. **Verify Upload:**
   ```
   URL: http://localhost:3000/search
   ```
   - Document should appear in list
   - Status: `COMPLETED`
   - Created by: `admin@kmrl.gov.in`

---

### Step 2: View Document as Manager

**User:** `md@kmrl.gov.in` | Password: `Demo@123`

1. **Logout and Login as Manager:**
   ```
   Email: md@kmrl.gov.in
   Password: Demo@123
   ```

2. **Search for Document:**
   ```
   URL: http://localhost:3000/search
   ```
   - Search by title: "Safety Incident"
   - Or filter by category: SAFETY
   - Or browse all documents

3. **View Document Details:**
   - Click on document card
   - URL: `http://localhost:3000/documents/{document_id}`
   - Verify tabs:
     - **Overview:** Metadata, status, OCR confidence
     - **Content:** Extracted text, summary
     - **Entities:** Detected persons, locations, amounts
     - **Workflow:** Task timeline
     - **RAG:** Ask questions about document

4. **Check Auto-Created Task:**
   - Go to **Workflow** tab
   - Should see automatically created task:
     - Title: "Review: Safety Incident Report - Station Alpha"
     - Status: `todo` (unassigned)
     - Priority: 8
     - No assignee yet

---

### Step 3: Assign Task to Staff

**User:** `md@kmrl.gov.in` (Manager)

1. **Navigate to Manager Inbox:**
   ```
   URL: http://localhost:3000/manager/inbox
   ```
   - Shows all unassigned/pending tasks

2. **Find the Safety Task:**
   - Filter by category: SAFETY
   - Or search by title

3. **Assign Task:**
   - Click **Assign** button on task card
   - Select assignee from dropdown:
     ```
     ops.staff@kmrl.gov.in (Operations Staff)
     ```
   - Add comment: "Please review this safety incident urgently"
   - Set due date: Tomorrow
   - Click **Assign Task**

4. **Verify Assignment:**
   - Task status changes: `todo` → `assigned`
   - Assignee: `ops.staff@kmrl.gov.in`
   - Due date: Displayed
   - Timeline updated with assignment event

---

### Step 4: Work on Task as Staff

**User:** `ops.staff@kmrl.gov.in` | Password: `Demo@123`

1. **Logout and Login as Staff:**
   ```
   Email: ops.staff@kmrl.gov.in
   Password: Demo@123
   ```

2. **View My Tasks:**
   ```
   URL: http://localhost:3000/staff/inbox
   ```
   - Shows only tasks assigned to you
   - Filter by status: `assigned`

3. **Open Task:**
   - Click on the safety task
   - Review document details
   - Read extracted content

4. **Start Working:**
   - Click **Start Work** button
   - Status changes: `assigned` → `in_progress`
   - Add comment: "Started reviewing the incident report"

5. **Submit Task:**
   - Click **Submit for Review**
   - Add completion comment:
     ```
     Reviewed incident report. Immediate actions taken:
     - Notified station manager
     - Initiated safety protocol review
     - Documented all findings
     ```
   - Status changes: `in_progress` → `submitted`

---

### Step 5: Approve Task as Officer/Manager

**User:** `safety@kmrl.gov.in` (Safety Officer) or `md@kmrl.gov.in` (Manager)

1. **Login as Safety Officer:**
   ```
   Email: safety@kmrl.gov.in
   Password: Demo@123
   ```

2. **View Review Queue:**
   ```
   URL: http://localhost:3000/head/inbox
   ```
   - Shows all submitted tasks pending approval
   - Filter by: `submitted` status

3. **Review Task:**
   - Click on the submitted safety task
   - Read staff's comments
   - Review document and findings

4. **Approve Task:**
   - Click **Approve** button
   - Add approval comment:
     ```
     Approved. All actions taken are appropriate.
     Follow-up meeting scheduled for next week.
     ```
   - Status changes: `submitted` → `approved`

5. **View Complete Timeline:**
   - Go to **Workflow** tab in document details
   - Should see complete event history:
     ```
     ✅ Task created by admin@kmrl.gov.in
     ✅ Assigned to ops.staff@kmrl.gov.in by md@kmrl.gov.in
     ✅ Status changed to in_progress by ops.staff@kmrl.gov.in
     ✅ Status changed to submitted by ops.staff@kmrl.gov.in
     ✅ Approved by safety@kmrl.gov.in
     ```

---

## 🧪 Additional Test Scenarios

### Scenario A: Finance Document with Amount Extraction

**User:** `admin@kmrl.gov.in`

1. **Create test file:** `budget_approval.txt`
   ```
   Budget Approval Request
   Department: Engineering
   Amount: Rs. 50,00,000 (Fifty Lakhs)
   Purpose: Track maintenance at Palarivattom Junction
   Approval Required: Finance Manager
   ```

2. **Upload to system**
3. **Verify entities extracted:**
   - Amount: ₹50,00,000
   - Location: Palarivattom Junction
   - Department: Engineering

4. **Assign to:** `finance.manager@kmrl.gov.in`

---

### Scenario B: Engineering Maintenance Document

**User:** `engg.manager@kmrl.gov.in`

1. **Create test file:** `maintenance_schedule.txt`
   ```
   Track Maintenance Schedule - December 2025
   Location: Aluva to Palarivattom Junction
   Scheduled Date: 15-Dec-2025
   Duration: 4 hours
   Team Lead: John Mathew
   Contact: +91-484-2206123
   ```

2. **Upload with category:** ENGINEERING
3. **Assign to:** `maint.staff@kmrl.gov.in`
4. **Track completion**

---

### Scenario C: Multi-Language Document

**User:** `admin@kmrl.gov.in`

1. **Create Malayalam document**
2. **Upload and verify:**
   - Language detection: Malayalam
   - Translation to English
   - Entity extraction from both languages

---

## 📊 Verification Checklist

After each test, verify:

- [ ] **Upload:** Document status = `COMPLETED`
- [ ] **Search:** Document appears in search results
- [ ] **Task:** Auto-created with correct metadata
- [ ] **Assignment:** Status = `assigned`, assignee set
- [ ] **Progress:** Status = `in_progress`
- [ ] **Submission:** Status = `submitted`
- [ ] **Approval:** Status = `approved`
- [ ] **Timeline:** All events logged with timestamps
- [ ] **Notifications:** Email/SSE notifications sent (if configured)
- [ ] **Permissions:** Users can only see their own tasks/documents

---

## 🐛 Common Issues & Solutions

### Issue: "Failed to fetch documents"

**Causes:**
1. Backend not running
2. Wrong API URL in frontend
3. Authentication token expired
4. CORS issues

**Solution:**
```powershell
# Check backend is running
Get-Process | Where-Object {$_.Name -like "*python*"}

# Test API directly
Invoke-WebRequest -Uri "http://localhost:8001/health"

# Check frontend env variables
cat frontend/.env.local
```

---

### Issue: "Unauthorized" or "403 Forbidden"

**Cause:** Invalid or expired token

**Solution:**
1. Logout and login again
2. Clear browser cache
3. Check token in DevTools → Application → Local Storage
4. Verify user exists in database

---

### Issue: Documents upload but don't process

**Causes:**
1. S3 configuration issue
2. OCR service not available
3. Processing pipeline error

**Solution:**
```powershell
# Check backend logs
Get-Content backend/logs/app.log -Tail 50

# Check S3 connectivity
# AWS CLI test
aws s3 ls s3://your-bucket-name --profile your-profile

# Check document status in database
# Run SQL query to check status field
```

---

### Issue: Tasks not appearing in inbox

**Causes:**
1. Task not assigned to user
2. User role doesn't have permission
3. Frontend filtering issue

**Solution:**
```sql
-- Check tasks in database
SELECT id, title, assignee_email, status, created_at
FROM public.tasks
WHERE assignee_email = 'ops.staff@kmrl.gov.in'
ORDER BY created_at DESC;

-- Check task permissions
SELECT * FROM public.task_events
WHERE task_id = 'YOUR_TASK_ID'
ORDER BY created_at DESC;
```

---

## 🔧 Useful API Endpoints for Testing

Access Swagger UI: `http://localhost:8001/docs`

### Document Endpoints
```bash
# List documents
GET http://localhost:8001/api/documents?page=1&page_size=20

# Get specific document
GET http://localhost:8001/api/documents/{document_id}

# Upload document
POST http://localhost:8001/api/documents/upload
```

### Task Endpoints
```bash
# List tasks
GET http://localhost:8001/api/tasks?status=assigned

# Get specific task
GET http://localhost:8001/api/tasks/{task_id}

# Assign task
POST http://localhost:8001/api/tasks/{task_id}/assign

# Change task status
POST http://localhost:8001/api/tasks/{task_id}/status

# Get task timeline
GET http://localhost:8001/api/tasks/{task_id}/timeline
```

---

## 📝 Quick Test Script

Run this in browser console (F12) to test API:

```javascript
// Test document listing
const testDocuments = async () => {
  const token = localStorage.getItem('auth_token');
  const response = await fetch('http://localhost:8001/api/documents?page=1&page_size=20', {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });
  const data = await response.json();
  console.log('Documents:', data);
  return data;
};

testDocuments();
```

---

## ✅ Success Criteria

Your system is working correctly if:

1. ✅ Documents upload successfully (status: `COMPLETED`)
2. ✅ Documents appear in search within 5 seconds
3. ✅ Tasks auto-create with correct metadata
4. ✅ Users can assign/reassign tasks
5. ✅ Status transitions work correctly
6. ✅ Timeline shows all events with timestamps
7. ✅ Role-based access works (staff can't see others' tasks)
8. ✅ Real-time updates work (SSE notifications)
9. ✅ OCR extracts text accurately (>80% confidence)
10. ✅ Entity extraction works (names, amounts, dates, locations)

---

## 🚀 Next Steps

1. **Test all user roles** with different document types
2. **Verify email notifications** (if configured)
3. **Test concurrent uploads** (multiple files at once)
4. **Test error scenarios** (network failures, large files)
5. **Performance testing** (100+ documents)
6. **Mobile responsiveness** testing

---

## 📞 Support

If you encounter issues:
1. Check backend logs: `backend/logs/app.log`
2. Check browser console (F12)
3. Check network tab for failed API calls
4. Verify database state with SQL queries
5. Review this guide's troubleshooting section

Good luck with your testing! 🎉
