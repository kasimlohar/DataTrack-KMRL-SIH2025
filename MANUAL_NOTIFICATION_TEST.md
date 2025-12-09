# 📱 Frontend Manual Testing Guide - Email Notification Broadcast

## 🎯 Goal
Test department-based email broadcasting by uploading documents through the frontend interface.

---

## ✅ Prerequisites
- ✅ Backend running on `http://localhost:8001`
- ✅ Frontend running on `http://localhost:3000` (or 8080)
- ✅ Email mapping configured in `.env`
- ✅ Database has users with departments

---

## 🚀 Quick Start

### Step 1: Start Backend
```powershell
cd "D:\SIH 2025\KMRL Project\DataTrack-KMRL-SIH2025\backend"
python -m uvicorn src.main:app --host 0.0.0.0 --port 8001
```

### Step 2: Start Frontend (New Terminal)
```powershell
cd "D:\SIH 2025\KMRL Project\DataTrack-KMRL-SIH2025\frontend"
npm run dev
```

### Step 3: Open Browser
Navigate to: **http://localhost:3000**

---

## 🧪 Test Scenarios

### Test 1: SAFETY Document → Multiple Recipients

**Expected Email Broadcast:**
- ✅ **kasimlohar2@gmail.com** (Safety Officer)
- ✅ **lohokanehimanshu@gmail.com** (Operations Staff)
- ✅ **kasimlohar1@gmail.com** (Admin - high priority)

**Steps:**

1. **Login** (if required)
   - Email: `admin@kmrl.gov.in` or use guest access
   - Password: `Demo@123`

2. **Navigate to Upload**
   - Click "Documents" → "Upload Document"

3. **Fill Form:**
   - **File**: Choose `urgent_safety_report.txt` (create it first - see sample below)
   - **Category**: Select **"SAFETY"**
   - **Title**: "Safety Incident Report - Dec 2025"

4. **Upload & Wait** (10-30 seconds for processing)

5. **Check Email Inboxes:**
   - kasimlohar2@gmail.com
   - lohokanehimanshu@gmail.com
   - kasimlohar1@gmail.com
   - **Check SPAM folders!**

---

### Sample Test File

**Create: `urgent_safety_report.txt`**
```
URGENT SAFETY INSPECTION REPORT

Date: 2025-12-09
Department: Safety & Quality Assurance
Priority: CRITICAL

EMERGENCY BRAKE SYSTEM FAILURE DETECTED
- Location: Metro Line 1, Station 5
- Risk Level: HIGH
- Immediate Action Required
- Deadline: Within 24 hours

Contact: safety@kmrl.gov.in
```

---

### Test 2: ENGINEERING Document → Single Recipient

**Expected Email:**
- ✅ **kasimlohar1@gmail.com** (Engineering Manager)

**Test File: `engineering_maintenance.txt`**
```
ENGINEERING MAINTENANCE SCHEDULE

Equipment: Train Control System
Model: TCS-2024
Scheduled Date: December 15, 2025

Routine maintenance checks required for signal systems.
No urgent action needed.

Contact: engg.manager@kmrl.gov.in
```

**Steps:**
1. Upload this file through frontend
2. **Category**: Select **"ENGINEERING"**
3. Wait for processing
4. Check **kasimlohar1@gmail.com** inbox

---

### Test 3: FINANCIAL Document → Multiple Recipients

**Expected Emails:**
- ✅ **mankepriyanshu19@gmail.com** (Finance Manager)
- ✅ **kasimlohar1@gmail.com** (Admin - high priority)

**Test File: `budget_approval.txt`**
```
FINANCIAL APPROVAL REQUEST

Budget Code: FY2025-Q4-INFRA
Amount: ₹25,00,000
Department: Infrastructure Development
Priority: HIGH

Approval required for platform renovation project.

Contact: finance.manager@kmrl.gov.in
```

**Steps:**
1. Upload this file
2. **Category**: Select **"FINANCIAL"**
3. Wait for processing
4. Check both email inboxes

---

### Test 4: Critical Priority → MD Escalation

**Expected Emails:**
- ✅ All relevant department users
- ✅ **kasimlohar1@gmail.com** (MD escalation - critical priority ≥9)

