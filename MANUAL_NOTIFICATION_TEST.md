# Manual Notification Testing Guide

## Prerequisites
✅ Backend running on `http://localhost:8001`
✅ Frontend running on `http://localhost:8080`
✅ Database migration 006 executed (RLS fix)

## Step-by-Step Testing

### 1. Open Frontend
Navigate to: `http://localhost:8080`

### 2. Login
- Email: `admin@kmrl.gov.in`
- Password: `Demo@123`

### 3. Verify SSE Connection
Open Browser DevTools → Network Tab → Filter by "EventStream" or "updates"
- You should see a connection to `/api/realtime/updates?client_id=<your-user-id>`
- Status should be "pending" (SSE connection stays open)

### 4. Upload a High-Priority Document
Create a test file with SAFETY-related content:

**File: `urgent_safety_report.txt`**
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

#### Upload Steps:
1. Go to "Documents" or "Upload" page
2. Click "Upload Document" button
3. Select the `urgent_safety_report.txt` file
4. Submit

### 5. Watch for Notification
**Real-time Notification (SSE):**
- Within 5-15 seconds, you should see a notification appear in the bell icon (top right)
- The notification count badge should increment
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
