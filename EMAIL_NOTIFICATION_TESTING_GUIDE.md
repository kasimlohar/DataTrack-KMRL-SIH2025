# 📧 Email Notification Testing Guide

## ✅ Pre-Test Checklist

### 1. Configuration Verification
All required configurations are in place:
- ✅ **RESEND_API_KEY**: `re_78u7mosW_HQfsHVJ8bq6GxdmUJVDpYuSE` (Configured)
- ✅ **FROM_EMAIL**: `noreply@datatrack.onrender.com`
- ✅ **ADMIN_EMAIL**: `kasimlohar1@gmail.com`
- ✅ **Files**: No syntax errors found

### 2. Email Service Status
- **Provider**: Resend API (https://resend.com)
- **Status**: Active and configured
- **Rate Limit**: 1.5 seconds between emails (EMAIL_BATCH_DELAY)

### 3. Available Endpoints
- **Production**: `POST /api/notifications/send` - Send notification for processed document
- **Testing**: `POST /api/notifications/internal/test` - Development testing only
- **Automatic**: Email notifications are automatically sent when documents are uploaded

---

## 🧪 Testing Methods

### Method 1: Automatic (via Document Upload) - **RECOMMENDED**

This is the **real production flow** where email notifications are sent automatically after document processing.

#### Step 1: Start Both Backend and Frontend
```powershell
# Terminal 1 - Backend
cd "D:\SIH 2025\KMRL Project\DataTrack-KMRL-SIH2025\backend"
python -m uvicorn src.main:app --host 0.0.0.0 --port 8001

# Terminal 2 - Frontend
cd "D:\SIH 2025\KMRL Project\DataTrack-KMRL-SIH2025\frontend"
npm run dev
```

#### Step 2: Upload a Document
1. Open browser: `http://localhost:3000`
2. Navigate to **Documents** → **Upload Document**
3. Fill in the form:
   - **File**: Choose any PDF/image
   - **Category**: Select "SAFETY" (triggers critical notifications)
   - **Priority**: Will be auto-calculated (or set manually if available)

4. Click **Upload**

#### Step 3: Check Notifications
After processing completes (usually 10-30 seconds):
- ✅ **Email sent automatically** to configured recipients based on:
  - Document category (SAFETY, ENGINEERING, etc.)
  - Priority level (Critical ≥8, High 6-7, Normal <6)
  - Department routing rules
- ✅ Check `kasimlohar1@gmail.com` (admin) inbox
- ✅ Check inbox + spam folder

---

### Method 2: Manual Notification Send (Production Endpoint)

Send notification for an already-processed document:

#### Step 1: Start the Backend Server
```powershell
# Navigate to backend directory
cd "D:\SIH 2025\KMRL Project\DataTrack-KMRL-SIH2025\backend"

# Start the server
python -m uvicorn src.main:app --host 0.0.0.0 --port 8001
```

Wait for the message: `Application startup complete.`

#### Step 2: Send Test Email (New Terminal)
Open a **new PowerShell terminal** and run:

```powershell
# Test 1: Simple Email Test
$body = @{
    test_type = "email"
    recipient_email = "kasimlohar2@gmail.com"
    priority = 8
    category = "SAFETY"
} | ConvertTo-Json

Invoke-RestMethod -Method POST `
    -Uri "http://localhost:8001/api/notifications/internal/test" `
    -Headers @{"Content-Type"="application/json"} `
    -Body $body
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Email test simulated to kasimlohar2@gmail.com"
}
```

#### Step 3: Check Email Delivery
1. Wait 10-30 seconds
2. Check inbox at **kasimlohar2@gmail.com**
3. Check **Spam/Junk folder** if not in inbox
4. Look for email from: `DataTrack Notifications <noreply@datatrack.onrender.com>`

---

### Method 2: Manual Notification Send (Production Endpoint)

Send notification for an already-processed document:

```powershell
# Get auth token first (if authentication is enabled)
# Then send notification for a document

$body = @{
    document_id = "your-document-id-here"
    recipient_email = "kasimlohar1@gmail.com"  # Optional override
} | ConvertTo-Json

Invoke-RestMethod -Method POST `
    -Uri "http://localhost:8001/api/notifications/send" `
    -Headers @{"Content-Type"="application/json"} `
    -Body $body
```

---

### Method 3: Development Testing (Test Endpoint Only)

**⚠️ For Development/Testing Only - Not Production**

#### Step 1: Upload a Document via Frontend
1. Start both backend and frontend:
   ```powershell
   # Terminal 1 - Backend
   cd "D:\SIH 2025\KMRL Project\DataTrack-KMRL-SIH2025\backend"
   python -m uvicorn src.main:app --host 0.0.0.0 --port 8001

   # Terminal 2 - Frontend
   cd "D:\SIH 2025\KMRL Project\DataTrack-KMRL-SIH2025\frontend"
   npm run dev
   ```

