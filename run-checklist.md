# Supabase Database Rebuild Checklist

## Prerequisites
✅ Supabase project URL and service role key
✅ Access to Supabase SQL Editor (Dashboard → SQL Editor)
✅ Backup any existing data (if needed)

---

## Step 1: Prepare Environment

### 1.1 Confirm Clean Slate
Navigate to: **Supabase Dashboard → Database → Tables**

**Expected state:** No tables in public schema (or willing to recreate)

⚠️ **Warning:** This script will recreate all tables. If you have existing data, export it first!

### 1.2 Locate Rebuild Script
File: `rebuild.sql` (in project root)
Size: ~1200 lines of SQL

---

## Step 2: Execute Rebuild Script

### 2.1 Open Supabase SQL Editor
1. Go to your Supabase project dashboard
2. Click **SQL Editor** in left sidebar
3. Click **New query** button

### 2.2 Copy-Paste Script
1. Open `rebuild.sql` in your text editor
2. Select all (Ctrl+A / Cmd+A)
3. Copy (Ctrl+C / Cmd+C)
4. Paste into Supabase SQL Editor (Ctrl+V / Cmd+V)

### 2.3 Run Script
1. Click **Run** button (or press Ctrl+Enter / Cmd+Enter)
2. Wait for execution (~30-60 seconds)
3. Check for success message: "Success. No rows returned"

### 2.4 Verify No Errors
Scroll through results panel - should see:
```
NOTICE: Created user admin@kmrl.gov.in with ID ...
NOTICE: Created user md@kmrl.gov.in with ID ...
...
Success. No rows returned
```

⚠️ **If errors occur:**
- Check error message for table/constraint name
- Ensure no typos in copy-paste
- Verify you have database admin permissions
- Try running script in smaller sections

---

## Step 3: Verify Schema

### 3.1 Check Tables Exist
Run in SQL Editor:
```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;
```

**Expected output:** 18+ tables including:
- activity_log
- chat_conversations
- chat_messages
- document_chunks
- document_versions
- documents ✅
- embeddings
- entities
- file_hashes
- migration_history ✅
- notifications ✅
- notification_preferences
- permissions
- stuck_document_escalations
- stuck_document_notifications
- users ✅
- workflow_thresholds

### 3.2 Check Demo Users Created
Run:
```sql
SELECT email, name, role, department, status 
FROM public.users 
ORDER BY role, email;
```

**Expected output:** 10 users:
| email | role | department |
|-------|------|------------|
| admin@kmrl.gov.in | admin | IT |
| engg.manager@kmrl.gov.in | manager | ENGINEERING |
| finance.manager@kmrl.gov.in | manager | FINANCE |
| md@kmrl.gov.in | manager | ADMINISTRATION |
| hr@kmrl.gov.in | executive | HR | ✅
| legal@kmrl.gov.in | executive | LEGAL | ✅
| safety@kmrl.gov.in | executive | SAFETY | ✅
| maint.staff@kmrl.gov.in | staff | MAINTENANCE |
| ops.staff@kmrl.gov.in | staff | OPERATIONS |
| viewer@kmrl.gov.in | viewer | ADMINISTRATION |

⚠️ **Critical check:** Verify role = 'executive' (not 'officer')

### 3.3 Check Constraints Applied
Run:
```sql
SELECT conname, contype 
FROM pg_constraint 
WHERE conrelid = 'public.documents'::regclass 
AND conname = 'check_valid_category';
```

**Expected output:** 1 row with `check_valid_category` constraint

---

## Step 4: Update Environment Variables

### 4.1 Backend (.env file)
Location: `backend/.env`

