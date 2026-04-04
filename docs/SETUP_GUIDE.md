# DataTrack KMRL - Environment Setup Guide
**Quick start guide for team onboarding**

---

## 🚀 Quick Start (5 Minutes)

### Step 1: Clone Repository
```bash
git clone <repository-url>
cd DataTrack-KMRL-SIH2025
```

### Step 2: Backend Setup
```bash
cd backend
cp .env.example .env
# Edit .env with actual credentials (get from team lead)
npm install
```

### Step 3: Frontend Setup
```bash
cd ../frontend
cp .env.example .env.local
# Edit .env.local with actual credentials
npm install
```

### Step 4: Verify Setup
```bash
cd ..
python tests/test_credentials_audit.py
# All services should show ✅ VALID
```

---

## 📋 Credential Checklist

### Backend (.env) - Required Keys
- [ ] `SUPABASE_URL` - From Supabase project settings
- [ ] `SUPABASE_ANON_KEY` - From Supabase project settings
- [ ] `SUPABASE_SERVICE_ROLE_KEY` - From Supabase project settings
- [ ] `DATABASE_URL` - From Supabase connection string
- [ ] `S3_ACCESS_KEY` - From AWS IAM
- [ ] `S3_SECRET_KEY` - From AWS IAM
- [ ] `S3_BUCKET` - S3 bucket name for document storage
- [ ] `S3_REGION` - S3 bucket region (example: ap-south-1)
- [ ] `GEMINI_API_KEY` - From Google AI Studio
- [ ] `PINECONE_API_KEY` - From Pinecone dashboard
- [ ] `PINECONE_INDEX_NAME` - Pinecone index name
- [ ] `RESEND_API_KEY` - From Resend dashboard
- [ ] `GOOGLE_APPLICATION_CREDENTIALS` - Path to service-account.json
- [ ] `JWT_SECRET` - Generate: `openssl rand -base64 32`

### Frontend (.env.local) - Required Keys
- [ ] `NEXT_PUBLIC_SUPABASE_URL` - Same as backend
- [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Same as backend (anon key only!)
- [ ] `NEXT_PUBLIC_API_URL` - Backend URL (http://localhost:8001)

---

## ⚠️ Security Rules

### ✅ DO
- Use `.env.example` files as templates
- Store real credentials in password manager
- Use `NEXT_PUBLIC_` prefix for frontend public values
- Keep `.env` files in `.gitignore`
- Test credentials before committing code

### ❌ DON'T
- Commit `.env` or `.env.local` files
- Put service role keys in frontend
- Hardcode credentials in code
- Share credentials via Slack/email
- Use production keys in development

---

## 🔑 Where to Get Credentials

| Service | URL | Notes |
|---------|-----|-------|
| **Supabase** | https://app.supabase.com | Project Settings → API |
| **AWS S3** | https://console.aws.amazon.com/iam | Create IAM user with S3 access |
| **Gemini** | https://makersuite.google.com/app/apikey | Create new API key |
| **Pinecone** | https://app.pinecone.io | API Keys section |
| **Resend** | https://resend.com/api-keys | Create new API key |
| **Google Cloud** | https://console.cloud.google.com | Service Accounts → Create Key |

---

## 🧪 Testing

### Test All Credentials
```bash
python tests/test_credentials_audit.py
```

### Test Individual Services
```bash
# Backend health check
curl http://localhost:8001/health

# Frontend dev server
cd frontend && npm run dev
```

---

## 🐛 Troubleshooting

### "Supabase unreachable"
- Check internet connection
- Verify Supabase instance is not paused
- Check URL is correct (no typos)

### "Gemini API invalid"
- Get new API key from Google AI Studio
- Ensure key has no spaces or quotes
- Check API is enabled in GCP project

### "S3 access denied"
- Verify IAM user has S3 permissions
- Check bucket name is correct
- Ensure region matches bucket location

### "Frontend can't connect to backend"
- Backend must be running on port 8001
- Check `NEXT_PUBLIC_API_URL` in frontend/.env.local
- Verify CORS settings in backend

---

## 📁 File Structure

```
DataTrack-KMRL-SIH2025/
├── .env.example              # ✅ Safe to commit
├── backend/
│   ├── .env.example          # ✅ Safe to commit
│   ├── .env                  # ❌ DO NOT COMMIT (gitignored)
│   └── service-account.json  # ❌ DO NOT COMMIT (gitignored)
├── frontend/
│   ├── .env.example          # ✅ Safe to commit
│   └── .env.local            # ❌ DO NOT COMMIT (gitignored)
└── test_credentials_audit.py # Automated testing script
```

---

## 🔄 Daily Workflow

1. Pull latest code: `git pull`
2. Check for .env updates: Check team chat for changes
3. Update dependencies: `npm install` if package.json changed
4. Test credentials: `python tests/test_credentials_audit.py`
5. Start backend: `cd backend && npm run dev`
6. Start frontend: `cd frontend && npm run dev`

---

## 📞 Need Help?

- Check `CREDENTIAL_AUDIT_REPORT.md` for detailed findings
- Contact team lead for credential access
- See `.env.example` files for required variable names

---

**Last Updated:** 2026-04-04
**Version:** 1.0
