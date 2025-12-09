# 📧 Department-Based Email Broadcast Testing Guide

## ✅ What's Implemented

The email notification system now:
- ✅ **Queries real users from database** (no more mock data!)
- ✅ **Department-based routing**: Sends to all users in relevant departments
- ✅ **Priority escalation**: Critical docs go to MD, high priority to admins
- ✅ **Automatic deduplication**: No duplicate emails to same person

---

## 🎯 How It Works

### Example: Safety Officer Uploads a Document

1. **Safety Officer** logs in and uploads a safety document (category: SAFETY, priority: 8)

2. **System automatically sends emails to:**
   - All users in **SAFETY department** (safety@kmrl.gov.in, etc.)
   - All users in **OPERATIONS department** (ops.staff@kmrl.gov.in, etc.)
   - **Admin users** (because priority ≥ 6)
   - If priority ≥ 9: Also sends to **Managing Director**

3. **Each recipient gets:**
   - Professional HTML email with priority badge
   - Document summary and details
   - "View Document" action button

---

## 📋 Department Routing Rules

| Document Category | Email Recipients (Departments) |
|-------------------|-------------------------------|
| **SAFETY** | SAFETY + OPERATIONS departments |
| **ENGINEERING** | ENGINEERING department |
| **FINANCIAL** | FINANCE department |
| **MAINTENANCE** | MAINTENANCE department |
| **HR** | HR department |
| **LEGAL** | LEGAL department |
| **OPERATIONAL** | OPERATIONS department |

### Priority-Based Escalation

- **Priority ≥ 9 (Critical)**: + Managing Director
- **Priority ≥ 6 (High)**: + All Admins
- **Priority < 6 (Normal)**: Department users only

---

## 🧪 Testing Steps

### Step 1: Start Backend Server

```powershell
cd "D:\SIH 2025\KMRL Project\DataTrack-KMRL-SIH2025\backend"
python -m uvicorn src.main:app --host 0.0.0.0 --port 8001
```

### Step 2: Test Broadcast to Department

```powershell
# Test SAFETY category (sends to SAFETY + OPERATIONS departments + admin)
$body = @{
    test_type = "email"
    recipient_email = "kasimlohar1@gmail.com"  # This will be ignored
    priority = 8
    category = "SAFETY"
} | ConvertTo-Json

Invoke-RestMethod -Method POST `
    -Uri "http://localhost:8001/api/notifications/internal/test" `
    -Headers @{"Content-Type"="application/json"} `
    -Body $body
```

**Expected Result:**
- Emails sent to ALL users in SAFETY department
- Emails sent to ALL users in OPERATIONS department
- Email sent to admin (kasimlohar1@gmail.com)
- Total: Multiple recipients based on database

### Step 3: Test Engineering Department

```powershell
# Test ENGINEERING category (sends to ENGINEERING department only)
$body = @{
    test_type = "email"
    priority = 5  # Normal priority - no admin
    category = "ENGINEERING"
} | ConvertTo-Json

Invoke-RestMethod -Method POST `
    -Uri "http://localhost:8001/api/notifications/internal/test" `
    -Headers @{"Content-Type"="application/json"} `
    -Body $body
```

**Expected Result:**
- Emails sent to ALL users in ENGINEERING department only
- No admin (priority < 6)

### Step 4: Test Critical Document (MD Escalation)

```powershell
# Test Critical SAFETY (sends to everyone + MD)
$body = @{
    test_type = "email"
    priority = 9  # Critical
    category = "SAFETY"
} | ConvertTo-Json

Invoke-RestMethod -Method POST `
    -Uri "http://localhost:8001/api/notifications/internal/test" `
    -Headers @{"Content-Type"="application/json"} `
    -Body $body
```

**Expected Result:**
- Emails to SAFETY + OPERATIONS departments
- Email to Admin
- Email to Managing Director (md@kmrl.gov.in)

---

## 🔍 Verify Recipients in Logs

After sending, check backend terminal for logs like:

```
2025-12-09 XX:XX:XX - INFO - 📧 Found 3 recipients in departments: ['SAFETY', 'OPERATIONS']
2025-12-09 XX:XX:XX - INFO - 📧 Total recipients for SAFETY (priority 8): 5
2025-12-09 XX:XX:XX - INFO - ✅ Email sent to safety@kmrl.gov.in
2025-12-09 XX:XX:XX - INFO - ✅ Email sent to ops.staff@kmrl.gov.in
2025-12-09 XX:XX:XX - INFO - ✅ Email sent to admin@kmrl.gov.in
```

---

## 📊 Current Database Users

Based on your migration (004_add_new_users.sql):

| Email | Department | Role | Will Receive Emails For |
|-------|-----------|------|------------------------|
| admin@kmrl.gov.in | IT | admin | All high priority (≥6) |
| md@kmrl.gov.in | ADMINISTRATION | manager | All critical (≥9) |
| engg.manager@kmrl.gov.in | ENGINEERING | manager | ENGINEERING docs |
| safety@kmrl.gov.in | SAFETY | officer | SAFETY docs |
| finance.manager@kmrl.gov.in | FINANCE | manager | FINANCIAL docs |
| ops.staff@kmrl.gov.in | OPERATIONS | staff | SAFETY, OPERATIONAL docs |
| maint.staff@kmrl.gov.in | MAINTENANCE | staff | MAINTENANCE docs |
| hr@kmrl.gov.in | HR | officer | HR docs |
| legal@kmrl.gov.in | LEGAL | officer | LEGAL docs |

---

## 🎯 Real-World Scenario Test

### Scenario: Safety Incident Report

1. **Login as Safety Officer**
2. **Upload document:**
   - File: Safety incident report PDF
   - Category: SAFETY
   - Priority: 9 (Critical)

3. **Expected Broadcasts:**
   ✅ safety@kmrl.gov.in (Safety dept)
   ✅ ops.staff@kmrl.gov.in (Operations dept)
   ✅ admin@kmrl.gov.in (Admin - high priority)
   ✅ md@kmrl.gov.in (MD - critical priority)

4. **Total: 4 emails sent automatically!**

---

## 🐛 Troubleshooting

### No Emails Received?

**Check 1: Database Connection**
```powershell
cd backend
python -c "from src.clients.supabase_client import get_supabase_admin; print('Connected!' if get_supabase_admin() else 'Failed')"
```

**Check 2: Users Exist**
```powershell
# Check if users table has data
cd backend
python -c "
from src.clients.supabase_client import get_supabase_admin
s = get_supabase_admin()
users = s.table('users').select('email, department, status').execute()
print(f'Total users: {len(users.data)}')
for u in users.data:
    print(f'  {u[\"email\"]} - {u[\"department\"]} - {u[\"status\"]}')
"
```

**Check 3: Backend Logs**
Look for:
```
📧 Found X recipients in departments: [...]
✅ Email sent to [email]
```

Or errors:
```
❌ Failed to fetch recipients from database: [error]
```

---

## ✨ Key Features

1. **Dynamic Department Querying**: No hardcoded emails!
2. **Multi-Recipient Broadcast**: One upload → Multiple emails
3. **Smart Deduplication**: Each person gets only one email
4. **Priority Escalation**: Critical issues reach leadership
5. **Fallback Safety**: If DB fails, sends to admin only

---

## 📞 Next Steps

Want to test with your real emails? Simply:
1. Run migration `004_add_new_users.sql`
2. Update user emails in database to your Gmail addresses
3. Test the broadcast functionality

**No code changes needed!** The system automatically uses whatever emails are in the database.

---

**Created**: December 9, 2025
**Status**: ✅ Production Ready
**Type**: Database-Driven Broadcast System
