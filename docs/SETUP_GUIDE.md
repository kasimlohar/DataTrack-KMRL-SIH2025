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

## 🗄️ Database Setup

DataTrack requires a Supabase PostgreSQL database. Choose one setup method:

### Option 1: Fresh Database Setup (Recommended for New Projects)

Use the `rebuild.sql` script to create a complete fresh database:

```bash
# 1. Open Supabase SQL Editor
# Go to: https://app.supabase.com → Your Project → SQL Editor

# 2. Copy and paste rebuild.sql contents into SQL Editor
# File location: rebuild.sql (project root)

# 3. Click "Run" - this creates all tables, constraints, and seed data
# ✅ Expected: Success message, 18+ tables created

# 4. Verify with smoke tests
# Copy and paste smoke-tests.sql into SQL Editor
# ✅ Expected: All tests show "✅ PASS"
```

**What rebuild.sql creates:**
- 18+ tables (documents, users, notifications, etc.)
- Indexes for performance
- Triggers for validation
- RLS policies for security
- 10 demo user accounts (password: `Demo@123`)
- Workflow thresholds
- Migration history tracking

**Conflicts Fixed:**
- ✅ Role "officer" → "executive" (PRD alignment)
- ✅ Category validation (8 valid categories)
- ✅ Department validation via triggers

### Option 2: Migration-Based Setup (For Production/CI)

Use the idempotent migration file for repeatable deployments:

```bash
# Run migration via psql
psql $DATABASE_URL -f backend/migrations/001_datatrack_complete_schema.sql

# Or via Python (if migration runner exists)
python -m backend.scripts.run_migration 001_datatrack_complete_schema
```

**Benefits:**
- ✅ Idempotent (safe to run multiple times)
- ✅ Checks migration_history to prevent duplicates
- ✅ Production-ready
- ✅ CI/CD friendly

### Running Smoke Tests

After setup, verify database health:

```bash
# Option 1: Via Supabase SQL Editor
# Copy smoke-tests.sql → SQL Editor → Run

# Expected output (8 tests):
# ✅ TEST 1: Table Count - PASS (18+ tables)
# ✅ TEST 2: Core Tables - PASS
# ✅ TEST 3: Demo Users - PASS (10 users)
# ✅ TEST 4: Executive Role - PASS
# ✅ TEST 5: Category Constraint - PASS
# ✅ TEST 6: Department Validation - PASS
# ✅ TEST 7: Workflow Thresholds - PASS
# ✅ TEST 8: Migration History - PASS
```

### Python Database Verification Test

Run automated verification from your local environment:

```bash
# Install psycopg2 if needed
pip install psycopg2-binary

# Run verification test
pytest tests/test_supabase_database_setup.py -v

# Or run directly
python tests/test_supabase_database_setup.py
```

**What it tests:**
1. ✅ Core tables exist (documents, users, notifications, etc.)
2. ✅ Executive role exists (officer role does NOT exist)
3. ✅ Category constraint with 8 valid categories
4. ✅ Department validation triggers active
5. ✅ Migration history entries present
6. ✅ Demo users created (if applicable)
7. ✅ Workflow thresholds seeded
8. ✅ RLS policies enabled

**Expected Output:**
```
✅ test_core_tables_exist PASSED
✅ test_executive_role_exists_officer_does_not PASSED
✅ test_category_constraint_exists PASSED
✅ test_department_validation_trigger_exists PASSED
✅ test_migration_history_exists PASSED
✅ test_demo_users_exist PASSED
✅ test_workflow_thresholds_seeded PASSED
✅ test_rls_enabled_on_core_tables PASSED

🎉 Database rebuild verification PASSED!
```

### Common Database Setup Issues

**❌ Error: "DATABASE_URL not set"**
```bash
# Solution: Add to backend/.env
DATABASE_URL=postgresql://postgres.[project]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres

# Get from: Supabase → Project Settings → Database → Connection String (URI)
```

**❌ Error: "Missing create_auth_user function"**
```bash
# Solution: Use rebuild.sql instead of migration file
# rebuild.sql includes the auth function
# Or create users manually via Supabase Auth dashboard
```

**❌ Error: "RLS policy prevents access"**
```bash
# Solution: Use SUPABASE_SERVICE_ROLE_KEY in backend/.env
# Service role key bypasses RLS for admin operations
```

**❌ Smoke Test Failure: "Officer role still exists"**
```bash
# Solution: Database needs rebuild
# The old migration files had 'officer' role
# Run rebuild.sql to fix PRD conflict
```

---

## 🧪 Testing

### Test All Credentials
```bash
python tests/test_credentials_audit.py
```

### Test Database Setup
```bash
# Automated Python test
pytest tests/test_supabase_database_setup.py -v

# Manual SQL tests
# Run smoke-tests.sql in Supabase SQL Editor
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
