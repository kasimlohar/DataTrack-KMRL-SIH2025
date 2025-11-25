# Database Setup Guide - DataTrack KMRL

## Problem
The S3 migration failed because the base `document` table doesn't exist yet.

## Solution - Manual Setup (Recommended)

### Step 1: Apply Base Schema

1. **Open Supabase Dashboard**
   - Go to https://supabase.com/dashboard
   - Select your DataTrack project

2. **Open SQL Editor**
   - Click "SQL Editor" in the left sidebar
   - Click "New Query"

3. **Copy and Run Base Schema**
   - Open: `server/db/migrations/001_init.sql`
   - Copy the ENTIRE file contents
   - Paste into Supabase SQL Editor
   - Click "Run" (or press Ctrl+Enter)

   **Expected result**:
   ```
   Success. No rows returned
   ```

   This creates:
   - ✅ ENUMs (user_role, department_type, document_category, etc.)
   - ✅ Tables (user, document, document_content, notification, etc.)
   - ✅ Indexes and constraints
   - ✅ RLS policies
   - ✅ Triggers and functions

4. **Verify Tables Created**
   - Go to "Database" → "Tables"
   - You should see: `user`, `document`, `document_content`, `notification`, etc.

---

### Step 2: Apply S3 Migration

1. **Open New SQL Query** in Supabase SQL Editor

2. **Copy and Run S3 Migration**
   - Open: `server/migrations/add-s3-fields.sql`
   - Copy the ENTIRE file contents
   - Paste into Supabase SQL Editor
   - Click "Run"

   **Expected result**:
   ```
   Success. No rows returned
   NOTICE: Migration completed successfully: S3 storage fields added
   ```

   This adds:
   - ✅ storage_provider column (s3/supabase)
   - ✅ storage_path column (S3 key)
   - ✅ url_expires_at column (presigned URL expiry)
   - ✅ needs_review column (low confidence flag)
   - ✅ alternative_categories column (AI suggestions)
   - ✅ processing_metrics column (timing data)
   - ✅ Indexes for performance

3. **Verify S3 Fields Added**
   ```sql
   SELECT column_name, data_type
   FROM information_schema.columns
   WHERE table_name = 'document'
   AND column_name IN ('storage_provider', 'storage_path', 'url_expires_at');
   ```

   Should return 3 rows.

---

## Verification Checklist

After running both migrations, verify everything is set up:

```sql
-- 1. Check tables exist
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_type = 'BASE TABLE'
ORDER BY table_name;

-- Expected tables:
-- analytics_cache, document, document_access, document_comment,
-- document_compliance, document_content, document_entities,
-- document_version, notification, processing_job, processing_logs,
-- user, user_activity

-- 2. Check document table structure
\d document

-- Should show columns including:
-- - id, title, original_filename, file_path, file_size
-- - category, priority_score, department
-- - storage_provider, storage_path, url_expires_at (NEW!)
-- - created_by, created_at, updated_at

-- 3. Check indexes
SELECT indexname
FROM pg_indexes
WHERE tablename = 'document'
ORDER BY indexname;

-- Should include:
-- - idx_document_storage_path (NEW!)
-- - idx_document_storage_provider (NEW!)
-- - idx_document_url_expires (NEW!)
```

---

## What Each Migration Does

### Base Schema (001_init.sql)
- **Creates**: 11 tables, 7 ENUMs, 30+ indexes, RLS policies, triggers
- **Tables**: user, document, document_content, document_version, document_compliance, document_comment, notification, user_activity, document_access, processing_job, analytics_cache
- **Features**: Full-text search, audit logging, version control, compliance tracking
- **Size**: ~830 lines

### S3 Migration (add-s3-fields.sql)
- **Adds**: 6 new columns to document table
- **Columns**: storage_provider, storage_path, url_expires_at, needs_review, alternative_categories, processing_metrics
- **Indexes**: 4 new indexes for S3-related queries
- **Tables**: document_entities, processing_logs (additional tracking)
- **Size**: ~115 lines

---

## Common Issues

### Issue 1: "relation already exists"
**Cause**: You already ran part of the migration before.

**Solution**:
```sql
-- Check what exists
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public';

-- If document table exists but missing S3 fields, just run Step 2
-- If starting fresh, drop everything first:
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;
GRANT ALL ON SCHEMA public TO postgres;
GRANT ALL ON SCHEMA public TO public;
-- Then run Step 1 and 2
```

### Issue 2: "type already exists"
**Cause**: ENUMs already created.

**Solution**: Comment out the ENUM creation section (lines 7-58) in 001_init.sql, or add `IF NOT EXISTS`:
```sql
CREATE TYPE user_role IF NOT EXISTS AS ENUM (...);
```

### Issue 3: Permission denied
**Cause**: Using wrong Supabase key.

**Solution**: Use the **service_role** key (NOT anon key) from Supabase Dashboard → Settings → API.

---

## After Setup - Test Document Upload

Once both migrations are complete, test the full flow:

```bash
# 1. Start backend
cd server
npm run dev

# 2. Upload a test document
curl -X POST http://localhost:8000/api/documents/upload \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "file=@test.pdf" \
  -F "title=Test Document" \
  -F "category=ENGINEERING"

# 3. Verify in database
# Go to Supabase Dashboard → Database → Table Editor → document
# Should see new row with:
# - storage_provider: "s3"
# - storage_path: "documents/2025/11/xxx-test.pdf"
# - url_expires_at: timestamp (24 hours from now)
# - file_url: presigned S3 URL

# 4. Verify in S3
# Go to AWS S3 Console → datatrack-kmrl-docs bucket
# Should see file in: documents/2025/11/
```

---

## Quick Commands

```bash
# Check if base schema is applied
npx tsx -e "
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
const { data } = await supabase.from('document').select('id').limit(1);
console.log(data ? '✅ Base schema exists' : '❌ Base schema missing');
"

# Check if S3 fields exist
npx tsx -e "
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
const { data } = await supabase.from('document').select('storage_provider').limit(1);
console.log(data ? '✅ S3 fields exist' : '❌ S3 migration pending');
"
```

---

## Summary

**Current State**: No database tables exist yet

**Action Required**:
1. ✅ Run `001_init.sql` in Supabase SQL Editor (creates base schema)
2. ✅ Run `add-s3-fields.sql` in Supabase SQL Editor (adds S3 support)
3. ✅ Test document upload via API

**Files to Run** (in order):
1. `server/db/migrations/001_init.sql` (base)
2. `server/migrations/add-s3-fields.sql` (S3)

**Total Time**: ~2 minutes to copy-paste and run both migrations

---

Need help? Check the error messages in Supabase SQL Editor - they'll show exactly which line failed and why.
