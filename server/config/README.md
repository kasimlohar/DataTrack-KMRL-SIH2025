# 🔐 Credentials Configuration

This directory contains sensitive credential files that **must NOT** be committed to version control.

## 📁 Required Files

### `google-cloud-credentials.json`
**Purpose**: Service account credentials for Google Cloud Vision API and Document AI

**How to obtain:**
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Navigate to **IAM & Admin** → **Service Accounts**
3. Create a new service account or select existing one
4. Add these roles:
   - Cloud Vision API User
   - Document AI API User
   - Storage Object Viewer (if using GCS)
5. Click **Keys** → **Add Key** → **Create New Key**
6. Select **JSON** format
7. Download the file and rename it to `google-cloud-credentials.json`
8. Place it in this directory (`server/config/`)

**Required APIs:**
- Cloud Vision API
- Cloud Document AI API

Enable them here: https://console.cloud.google.com/apis/library

### Environment Variables
Make sure to set in `server/.env`:
```env
GOOGLE_APPLICATION_CREDENTIALS=./config/google-cloud-credentials.json
GOOGLE_CLOUD_PROJECT_ID=your-project-id-here
GCP_LOCATION=us
GCP_PROCESSOR_ID=your-processor-id
```

## 🔒 Security Notes

1. **Never commit credential files** - They are in `.gitignore`
2. **File permissions**: Ensure only you can read the file
   ```powershell
   # Windows PowerShell
   icacls google-cloud-credentials.json /inheritance:r /grant:r "$env:USERNAME:R"
   ```
3. **Rotate regularly**: Change credentials every 90 days
4. **Principle of least privilege**: Only grant necessary permissions
5. **Monitor usage**: Check GCP Console for unusual activity

## 🚨 If Credentials Are Exposed

**Immediate actions if credentials are accidentally committed:**

1. **Delete from Git history** (if not pushed):
   ```powershell
   git filter-branch --force --index-filter "git rm --cached --ignore-unmatch server/config/google-cloud-credentials.json" --prune-empty --tag-name-filter cat -- --all
   ```

2. **Rotate credentials immediately**:
   - Go to GCP Console
   - Delete the exposed service account key
   - Create a new key
   - Update local `.env` file

3. **Check GCP audit logs** for unauthorized access

4. **If pushed to GitHub**: Consider the credentials compromised
   - Rotate immediately
   - Review GCP billing for unexpected charges
   - Enable additional security monitoring

## 📝 Checklist

- [ ] Downloaded `google-cloud-credentials.json`
- [ ] Placed file in `server/config/` directory
- [ ] Updated `server/.env` with correct paths
- [ ] Verified file is in `.gitignore`
- [ ] Tested API connection
- [ ] Set appropriate file permissions
- [ ] Never shared credentials via email/chat

## 🧪 Testing

Verify credentials are working:
```powershell
cd server
npm run test:ocr
```

Or use the test script:
```powershell
node scripts/test-document-ai.ps1
```

## 📚 Documentation

- [Google Cloud Service Accounts](https://cloud.google.com/iam/docs/service-accounts)
- [Vision API Setup](https://cloud.google.com/vision/docs/setup)
- [Document AI Setup](https://cloud.google.com/document-ai/docs/setup)
- [Security Best Practices](https://cloud.google.com/iam/docs/best-practices-service-accounts)

---

**Last Updated**: November 25, 2025  
**For**: DataTrack KMRL - SIH 2025