2. Open browser: `http://localhost:3000`
3. Navigate to **Documents** page
4. Click **Upload Document**
5. Fill in the form:
   - **File**: Choose any PDF/image file
   - **Category**: Select "SAFETY" (for high priority notifications)
   - **Priority**: Set to 8 or higher for critical emails
   - **Recipient Email**: `kasimlohar2@gmail.com`

6. Click **Upload**
7. Wait for processing to complete

#### Step 2: Verify Notifications
- **In-App**: You should see a notification badge/popup
- **Email**: Check `kasimlohar2@gmail.com` inbox within 1-2 minutes

---

## 🔍 Testing Different Priority Levels

### Test Critical Priority (≥8)
```powershell
$body = @{
    test_type = "critical"
    recipient_email = "kasimlohar2@gmail.com"
} | ConvertTo-Json

Invoke-RestMethod -Method POST `
    -Uri "http://localhost:8001/api/notifications/internal/test" `
    -Headers @{"Content-Type"="application/json"} `
    -Body $body
```

**Expected Email Features:**
- 🔴 **Red "CRITICAL" badge** in subject and body
- ⚡ **Urgent** tone in content
- 📌 **High priority flag** in email headers

### Test High Priority (6-7)
```powershell
$body = @{
    test_type = "email"
    recipient_email = "kasimlohar2@gmail.com"
    priority = 7
    category = "ENGINEERING"
} | ConvertTo-Json

Invoke-RestMethod -Method POST `
    -Uri "http://localhost:8001/api/notifications/internal/test" `
    -Headers @{"Content-Type"="application/json"} `
    -Body $body
```

**Expected Email Features:**
- 🟠 **Orange "HIGH PRIORITY" badge**
- ⚠️ **Important** tone in content

### Test Normal Priority (<6)
```powershell
$body = @{
    test_type = "routine"
    recipient_email = "kasimlohar2@gmail.com"
} | ConvertTo-Json

Invoke-RestMethod -Method POST `
    -Uri "http://localhost:8001/api/notifications/internal/test" `
    -Headers @{"Content-Type"="application/json"} `
    -Body $body
```

**Expected Email Features:**
- 🟡 **Amber "MEDIUM PRIORITY" or "NORMAL" badge**
- 📄 **Standard** tone in content

---

## 📊 Test Results Checklist

After sending test emails, verify the following:

### Email Delivery ✅
- [ ] Email received in inbox (or spam folder)
- [ ] Sender shows: `DataTrack Notifications <noreply@datatrack.onrender.com>`
- [ ] Subject line includes priority level: `[KMRL DataTrack] CRITICAL Document: ...`

### Email Content ✅
- [ ] Priority badge displays with correct color (Red/Orange/Amber)
- [ ] Document title is visible
- [ ] Category is shown
- [ ] AI Summary section appears
- [ ] Priority score and confidence are displayed
- [ ] "View Document" button is present (may not work in test mode)

### Email Formatting ✅
- [ ] HTML version renders correctly (styled, colorful)
- [ ] Text-only version is readable (fallback for plain email clients)
- [ ] Mobile responsive (check on phone if possible)
- [ ] KMRL branding/footer appears

### Backend Logs ✅
Check the terminal running `uvicorn` for these log messages:

```
2025-12-09 XX:XX:XX - INFO - 📧 Sending test email to kasimlohar2@gmail.com
2025-12-09 XX:XX:XX - INFO - ✅ Email sent to kasimlohar2@gmail.com
```

**If you see errors instead:**
```
❌ Failed to send test email: [error details]
⚠️ Domain not verified for [email] - email skipped
⚠️ Rate limit exceeded - will retry later
```

---

## 🐛 Troubleshooting

### Problem: Email Not Received

#### Solution 1: Check Spam Folder
- Resend emails often go to spam initially
- Mark as "Not Spam" to train the filter

#### Solution 2: Verify Resend API Status
```powershell
# Check if Resend API is working
curl -X POST https://api.resend.com/emails `
  -H "Authorization: Bearer re_78u7mosW_HQfsHVJ8bq6GxdmUJVDpYuSE" `
  -H "Content-Type: application/json" `
  -d '{
    "from": "onboarding@resend.dev",
    "to": "kasimlohar2@gmail.com",
    "subject": "Test Email",
    "html": "<p>This is a test</p>"
  }'
```

#### Solution 3: Check Domain Verification
- Resend requires domain verification for production use
- `datatrack.onrender.com` may not be verified
- **Temporary Fix**: Use Resend's test email: `delivered@resend.dev`

```powershell
# Test with verified Resend address
$body = @{
    test_type = "email"
    recipient_email = "delivered@resend.dev"  # Resend's test inbox
    priority = 8
} | ConvertTo-Json

Invoke-RestMethod -Method POST `
    -Uri "http://localhost:8001/api/notifications/internal/test" `
    -Headers @{"Content-Type"="application/json"} `
    -Body $body
```

### Problem: Backend Server Crashes