Ensure these variables are set:
```bash
# Supabase (REQUIRED)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here

# ⚠️ NEVER expose SERVICE_ROLE_KEY to frontend!

# Google AI (REQUIRED for processing)
GEMINI_API_KEY=your_gemini_api_key

# AWS S3 (REQUIRED for file storage)
S3_ACCESS_KEY=your_aws_access_key
S3_SECRET_KEY=your_aws_secret_key
S3_BUCKET=datatrack-docs
S3_REGION=ap-south-1

# Optional: Google Cloud Vision (for OCR)
GOOGLE_APPLICATION_CREDENTIALS=path/to/service-account.json
GOOGLE_CLOUD_PROJECT=your-project-id

# Optional: Pinecone (for semantic search)
PINECONE_API_KEY=your_pinecone_api_key
PINECONE_ENVIRONMENT=your_pinecone_env
PINECONE_INDEX=datatrack-docs
```

### 4.2 Frontend (.env.local file)
Location: `frontend/.env.local`

Ensure these variables are set:
```bash
# Supabase (PUBLIC - safe for browser)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here

# ⚠️ NEVER add SERVICE_ROLE_KEY here!

# API Backend
NEXT_PUBLIC_API_URL=http://localhost:8001

# Feature flags
NEXT_PUBLIC_ENABLE_ANALYTICS=true
NEXT_PUBLIC_ENABLE_REAL_TIME=true
```

### 4.3 Verify Keys Work
Run backend test:
```bash
cd backend
python tests/test_supabase_connection.py
```

**Expected output:**
```
✅ Test 1 - Connection: SUCCESS
✅ Test 2 - Insert: SUCCESS
✅ Test 3 - Read: SUCCESS
✅ Test 4 - Update: SUCCESS
✅ Test 5 - Delete: SUCCESS
✅ Test 6 - Cleanup: SUCCESS
```

---

## Step 5: Run Smoke Tests

### 5.1 Execute Smoke Test SQL
File: `smoke-tests.sql`

Copy-paste into Supabase SQL Editor and run.

**Expected:** All tests pass (see smoke-tests.sql output section)

---

## Step 6: Test Demo Login

### 6.1 Start Frontend
```bash
cd frontend
npm run dev
```
Navigate to: http://localhost:8080

### 6.2 Login with Demo User
Credentials:
```
Email: admin@kmrl.gov.in
Password: Demo@123
```

**Expected:** Login succeeds, dashboard loads

### 6.3 Test Other Roles
Try logging in as:
- Executive: safety@kmrl.gov.in (password: Demo@123)
- Manager: engg.manager@kmrl.gov.in (password: Demo@123)
- Staff: ops.staff@kmrl.gov.in (password: Demo@123)

---

## Step 7: Code Updates (See Below)

After database rebuild, update backend/frontend code to use "executive" instead of "officer".

See section: **Code Changes Required**

---

## Troubleshooting

### Error: "relation already exists"
**Solution:** Script is idempotent - you can safely re-run it. If issues persist, drop all tables and re-run:
```sql
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;
GRANT ALL ON SCHEMA public TO postgres;
GRANT ALL ON SCHEMA public TO public;
```
Then re-run rebuild.sql

### Error: "permission denied"
**Solution:** Ensure you're using SERVICE_ROLE_KEY (not ANON_KEY) in backend .env

### Error: "auth.users does not exist"
**Solution:** Supabase auth schema is managed by Supabase. Ensure your project is not in a corrupted state. Try creating a new project if issue persists.

### Demo users not appearing
**Solution:** Check migration_history table:
```sql
SELECT version, applied_at FROM public.migration_history ORDER BY applied_at DESC;
```
Should see all migration versions including `004_add_new_users`

### RLS blocking queries
**Solution:** Use SERVICE_ROLE_KEY in backend (bypasses RLS). Frontend should use ANON_KEY (respects RLS).

---

## Success Criteria ✅

- [ ] All 18+ tables exist in public schema
- [ ] 10 demo users created with correct roles (3 executives, not officers)
- [ ] Category constraint enforces 8 valid categories
- [ ] Department validation trigger created
- [ ] Backend test_supabase_connection.py passes
- [ ] Frontend login works with demo user
- [ ] Smoke tests all pass

---

## Next Steps

1. Update backend code (see code-changes-required section)
2. Update frontend code (see code-changes-required section)
3. Test document upload with category validation
4. Test department assignment workflow
5. Run full integration tests
