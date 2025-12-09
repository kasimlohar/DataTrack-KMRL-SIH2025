# 🚀 Quick Setup Guide - DataTrack Backend

## Prerequisites Checklist

- [ ] Python 3.11+ installed
- [ ] PostgreSQL installed and running
- [ ] Gemini API key (free from Google AI Studio)
- [ ] Supabase project created (free tier available)
- [ ] AWS S3 bucket (or use Supabase storage)

## 5-Minute Setup

### 1. Clone and Navigate

```bash
cd DataTrack-KMRL-SIH2025/backend
```

### 2. Create Virtual Environment

```bash
# Windows
python -m venv venv
venv\Scripts\activate

# Linux/Mac
python3 -m venv venv
source venv/bin/activate
```

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

### 4. Setup Environment File

```bash
# Copy the example
cp .env.example .env

# Edit with your favorite editor
code .env  # VS Code
# or
nano .env  # Terminal editor
```

### 5. Configure Required Keys

Open `.env` and replace these values:

```dotenv
# 1. Get from: https://aistudio.google.com/app/apikey
GEMINI_API_KEY=AIzaSy...your_actual_key

# 2. Get from: https://app.supabase.com/project/_/settings/api
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...your_anon_key
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...your_service_role_key

# 3. Database (if using local PostgreSQL)
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/datatrack

# 4. AWS S3 (or set USE_SUPABASE_STORAGE=true)
S3_BUCKET=your-bucket-name
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY=your_secret_key
```

### 6. Run Database Migrations

```bash
# Ensure PostgreSQL is running
# Run migrations (if using Supabase, run these in SQL editor)
cd migrations
# Execute each .sql file in order: 001, 002, ..., 008
```

### 7. Start the Backend

```bash
python -m uvicorn src.main:app --reload --host 0.0.0.0 --port 8001
```

### 8. Verify It's Working

Open browser to: http://localhost:8001/docs

You should see the Swagger API documentation.

## Common Issues

### Issue: "GEMINI_API_KEY Field required"

**Cause:** Missing or incorrectly configured `.env` file

**Fix:**
```bash
# Check if .env exists
ls -la .env

# If missing, create it
cp .env.example .env

# Edit and add your API key
nano .env
```

### Issue: "Database connection failed"

**Cause:** PostgreSQL not running or wrong credentials

**Fix:**
```bash
# Check if PostgreSQL is running (Windows)
pg_ctl status

# Check if PostgreSQL is running (Linux/Mac)
sudo service postgresql status

# Test connection
psql -U postgres -h localhost -d datatrack
```

### Issue: "Supabase client initialization failed"

**Cause:** Wrong Supabase credentials

**Fix:**
1. Go to https://app.supabase.com
2. Select your project
3. Go to Settings → API
4. Copy the correct URL and keys
5. Update `.env` file

### Issue: "S3 bucket not accessible"

**Cause:** Wrong AWS credentials or bucket doesn't exist

**Fix Option 1 - Use Supabase Storage:**
```dotenv
USE_SUPABASE_STORAGE=true
```

**Fix Option 2 - Fix S3 credentials:**
1. Go to AWS Console → IAM → Users
2. Create access key
3. Update `.env` with new credentials

## Getting API Keys

### Gemini API Key (Required)
1. Go to https://aistudio.google.com/app/apikey
2. Click "Create API Key"
3. Copy the key
4. Paste into `.env` as `GEMINI_API_KEY`

### Supabase Credentials (Required)
1. Go to https://app.supabase.com
2. Create a new project (or select existing)
3. Go to Settings → API
4. Copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - anon/public key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - service_role key → `SUPABASE_SERVICE_ROLE_KEY`

### AWS S3 (Optional - can use Supabase Storage)
1. Go to AWS Console → S3
2. Create bucket (e.g., `datatrack-kmrl-documents`)
3. Go to IAM → Users → Create User
4. Attach policy: `AmazonS3FullAccess`
5. Create access key
6. Copy credentials to `.env`

## Next Steps

Once the backend is running:

1. **Test the API**: Open http://localhost:8001/docs
2. **Run Integration Tests**: `python tests/demo_flow_test.py`
3. **Start Frontend**: See `../frontend/README.md`

## Need Help?

- Check the main [README.md](./README.md) for detailed documentation
- Review [API Documentation](./docs/API.md)
- Check [Architecture Guide](./docs/ARCHITECTURE.md)
