# 🔒 Environment Configuration Guide

This document explains the secure environment setup for DataTrack with proper credential separation.

## 🏗️ Architecture Overview

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Frontend      │    │    Backend       │    │    Worker       │
│   (Browser)     │    │   (Server)       │    │ (Background)    │
├─────────────────┤    ├──────────────────┤    ├─────────────────┤
│ ✅ ANON_KEY     │    │ ✅ SERVICE_ROLE  │    │ ✅ SERVICE_ROLE │
│ ❌ No Secrets   │    │ ✅ All Secrets   │    │ ✅ All Secrets  │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

## 📁 Environment Files

### Backend: `backend/.env`
- **Purpose**: Server-side processing, database writes
- **Access Level**: Service Role (bypasses RLS)
- **Contains**: All secrets and service keys

### Frontend: `frontend/.env.local`
- **Purpose**: Client-side app, user interactions
- **Access Level**: Anonymous key (RLS protected)
- **Contains**: Only public/client-safe variables

### Worker: `backend/worker.env`
- **Purpose**: Background processing tasks
- **Access Level**: Service Role (bypasses RLS)
- **Contains**: Processing secrets

## 🔑 Key Security Principles

### ✅ DO:
- Use `SUPABASE_SERVICE_ROLE_KEY` only on backend/worker
- Use `SUPABASE_ANON_KEY` only on frontend
- Prefix frontend vars with `NEXT_PUBLIC_`
- Keep AI API keys on server-side only

### ❌ DON'T:
- Put service role keys in frontend
- Expose S3/Gemini secrets to browser
- Use service keys in client code
- Commit `.env` files to git

## 🚀 Quick Start

1. **Verify Environment Security**:
   ```bash
   python check_env_security.py
   ```

2. **Test All Services**:
   ```bash
   python test_env.py
   ```

3. **Start Backend**:
   ```bash
   cd backend
   python -m uvicorn src.main:app --host 0.0.0.0 --port 8001 --reload
   ```

4. **Start Frontend**:
   ```bash
   cd frontend
   npm run dev
   ```

## 🛡️ Security Verification

The `check_env_security.py` script verifies:
- ✅ Service role keys only on server-side
- ✅ No sensitive secrets in frontend
- ✅ Proper credential separation
- ✅ All required variables present

## 🔍 Health Checks

Backend health endpoint: `GET /health`

Expected response:
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "version": "1.0.0",
    "services": {
      "gemini": "healthy",
      "google_natural_language": "healthy",
      "cache": "healthy"
    }
  }
}
```

## 📋 Required Environment Variables

### Backend Only (Secrets)
- `SUPABASE_SERVICE_ROLE_KEY` - Database writes
- `GEMINI_API_KEY` - AI processing
- `S3_ACCESS_KEY` / `S3_SECRET_KEY` - File storage
- `PINECONE_API_KEY` - Vector database
- `GOOGLE_APPLICATION_CREDENTIALS` - OCR service

### Frontend Only (Public)
- `NEXT_PUBLIC_SUPABASE_URL` - Database connection
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Client auth
- `NEXT_PUBLIC_API_URL` - Backend endpoint

### Shared (Configuration)
- `SUPABASE_URL` - Database endpoint
- `REDIS_URL` - Caching
- `S3_BUCKET` / `S3_REGION` - Storage config

## 🚨 Troubleshooting

### Backend won't start:
```bash
# Check Python path
cd backend
$env:PYTHONPATH = "D:\SIH 2025\KMRL Project\DataTrack-KMRL-SIH2025\backend"
python -m uvicorn src.main:app --host 0.0.0.0 --port 8001
```

### Health check fails:
- Verify all required environment variables are set
- Check Gemini API key is valid
- Ensure Redis is running (optional)
- Verify Supabase credentials

### Security warnings:
- Run `python check_env_security.py`
- Never commit `.env` files
- Rotate keys if accidentally exposed

## 📚 Related Documentation

- [Supabase RLS Guide](../backend/docs/dbMigration.md)
- [API Documentation](../backend/docs/API.md)
- [Backend Architecture](../backend/docs/ARCHITECTURE.md)
