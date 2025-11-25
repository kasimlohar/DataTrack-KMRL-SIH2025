# ✅ Database Setup - Final Instructions

## Current Situation
- ❌ **Base schema**: Not created (document table doesn't exist)
- ❌ **S3 migration**: Cannot run (requires base schema first)
- ✅ **S3 service**: Working perfectly (all 9 tests passed)
- ✅ **AWS S3 bucket**: Created and configured (datatrack-kmrl-docs)

## What You Need to Do

### 📋 Quick Steps (5 minutes)

1. **Open Supabase Dashboard SQL Editor**
   - Go to: https://supabase.com/dashboard
   - Select your project
   - Click "SQL Editor" → "New Query"

2. **Run Base Schema** (copy-paste entire file)
   ```
   File: server/db/migrations/001_init.sql
   ```
   - This creates 11 tables, ENUMs, indexes, RLS policies
   - Expected: "Success. No rows returned"

3. **Run S3 Migration** (copy-paste entire file)
   ```
   File: server/migrations/add-s3-fields.sql
   ```
   - This adds S3 fields to document table
   - Expected: "NOTICE: Migration completed successfully"

4. **Verify Setup** (run this query)
   ```sql
   SELECT column_name, data_type
   FROM information_schema.columns
   WHERE table_name = 'document'
   AND column_name IN ('storage_provider', 'storage_path', 'url_expires_at');
   ```
   - Expected: 3 rows returned

### 🧪 Test Document Upload

After migrations complete:

```bash
# Start backend
cd server
npm run dev

# Upload a document (from another terminal)
curl -X POST http://localhost:8000/api/documents/upload \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "file=@test.pdf" \
  -F "title=S3 Integration Test" \
  -F "category=ENGINEERING"

# Expected response:
{
  "success": true,
  "data": {
    "id": "xxx",
    "title": "S3 Integration Test",
    "storage_provider": "s3",
    "storage_path": "documents/2025/11/xxx-test.pdf",
    "file_url": "https://datatrack-kmrl-docs.s3.ap-south-1.amazonaws.com/...",
    "url_expires_at": "2025-11-26T..."
  }
}
```

## 📁 Migration Files

### 1. Base Schema (001_init.sql)
**Location**: `server/db/migrations/001_init.sql`

**Creates**:
- 7 ENUMs (user_role, department_type, document_category, etc.)
- 11 tables (user, document, document_content, notification, etc.)
- 30+ indexes for performance
- RLS policies for security
- Triggers for updated_at timestamps
- Full-text search support
- Version control system
- Compliance tracking
- Activity audit logs

**Key columns in document table**:
```
id, title, original_filename, file_path, file_size, mime_type,
file_hash, category, subcategory, classification_confidence,
priority_score, urgency_level, department, processing_status,
compliance_required, visibility, tags, created_by, created_at
```

### 2. S3 Migration (add-s3-fields.sql)
**Location**: `server/migrations/add-s3-fields.sql`

**Adds to document table**:
- `storage_provider` TEXT - "s3" or "supabase"
- `storage_path` TEXT - S3 object key (e.g., "documents/2025/11/xxx-file.pdf")
- `url_expires_at` TIMESTAMPTZ - Presigned URL expiration
- `needs_review` BOOLEAN - Low confidence documents
- `alternative_categories` JSONB - AI category suggestions
- `processing_metrics` JSONB - Processing timing/stats

**Creates additional tables**:
- `document_entities` - Extracted entities (dates, amounts, locations)
- `processing_logs` - Audit trail for AI pipeline stages

**Adds indexes**:
- idx_document_storage_path (for S3 key lookups)
- idx_document_storage_provider (for filtering by provider)
- idx_document_url_expires (for finding expired URLs)
- idx_document_needs_review (for review queue)

## 🔍 Verification Checklist

After running both migrations:

```sql
-- ✅ Check all tables exist (should return 13 tables)
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_type = 'BASE TABLE'
ORDER BY table_name;

-- ✅ Check document table structure
\d document

-- ✅ Check S3 fields exist
SELECT * FROM document LIMIT 0;
-- Should show storage_provider, storage_path, url_expires_at columns

-- ✅ Check indexes created
SELECT indexname
FROM pg_indexes
WHERE tablename = 'document'
ORDER BY indexname;
```

## 🐛 Troubleshooting

### Error: "relation already exists"
**Solution**: Tables partially created. Either:
- Skip base schema, run only S3 migration
- OR drop schema and start fresh:
  ```sql
  DROP SCHEMA public CASCADE;
  CREATE SCHEMA public;
  ```

### Error: "column already exists"
**Solution**: S3 fields already added. Safe to ignore or comment out those ALTER TABLE statements.

### Error: "permission denied"
**Solution**: Use **service_role** key in SUPABASE_SERVICE_KEY, not anon key.

## 📊 Database Schema Overview

```
┌─────────────────┐
│      user       │ ← Users, roles, departments
└────────┬────────┘
         │
         │ created_by
         ▼
┌─────────────────┐
│    document     │ ← Main documents table
│                 │   (NOW WITH S3 FIELDS!)
│  storage_provider
│  storage_path   │ ← S3 object key
│  url_expires_at │ ← Presigned URL expiry
└────────┬────────┘
         │
         ├─────────────────────┐
         │                     │
         ▼                     ▼
┌─────────────────┐   ┌──────────────────┐
│document_content │   │document_entities │
│ (OCR results)   │   │ (extracted data) │
└─────────────────┘   └──────────────────┘
         │
         ▼
┌─────────────────┐
│ processing_logs │ ← Audit trail
└─────────────────┘
```

## 📝 After Setup

Once database is ready:

1. ✅ **Test S3 upload** - Upload a document, verify it goes to S3
2. ✅ **Check presigned URLs** - Verify URLs expire after 24 hours
3. ✅ **Test OCR pipeline** - Upload PDF, check extracted_text in document_content
4. ✅ **Test classification** - Verify category and priority_score set by AI
5. ✅ **Test routing** - Check notifications sent to correct departments
6. ✅ **Frontend integration** - Connect upload UI to API

## 🎯 Success Criteria

You'll know everything is working when:

1. ✅ Document table has 35+ columns (including S3 fields)
2. ✅ Upload returns presigned S3 URL
3. ✅ File appears in S3 bucket under documents/YYYY/MM/
4. ✅ Database shows storage_provider="s3"
5. ✅ URL expires after 24 hours (url_expires_at timestamp)

## 🚀 Next Steps

After database setup complete:

1. **Test full upload flow** (with real documents)
2. **Test AI pipeline** (OCR → Classification → Extraction → Priority)
3. **Test notifications** (routing to departments)
4. **Integrate frontend** (connect upload UI)
5. **Add demo data** (for presentation)

---

**Need Help?**

Check `server/DATABASE_SETUP.md` for detailed troubleshooting guide.

**Current Status**:
- S3 Integration: ✅ COMPLETE (9/9 tests passing)
- Database Schema: ⏳ PENDING (waiting for migrations)
- API Testing: ⏳ BLOCKED (needs database)

**Estimated Time**: 5 minutes to run migrations + 2 minutes to test upload = **7 minutes total**
