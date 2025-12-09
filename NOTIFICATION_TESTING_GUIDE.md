# Notification System Testing Guide

## ✅ Updates Applied

The notification system now uses **actual user IDs** from the database instead of hardcoded values.

### What Changed:
- ✅ `notification-provider.tsx` now pulls user ID from auth context: `user?.id`
- ✅ Notifications are fetched for the logged-in user
- ✅ SSE connections use the authenticated user's ID
- ✅ Backend has GET `/api/notifications` endpoint

---

## 🎯 Test Users (from database migration)

All users have password: **`Demo@123`**

| Email | Name | Role | Department | Use Case |
|-------|------|------|------------|----------|
| admin@kmrl.gov.in | System Admin | admin | IT | Full access, receives all high-priority notifications |
| md@kmrl.gov.in | Dr. Rajesh Kumar | manager | ADMINISTRATION | Receives CRITICAL priority escalations |
| safety@kmrl.gov.in | Priya Nair | officer | SAFETY | Receives all SAFETY category notifications |
| engg.manager@kmrl.gov.in | Arun Menon | manager | ENGINEERING | Receives ENGINEERING category notifications |
| finance.manager@kmrl.gov.in | Deepika Sharma | manager | FINANCE | Receives FINANCIAL category notifications |
| ops.staff@kmrl.gov.in | Vikram Singh | staff | OPERATIONS | Receives OPERATIONAL category notifications |
| maint.staff@kmrl.gov.in | Suresh Kumar | staff | MAINTENANCE | Receives MAINTENANCE category notifications |

---

## 🧪 Testing Steps

### Step 1: Start Backend
```bash
cd backend
python -m uvicorn src.main:app --reload --host 0.0.0.0 --port 8001
```

**Verify:**
```bash
curl http://localhost:8001/health
# Expected: {"status": "healthy", ...}
```

### Step 2: Start Frontend
```bash
cd frontend
npm run dev
```

**Verify:** Frontend accessible at http://localhost:8080

---

### Step 3: Test Notification Flow

#### Test 1: Admin User (Receives All Notifications)

1. **Login:**
   - Email: `admin@kmrl.gov.in`
   - Password: `Demo@123`

2. **Open Browser DevTools:**
   - Press `F12`
   - Go to **Console** tab

3. **Expected on Login:**
   ```
   🔐 Auth loaded: { email: "admin@kmrl.gov.in", role: "admin" }
   Fetching notifications for user_id=<UUID>
   ```

4. **Upload a Document:**
   - Go to Dashboard → Upload
   - Choose any PDF/image file
   - Click Upload

5. **Watch For:**
   - Console logs showing SSE connection
   - Processing progress updates
   - **Notification appears** in bell icon (top right)
   - If priority ≥ 7: **Toast notification** appears

6. **Check Notification Center:**
   - Click bell icon 🔔
   - Should show the new notification with:
     - Document title
     - Category
     - Priority
     - Summary
     - "View Document" button

---

#### Test 2: Safety Officer (Category-Specific Notifications)

1. **Logout and Login as Safety Officer:**
   - Email: `safety@kmrl.gov.in`
   - Password: `Demo@123`

2. **Upload Safety Document:**
   - Upload file named: `Safety_Inspection_Report.pdf`
   - Document should be classified as SAFETY category

3. **Expected:**
   - Safety officer receives notification
   - Admin also receives (since high priority)
   - MD receives if priority ≥ 9 (critical)

---

#### Test 3: Multi-User Real-Time Updates

1. **Open Two Browser Windows:**
   - Window 1: Login as `admin@kmrl.gov.in`
   - Window 2: Login as `safety@kmrl.gov.in`

2. **In Window 1 (Admin):**
   - Upload a Safety document

3. **Watch Window 2 (Safety Officer):**
   - Notification should appear **in real-time**
   - No page refresh needed

4. **Verify:**
   - Both users get notifications
   - Each user's SSE connection is independent
   - Notifications appear instantly

---

## 🔍 Debugging

### Check Backend Logs

Look for these messages:

```bash
# User connected to SSE
SSE connection added: <connection_id> for user=<user_uuid>

# Notification being sent
🔔 Processing notifications for document <doc_id>, priority: 8

# In-app notification sent
📬 In-app notification sent to user <user_uuid>

# SSE event emitted
Emitted notification to user=<user_uuid> title=... sent=1
```