**Test File: `critical_incident.txt`**
```
**CRITICAL SAFETY INCIDENT REPORT**

SEVERITY: CRITICAL
PRIORITY: 10/10

EMERGENCY SIGNAL FAILURE - IMMEDIATE ACTION REQUIRED

Multiple signal systems offline at Junction 3.
All train operations suspended.
Emergency protocols activated.

This requires IMMEDIATE Managing Director attention.

Contact: md@kmrl.gov.in
```

**Steps:**
1. Upload this file
2. **Category**: Select **"SAFETY"**
3. Wait for processing
4. Check ALL email inboxes (should hit MD escalation)

---

## 📋 Backend Logs Monitoring

**Watch for these log entries in backend terminal:**

✅ **Email Mapping Logs:**
```
📧 Email mapping: safety@kmrl.gov.in → kasimlohar2@gmail.com
📧 Email mapping: ops.staff@kmrl.gov.in → lohokanehimanshu@gmail.com
📧 Email mapping: admin@kmrl.gov.in → kasimlohar1@gmail.com
```

✅ **Department Query Logs:**
```
📧 Found 3 recipients for document category SAFETY
📧 Recipients: ['safety@kmrl.gov.in', 'ops.staff@kmrl.gov.in', 'admin@kmrl.gov.in']
```

✅ **Email Sending Logs:**
```
📧 Successfully sent email to kasimlohar2@gmail.com
📧 Email sent with subject: 🔔 New Document: Safety Incident Report
```

---

## ✅ Success Checklist

### Frontend Verification
- [ ] Document uploads successfully
- [ ] Processing status shows "Processing..." → "Completed"
- [ ] Document appears in documents list
- [ ] Category correctly classified
- [ ] Priority score displayed

### Frontend Verification
- [ ] Document uploads successfully
- [ ] Processing status shows "Processing..." → "Completed"
- [ ] Document appears in documents list
- [ ] Category correctly classified
- [ ] Priority score displayed

### Email Verification
- [ ] Emails received in all expected Gmail inboxes
- [ ] Subject line correct: "🔔 New Document: [Title]"
- [ ] Priority badge shows (🔴 CRITICAL, 🟡 HIGH, 🔵 NORMAL)
- [ ] Document summary included in email body
- [ ] No duplicate emails sent

### Backend Logs Verification
- [ ] Email mapping logs appear
- [ ] All recipients listed correctly
- [ ] Resend API calls successful (200 OK)
- [ ] No errors in email sending
- [ ] Rate limiting working (1.5s delays between emails)

---

## 🐛 Troubleshooting

### No Emails Received?

1. **Check Backend Logs:**
   - Look for errors like `ResendError` or `HTTP 400/401`
   - Verify API key valid

2. **Check Email Mapping:**
   ```powershell
   cd backend
   python -c "from src.config.settings import get_settings; print(get_settings().EMAIL_TEST_MAPPING)"
   ```
   Should show: `safety@kmrl.gov.in:kasimlohar2@gmail.com,...`

3. **Check SPAM Folders:**
   - Emails from `noreply@datatrack.onrender.com` might go to spam

4. **Verify Database Users:**
   - Check that users exist in the database with correct departments

### Emails Go to Wrong Recipients?

1. **Check Category Classification:**
   - Backend logs should show: `Category: SAFETY` (or relevant category)
   - If wrong, classification might be incorrect

2. **Check Department Mapping:**
   - SAFETY → SAFETY + OPERATIONS departments
   - ENGINEERING → ENGINEERING department
   - FINANCIAL → FINANCE department

### Duplicate Emails?

- Check deduplication logic in `_get_recipients_for_document()`
- User IDs should be unique in recipients list

---

## 📊 Testing Matrix

| Test File | Category | Priority | Expected Recipients | Count |
|-----------|----------|----------|---------------------|-------|
| `urgent_safety_report.txt` | SAFETY | High (7-8) | kasimlohar2, lohokanehimanshu, kasimlohar1 | 3 |
| `engineering_maintenance.txt` | ENGINEERING | Normal (3-5) | kasimlohar1 | 1 |
| `budget_approval.txt` | FINANCIAL | High (6-7) | mankepriyanshu19, kasimlohar1 | 2 |
| `critical_incident.txt` | SAFETY | Critical (9-10) | kasimlohar2, lohokanehimanshu, kasimlohar1 (MD) | 3+ |

---

## 🔗 Email Mapping Reference

