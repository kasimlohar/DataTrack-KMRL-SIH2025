# 🔧 Resend Email Setup - Fix for 403 Errors

## 🔴 Problem
Your logs show:
```
HTTP/1.1 403 Forbidden
⚠️ Domain not verified for lohokanehimanshu@gmail.com - email skipped
⚠️ Domain not verified for kasimlohar1@gmail.com - email skipped
```

**Only 1/4 emails sent successfully** (kasimlohar2@gmail.com worked, others failed)

---

## 🎯 Root Cause

You're using **`onboarding@resend.dev`** (Resend's test domain). This domain has restrictions:

- ✅ Allows sending emails **for testing**
- ❌ Requires **manually adding each recipient** in Resend dashboard
- ❌ Only sends to **verified/whitelisted recipients**

**Result:** Only kasimlohar2@gmail.com was added to Resend's test audience, others rejected with 403.

---

## ✅ Solution (Choose One)

### Option 1: Add Recipients to Resend Test Audience (Quick Fix)

1. **Login to Resend Dashboard:**
   - Go to https://resend.com/login
   - Use your account credentials

2. **Navigate to Audience:**
   - Click **"Settings"** (bottom left)
   - Click **"Audience"** tab

3. **Add Test Recipients:**
   - Click **"+ Add Email"**
   - Add these emails one by one:
     ```
     kasimlohar1@gmail.com
     lohokanehimanshu@gmail.com
     mankepriyanshu19@gmail.com
     ```

4. **Verify Emails:**
   - Each recipient will receive a verification email
   - They must click the verification link
   - Once verified, they'll receive your notifications

5. **Test Again:**
   ```powershell
   # Restart backend to reload config
   cd "D:\SIH 2025\KMRL Project\DataTrack-KMRL-SIH2025\backend"
   python -m uvicorn src.main:app --port 8001 --reload
   ```

---

### Option 2: Verify Your Own Domain (Production-Ready)

**If you want to send to ANYONE without verification:**

1. **Add Your Domain:**
   - Resend Dashboard → **"Domains"**
   - Click **"+ Add Domain"**
   - Enter: `datatrack.onrender.com` (or your actual domain)

2. **Add DNS Records:**
   - Resend will show DNS records (TXT, MX, CNAME)
   - Add these to your domain's DNS settings
   - Wait 5-60 minutes for propagation

3. **Update `.env`:**
   ```env
   FROM_EMAIL=noreply@datatrack.onrender.com
   ```

4. **Restart Backend**

**Benefits:**
- ✅ Send to ANY email address
- ✅ No recipient verification needed
- ✅ Production-ready
- ✅ Professional sender address

---

### Option 3: Use Gmail SMTP (Alternative)

If you don't want to use Resend:

1. **Update `.env`:**
   ```env
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USERNAME=kasimlohar1@gmail.com
   SMTP_PASSWORD=your_app_password
   FROM_EMAIL=kasimlohar1@gmail.com
   ```

2. **Enable App Password:**
   - Google Account → Security → 2-Step Verification → App Passwords
   - Generate password for "Mail"

3. **Update Code:**
   - Modify `notification_service.py` to use SMTP instead of Resend API

---

## 🚀 Recommended Quick Fix for Testing

**Add recipients to Resend test audience (Option 1)**

**Steps:**
1. Go to https://resend.com/audiences
2. Add these 3 emails:
   - kasimlohar1@gmail.com
   - lohokanehimanshu@gmail.com
   - mankepriyanshu19@gmail.com
3. Check each inbox for verification email
4. Click verification links
5. Restart backend
6. Upload a test document
7. **All 4 recipients should get emails now!**

---

## 📊 Current Status

| Recipient Email | Status | Reason |
|----------------|--------|--------|
| kasimlohar2@gmail.com | ✅ Working | Already in Resend audience |
| lohokanehimanshu@gmail.com | ❌ Blocked | Not in audience (403) |
| kasimlohar1@gmail.com | ❌ Blocked | Not in audience (403) |
| mankepriyanshu19@gmail.com | ❓ Unknown | Not tested yet |

---

## 🔗 Resend Documentation

- **Audience Management:** https://resend.com/docs/dashboard/audiences/introduction
- **Domain Verification:** https://resend.com/docs/dashboard/domains/introduction
- **API Errors:** https://resend.com/docs/api-reference/errors

---

## ✅ Verification Command

After adding recipients, test with:

```powershell
cd "D:\SIH 2025\KMRL Project\DataTrack-KMRL-SIH2025"
.\quick_email_test.ps1
```

Check backend logs for:
```
✅ Email sent to kasimlohar1@gmail.com (original: admin@kmrl.gov.in)
✅ Email sent to lohokanehimanshu@gmail.com (original: ops.staff@kmrl.gov.in)
```

No more **403 Forbidden** errors!

---

## 💡 Why kasimlohar2@gmail.com Works?

You likely already added this email to Resend audience during initial testing. That's why it's the only one receiving emails successfully.
