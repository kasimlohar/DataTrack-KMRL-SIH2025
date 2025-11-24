# 📧 Email Service Setup - Troubleshooting Guide

## ❌ Current Issue: Invalid Login Credentials

Your App Password `kiiwoptdckefwids` is being rejected by Gmail.

---

## ✅ Solution: Generate a New App Password

### Step 1: Enable 2-Step Verification

1. **Visit Google Account Security**
   ```
   https://myaccount.google.com/security
   ```

2. **Find "2-Step Verification"**
   - Scroll down to "How you sign in to Google"
   - Click on "2-Step Verification"
   - If not enabled, click "Get Started" and follow the setup

3. **Verify it's enabled**
   - You should see "2-Step Verification is on"

---

### Step 2: Generate New App Password

1. **Go to App Passwords**
   ```
   https://myaccount.google.com/apppasswords
   ```
   
   **OR**
   
   - Go to https://myaccount.google.com/security
   - Scroll to "How you sign in to Google"
   - Click "2-Step Verification"
   - Scroll down to "App passwords"

2. **Create New App Password**
   - You might need to sign in again
   - Under "Select app": Choose **"Mail"**
   - Under "Select device": Choose **"Other (Custom name)"**
   - Enter name: **"DataTrack KMRL"**
   - Click **"Generate"**

3. **Copy the Password**
   - You'll see a 16-character password like: `abcd efgh ijkl mnop`
   - **Copy it immediately** (you won't see it again!)
   - The password will look like: `abcdefghijklmnop` (no spaces)

---

### Step 3: Update `.env` File

Open your `.env` file and update line 62:

```dotenv
# BEFORE (current - not working)
SMTP_PASS=kiiwoptdckefwids

# AFTER (replace with your NEW app password)
SMTP_PASS=abcdefghijklmnop
```

**Important**: 
- Remove ALL spaces from the password
- Use exactly 16 lowercase letters
- No quotes needed

---

### Step 4: Test Again

```powershell
cd "d:\SIH 2025\KMRL Project\DataTrack-KMRL-SIH2025\server"
npm run test:email
```

**Expected Output:**
```
✅ Email service initialized
📧 Testing Email Notification Service

1️⃣ Verifying SMTP connection...
✅ SMTP connection successful!

2️⃣ Sending test notification email...
✅ Test email sent successfully!
   Check your inbox: kasimlohar2@gmail.com
```

---

## 🔍 Alternative: Use Different Email Provider

If Gmail App Password doesn't work, you can use other SMTP providers:

### Option 1: Outlook/Hotmail

```dotenv
SMTP_HOST=smtp-mail.outlook.com
SMTP_PORT=587
SMTP_USER=your-email@outlook.com
SMTP_PASS=your-password
```

### Option 2: SendGrid (Free tier: 100 emails/day)

1. Sign up at: https://sendgrid.com
2. Create API Key
3. Update `.env`:

```dotenv
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=your-sendgrid-api-key
```

### Option 3: Mailtrap (For Testing Only)

1. Sign up at: https://mailtrap.io
2. Get credentials from inbox settings
3. Update `.env`:

```dotenv
SMTP_HOST=smtp.mailtrap.io
SMTP_PORT=2525
SMTP_USER=your-mailtrap-username
SMTP_PASS=your-mailtrap-password
```

---

## 🐛 Common Issues & Fixes

### Issue 1: "Less secure app access"
**Solution**: Don't use this! Use App Password instead.

### Issue 2: "App passwords" option not visible
**Solution**: 
1. First enable 2-Step Verification
2. Wait 5 minutes
3. Refresh the page
4. The option should appear

### Issue 3: Password has spaces
**Solution**: Remove ALL spaces from the password in `.env` file

### Issue 4: Still getting "Invalid login"
**Solutions**:
1. **Revoke old app password** at https://myaccount.google.com/apppasswords
2. **Generate a brand new one**
3. **Try copying the password without spaces**: `abcdefghijklmnop`
4. **Make sure 2-Step Verification is ON**

### Issue 5: Connection timeout
**Solution**: Check firewall settings allow port 587

---

## 📝 Quick Checklist

Before testing, verify:

- [ ] 2-Step Verification is **enabled** on your Google account
- [ ] You've **generated a new App Password** (not using regular password)
- [ ] The App Password has **NO SPACES** in `.env` file
- [ ] The App Password is **exactly 16 characters**
- [ ] `SMTP_USER` matches your Gmail address: `kasimlohar2@gmail.com`
- [ ] `SMTP_HOST` is `smtp.gmail.com`
- [ ] `SMTP_PORT` is `587`

---

## ✅ Once Email Works

The notification system will automatically:

1. **Send WebSocket notifications** (real-time)
2. **Store in database** (persistent)
3. **Send emails for high-priority notifications** (priority ≥ 7)

### Test Integration:

```powershell
# Send a high-priority notification (will trigger email)
npx tsx scripts/test-notification-api.ts
```

The notification service will automatically send emails for:
- Priority 7-10 notifications
- Critical system alerts
- Compliance deadline reminders
- Document processing completion (for important docs)

---

## 🎯 Next Steps

1. **Generate new App Password** at https://myaccount.google.com/apppasswords
2. **Update `.env`** file with the new password (no spaces)
3. **Run test**: `npm run test:email`
4. **Check your inbox** for test emails

---

## 📞 Need Help?

If you're still having issues:

1. **Screenshot the error** from terminal
2. **Verify 2-Step Verification** is enabled
3. **Try a different browser** when generating App Password
4. **Wait 5 minutes** after enabling 2-Step Verification

**Common mistake**: Using regular Gmail password instead of App Password. Always use the 16-character App Password!

---

**Last Updated**: November 24, 2025  
**Status**: Waiting for new App Password