#### Solution: Restart without SSE interference
```powershell
# Kill any existing processes on port 8001
$process = Get-NetTCPConnection -LocalPort 8001 -ErrorAction SilentlyContinue |
           Select-Object -ExpandProperty OwningProcess -First 1
if ($process) { Stop-Process -Id $process -Force }

# Start fresh
cd "D:\SIH 2025\KMRL Project\DataTrack-KMRL-SIH2025\backend"
python -m uvicorn src.main:app --host 0.0.0.0 --port 8001
```

### Problem: 401 Authentication Error

#### Solution: Auth is relaxed for testing
The test endpoint currently allows anonymous access in development mode. If you get a 401 error:

1. Check if you're using the correct endpoint: `/api/notifications/internal/test`
2. Ensure the backend is running on port 8001
3. Try adding a basic auth header (though it shouldn't be needed)

---

## 📝 Quick Test Script

Save this as `quick_email_test.ps1`:

```powershell
# Quick Email Notification Test Script

Write-Host "`n=== DataTrack Email Notification Test ===" -ForegroundColor Cyan
Write-Host "Testing email delivery to kasimlohar2@gmail.com`n" -ForegroundColor Yellow

# Test 1: Critical Safety Document
Write-Host "[1/3] Testing CRITICAL SAFETY notification..." -ForegroundColor Magenta
$body1 = @{
    test_type = "email"
    recipient_email = "kasimlohar2@gmail.com"
    priority = 9
    category = "SAFETY"
} | ConvertTo-Json

try {
    $response1 = Invoke-RestMethod -Method POST `
        -Uri "http://localhost:8001/api/notifications/internal/test" `
        -Headers @{"Content-Type"="application/json"} `
        -Body $body1
    Write-Host "✅ $($response1.message)" -ForegroundColor Green
} catch {
    Write-Host "❌ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

Start-Sleep -Seconds 2

# Test 2: High Priority Engineering Document
Write-Host "`n[2/3] Testing HIGH PRIORITY ENGINEERING notification..." -ForegroundColor Magenta
$body2 = @{
    test_type = "email"
    recipient_email = "kasimlohar2@gmail.com"
    priority = 7
    category = "ENGINEERING"
} | ConvertTo-Json

try {
    $response2 = Invoke-RestMethod -Method POST `
        -Uri "http://localhost:8001/api/notifications/internal/test" `
        -Headers @{"Content-Type"="application/json"} `
        -Body $body2
    Write-Host "✅ $($response2.message)" -ForegroundColor Green
} catch {
    Write-Host "❌ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

Start-Sleep -Seconds 2

# Test 3: Normal Priority Document
Write-Host "`n[3/3] Testing NORMAL PRIORITY notification..." -ForegroundColor Magenta
$body3 = @{
    test_type = "routine"
    recipient_email = "kasimlohar2@gmail.com"
} | ConvertTo-Json

try {
    $response3 = Invoke-RestMethod -Method POST `
        -Uri "http://localhost:8001/api/notifications/internal/test" `
        -Headers @{"Content-Type"="application/json"} `
        -Body $body3
    Write-Host "✅ $($response3.message)" -ForegroundColor Green
} catch {
    Write-Host "❌ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host "`n=== Test Complete ===" -ForegroundColor Cyan
Write-Host "Check kasimlohar2@gmail.com inbox (and spam folder) for 3 emails" -ForegroundColor Yellow
Write-Host "Expected emails:" -ForegroundColor White
Write-Host "  1. CRITICAL SAFETY document (Red badge)" -ForegroundColor Red
Write-Host "  2. HIGH PRIORITY ENGINEERING document (Orange badge)" -ForegroundColor DarkYellow
Write-Host "  3. NORMAL/ROUTINE document (Amber badge)" -ForegroundColor Yellow
```

**Run it:**
```powershell
.\quick_email_test.ps1
```

---

## 🎯 Success Criteria

Your email notification system is working correctly if:

1. ✅ **Backend starts without errors**
2. ✅ **Test API calls return success: true**
3. ✅ **Backend logs show**: `✅ Email sent to kasimlohar2@gmail.com`
4. ✅ **Emails arrive within 30-60 seconds**
5. ✅ **Email formatting is correct** (badges, colors, content)
6. ✅ **Different priorities show different badge colors**
7. ✅ **Plain text fallback exists** (check email source)

---

## 📞 Support

If you encounter issues:
1. Check backend terminal logs for error messages
2. Verify `.env` file has `RESEND_API_KEY` set
3. Ensure port 8001 is not blocked by firewall
4. Check Resend dashboard: https://resend.com/emails (if you have access)
5. Try the Resend test email: `delivered@resend.dev`

---

## 🔄 Next Steps After Testing

Once email notifications are confirmed working:

1. **Domain Verification**: Verify `datatrack.onrender.com` in Resend dashboard
2. **Production Config**: Re-enable admin auth in `notifications.py`
3. **Recipient Setup**: Configure actual KMRL department emails
4. **Rate Limiting**: Review and adjust `EMAIL_BATCH_DELAY` if needed
5. **Monitoring**: Set up email delivery tracking and analytics

---

**Created**: December 9, 2025
**Version**: 1.0
**Email Provider**: Resend API
**Test Environment**: Development (localhost:8001)
