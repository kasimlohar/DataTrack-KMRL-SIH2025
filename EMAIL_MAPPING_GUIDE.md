# 🎯 Email Mapping Test Guide

## ✅ What's Configured

**Mock Emails in Database → Real Gmail Addresses:**

| Mock Email (Database) | Real Email (Actual Delivery) | User Role |
|----------------------|------------------------------|-----------|
| safety@kmrl.gov.in | kasimlohar2@gmail.com | Safety Officer |
| engg.manager@kmrl.gov.in | kasimlohar1@gmail.com | Engineering Manager |
| finance.manager@kmrl.gov.in | mankepriyanshu19@gmail.com | Finance Manager |
| ops.staff@kmrl.gov.in | lohokanehimanshu@gmail.com | Operations Staff |
| admin@kmrl.gov.in | kasimlohar1@gmail.com | Admin |
| md@kmrl.gov.in | kasimlohar1@gmail.com | Managing Director |

**Database stays clean with mock emails, but real emails get delivered to your Gmail!**

---

## 🚀 Quick Test

### Test 1: SAFETY Department Broadcast

```powershell
# Start backend
cd "D:\SIH 2025\KMRL Project\DataTrack-KMRL-SIH2025\backend"
python -m uvicorn src.main:app --host 0.0.0.0 --port 8001

# In new terminal - Test SAFETY category
$body = @{test_type="email"; priority=8; category="SAFETY"} | ConvertTo-Json
Invoke-RestMethod -Method POST -Uri "http://localhost:8001/api/notifications/internal/test" -Headers @{"Content-Type"="application/json"} -Body $body
```

**Expected Emails Delivered To:**
- ✅ **kasimlohar2@gmail.com** (Safety Officer)
- ✅ **lohokanehimanshu@gmail.com** (Operations Staff)
- ✅ **kasimlohar1@gmail.com** (Admin - high priority)

**Backend Logs Will Show:**
```
📧 Email mapping: safety@kmrl.gov.in → kasimlohar2@gmail.com
✅ Email sent to kasimlohar2@gmail.com (original: safety@kmrl.gov.in)
📧 Email mapping: ops.staff@kmrl.gov.in → lohokanehimanshu@gmail.com
✅ Email sent to lohokanehimanshu@gmail.com (original: ops.staff@kmrl.gov.in)
```

---

### Test 2: ENGINEERING Department

```powershell
$body = @{test_type="email"; priority=5; category="ENGINEERING"} | ConvertTo-Json
Invoke-RestMethod -Method POST -Uri "http://localhost:8001/api/notifications/internal/test" -Headers @{"Content-Type"="application/json"} -Body $body
```

**Expected Emails Delivered To:**
- ✅ **kasimlohar1@gmail.com** (Engineering Manager)

---

### Test 3: Critical Document (MD Alert)

```powershell
$body = @{test_type="email"; priority=9; category="SAFETY"} | ConvertTo-Json
Invoke-RestMethod -Method POST -Uri "http://localhost:8001/api/notifications/internal/test" -Headers @{"Content-Type"="application/json"} -Body $body
```

**Expected Emails Delivered To:**
- ✅ **kasimlohar2@gmail.com** (Safety Officer)
- ✅ **lohokanehimanshu@gmail.com** (Operations Staff)
- ✅ **kasimlohar1@gmail.com** (Admin + MD - same email, deduplicated)

---

## 🔍 How It Works

1. **Database Query**: System fetches users from database (e.g., safety@kmrl.gov.in)
2. **Email Mapping**: Before sending, maps mock email to real Gmail
3. **Email Delivery**: Sends to real Gmail address
4. **Logging**: Shows both original and mapped email for transparency

---

## ⚙️ Configuration

**In `.env` file:**
```env
EMAIL_TEST_MAPPING=safety@kmrl.gov.in:kasimlohar2@gmail.com,engg.manager@kmrl.gov.in:kasimlohar1@gmail.com,finance.manager@kmrl.gov.in:mankepriyanshu19@gmail.com,ops.staff@kmrl.gov.in:lohokanehimanshu@gmail.com,admin@kmrl.gov.in:kasimlohar1@gmail.com,md@kmrl.gov.in:kasimlohar1@gmail.com
```

**Format:** `mock_email:real_email,mock_email:real_email,...`

---

## ✨ Benefits

1. ✅ **Database stays clean** - Mock emails preserved
2. ✅ **Easy testing** - Real emails in your Gmail
3. ✅ **Production ready** - Remove mapping in production, use real emails
4. ✅ **No migration needed** - Just environment variable!
5. ✅ **Transparent logging** - See both mock and real emails

---

## 🎯 Production Deployment

When deploying to production:

1. **Option 1: Remove mapping** (use real emails in database)
   ```env
   # Remove or comment out
   # EMAIL_TEST_MAPPING=...
   ```

2. **Option 2: Update database** with real KMRL emails
   - Update users table with actual employee emails
   - System automatically uses those

**No code changes required!**

---

**Status**: ✅ Ready to Test
**Last Updated**: December 9, 2025