### Check Frontend Console

Expected logs:

```javascript
// On login
🔐 Auth loaded: { email: "...", role: "..." }

// Fetching notifications
Fetching notifications for user_id=<uuid>

// SSE event received
{type: "notification", data: {...}}

// Notification added to store
Notification added: {...}
```

### Check Network Tab

1. **SSE Connection:**
   - URL: `http://localhost:8001/api/sse/events?user_id=<uuid>`
   - Type: `eventsource`
   - Status: `200` (pending/streaming)

2. **Notification Fetch:**
   - URL: `http://localhost:8001/api/notifications?user_id=<uuid>`
   - Method: `GET`
   - Response: `{success: true, notifications: [...], total: 0}`

---

## 📊 Expected Routing Rules

Based on document category and priority:

### Category → Recipients Mapping

```javascript
{
  "SAFETY": ["SAFETY_OFFICER", "OPERATIONS_MANAGER"] + MD if priority ≥ 9,
  "ENGINEERING": ["ENGINEERING_MANAGER", "TECHNICAL_LEAD"],
  "FINANCIAL": ["FINANCE_OFFICER", "ACCOUNTS_MANAGER"],
  "MAINTENANCE": ["MAINTENANCE_SUPERVISOR"],
  "OPERATIONAL": ["OPERATIONS_MANAGER"],
  "HR": ["HR_MANAGER"],
  "LEGAL": ["LEGAL_OFFICER", "COMPLIANCE_OFFICER"]
}
```

### Priority Thresholds

| Priority Score | Level | Channels | Recipients |
|---------------|-------|----------|------------|
| 9-10 | CRITICAL | Email + In-App | Category team + MD + Admin |
| 7-8 | HIGH | Email + In-App | Category team + Admin |
| 5-6 | MEDIUM | In-App only | Category team |
| 1-4 | LOW | In-App only | Category team |

---

## ✅ Success Criteria

Your notification system is working if:

1. ✅ **User-specific notifications**: Each user only sees their notifications
2. ✅ **Real-time updates**: Notifications appear without page refresh
3. ✅ **Persistence**: Notifications survive page refresh (once database is connected)
4. ✅ **Priority routing**: High-priority docs send emails, low-priority stay in-app
5. ✅ **Category routing**: Safety docs go to safety officer, etc.
6. ✅ **Toast for urgency**: Priority ≥ 7 shows toast notification
7. ✅ **Bell badge**: Unread count shows on bell icon

---

## 🐛 Common Issues

### Issue: "No notifications appear"

**Solution:**
1. Check if user is logged in: `console.log(user?.id)`
2. Verify SSE connection in Network tab
3. Check backend logs for notification emission
4. Ensure document processing completed successfully

### Issue: "SSE connection fails"

**Solution:**
1. Check CORS settings in backend
2. Verify `NEXT_PUBLIC_API_URL` environment variable
3. Check if backend is running on correct port
4. Look for errors in browser console

### Issue: "Wrong user gets notifications"

**Solution:**
1. Verify user_id in SSE URL matches logged-in user
2. Check backend routing logic in `notification_service.py`
3. Verify document category classification is correct

---

## 🚀 Next Steps

After testing works:

1. **Add Database Persistence:**
   - Run migration `005_notifications_simple.sql`
   - Update backend to save notifications to DB
   - Frontend will load historical notifications on login

2. **Add Email Notifications:**
   - Configure `RESEND_API_KEY` in backend `.env`
   - Test email delivery for high-priority docs

3. **Test Edge Cases:**
   - Multiple simultaneous uploads
   - Network disconnect/reconnect
   - Large document processing

---

## 📝 Test Checklist

Use this checklist for comprehensive testing:

- [ ] Backend starts without errors
- [ ] Frontend starts without errors
- [ ] Can login with test users
- [ ] SSE connection established on login
- [ ] Document upload triggers processing
- [ ] Notification appears in bell icon
- [ ] Notification shows correct document details
- [ ] High priority shows toast
- [ ] Multiple users get appropriate notifications
- [ ] Real-time updates work (no refresh needed)
- [ ] Logout clears user-specific data
- [ ] Different categories route to correct users

---

**Happy Testing! 🎉**