| Mock Email (Database) | Real Email (Delivery) |
|----------------------|----------------------|
| safety@kmrl.gov.in | kasimlohar2@gmail.com |
| engg.manager@kmrl.gov.in | kasimlohar1@gmail.com |
| finance.manager@kmrl.gov.in | mankepriyanshu19@gmail.com |
| ops.staff@kmrl.gov.in | lohokanehimanshu@gmail.com |
| admin@kmrl.gov.in | kasimlohar1@gmail.com |
| md@kmrl.gov.in | kasimlohar1@gmail.com |

---

## 🎉 Ready to Test!

1. Start backend and frontend servers
2. Create test files (copy the sample content above)
3. Upload through frontend UI
4. Monitor backend logs
5. Check Gmail inboxes (including spam)
6. Verify all recipients receive emails

**Good luck! 🚀**

---

## 📝 Additional Notes

### SSE (Real-Time) Notifications

- Click the bell to view notification details

**Expected Notification Content:**
- Title: "New High-Priority Document"
- Category: SAFETY
- Priority: 8-10
- Action button: "View Document"

### 6. Check Email (for Critical Priority)
If the document is scored as CRITICAL (priority ≥ 8):
- Check the email address configured in backend `.env`
- Look for email from `noreply@datatrack.onrender.com`
- Subject: "CRITICAL: New Safety Document Requires Attention"

### 7. Verify Backend Logs
Check the backend terminal for processing logs:
```
✅ Document uploaded successfully
🔔 Processing notifications for document <id>, priority: 9
📧 Sending email notification to...
✅ Notifications sent for document <id>
```

### 8. Verify Frontend Console
Open Browser Console (F12) → Console Tab
- Should see: "✅ Logged in successfully as..."
- Should NOT see excessive verbose logs
- Should see SSE connection established
- Should see notification received log (minimal)

## Expected Results

| Test | Expected Result | Status |
|------|----------------|--------|
| Login | ✅ Successful with valid credentials | |
| SSE Connection | ✅ Connected and stays open | |
| Document Upload | ✅ Upload successful, status: PROCESSING | |
| AI Processing | ✅ Status changes to COMPLETED within 30s | |
| Notification Appears | ✅ Bell icon shows new notification | |
| Notification Content | ✅ Contains document details and priority | |
| Email (if critical) | ✅ Email sent to relevant recipients | |

## Troubleshooting

### No Notification Appears
1. Check SSE connection is active in Network tab
2. Verify user is logged in (check auth context)
3. Check backend logs for notification service errors
4. Verify notification-provider.tsx is mounted (check React DevTools)

### Email Not Received
1. Check `RESEND_API_KEY` is set in backend `.env`
2. Check `ENABLE_EMAIL_NOTIFICATIONS=true`
3. Verify document priority ≥ 8 (critical threshold)
4. Check Resend dashboard for delivery status

### Document Processing Fails
1. Check `GEMINI_API_KEY` is valid
2. Verify Google service account credentials
3. Check backend logs for AI service errors

### SSE Connection Drops
1. Check firewall/proxy settings
2. Verify backend `/api/realtime/updates` endpoint is accessible
3. Check for CORS errors in browser console

## Next Steps After Successful Test

1. **Test with Different Document Types:**
   - FINANCIAL documents → should route to finance officer
   - ENGINEERING → should route to engineering manager
   - MAINTENANCE → should route to maintenance staff

2. **Test Different Priority Levels:**
   - Low priority (< 5) → in-app notification only
   - Medium (5-7) → in-app + optional email
   - High (7-8) → in-app + email
   - Critical (≥ 8) → in-app + email + highlighted

3. **Test Multi-User Scenarios:**
   - Login as different users
   - Upload documents in different categories
   - Verify correct role-based routing

4. **Load Testing:**
   - Upload multiple documents simultaneously
   - Verify all notifications are delivered
   - Check for memory leaks or connection issues

## Technical Implementation Details

### Notification Flow
```
Document Upload
   ↓
AI Processing (classification, priority scoring)
   ↓
Notification Service
   ↓
   ├── SSE Event (real-time to connected clients)
   └── Email (if priority ≥ threshold)
```

### Key Components
- **Backend**: `notification_service.py`, `sse_service.py`
- **Frontend**: `notification-provider.tsx`, `notification-store.ts`
- **Database**: `notifications` table (when migration 005 is applied)
- **Email**: Resend API integration

### Debug Endpoints
- `GET /api/notifications/config` - View notification configuration
- `GET /api/notifications/?user_id=<uuid>` - Fetch user notifications
- `GET /health` - Backend health check
- `GET /auth/me` - Current user info
