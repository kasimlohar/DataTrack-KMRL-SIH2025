# Gmail SMTP Alternative Setup

## Quick Setup (5 minutes)

### Step 1: Get Gmail App Password
1. Go to https://myaccount.google.com/security
2. Enable **2-Step Verification** (if not enabled)
3. Search for **"App Passwords"**
4. Generate new app password:
   - App: **Mail**
   - Device: **Other (Custom name)** → "DataTrack"
5. Copy the 16-character password

### Step 2: Update .env
```env
# Use Gmail instead of Resend
USE_GMAIL_SMTP=true
GMAIL_SMTP_USER=kasimlohar1@gmail.com
GMAIL_SMTP_PASSWORD=xxxx xxxx xxxx xxxx  # Your app password
FROM_EMAIL=kasimlohar1@gmail.com
```

### Step 3: Update notification_service.py

Replace Resend code with Gmail SMTP:

```python
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

async def _send_single_email(self, recipient, template, notification_data):
    try:
        msg = MIMEMultipart('alternative')
        msg['From'] = self.settings.FROM_EMAIL
        msg['To'] = recipient.email
        msg['Subject'] = template.subject

        msg.attach(MIMEText(template.text_content, 'plain'))
        msg.attach(MIMEText(template.html_content, 'html'))

        # Send via Gmail SMTP in thread pool
        await asyncio.to_thread(self._send_gmail_smtp, msg)
        return True
    except Exception as e:
        logger.error(f"Failed to send email: {e}")
        return False

def _send_gmail_smtp(self, msg):
    with smtplib.SMTP('smtp.gmail.com', 587) as server:
        server.starttls()
        server.login(self.settings.GMAIL_SMTP_USER, self.settings.GMAIL_SMTP_PASSWORD)
        server.send_message(msg)
```

### Benefits:
✅ **No recipient verification needed**
✅ **Send to ANY email**
✅ **Free (500 emails/day limit)**
✅ **No domain required**

### Limitations:
❌ Gmail branding (from kasimlohar1@gmail.com)
❌ 500 emails/day limit
❌ May go to spam more often
