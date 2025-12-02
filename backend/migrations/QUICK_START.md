# 🚀 DATABASE SETUP - QUICK START GUIDE

## ⚡ Run These Migrations NOW (In Order)

### **Step 1: Open Supabase SQL Editor**
1. Go to: https://supabase.com/dashboard/project/shysrabubahrrosznqrv
2. Click **SQL Editor** in left sidebar
3. Click **New Query**

---

### **Step 2: Run Migrations (Copy & Paste Each)**

#### **Migration 1: Create migration_history table**
```bash
File: backend/migrations/000_create_migration_history.sql
```
Copy all contents and **Run**

#### **Migration 2: Create core tables**
```bash
File: backend/migrations/001_initial_schema.sql
```
Copy all contents and **Run**

#### **Migration 3: Add content_type column**
```bash
File: backend/migrations/002_add_content_type_column.sql
```
Copy all contents and **Run**

#### **Migration 4: Add upload columns**
```bash
File: backend/migrations/004_add_document_upload_columns.sql
```
Copy all contents and **Run**

#### **Migration 5: Create profiles table** ⭐ **NEW - CRITICAL**
```bash
File: backend/migrations/005_create_profiles_table.sql
```
Copy all contents and **Run**

---

### **Step 3: Verify Migrations**

Run this query in Supabase SQL Editor:

```sql
-- Check all migrations ran
SELECT version, description, applied_at
FROM public.migration_history
ORDER BY applied_at;

-- Should show 5 rows:
-- 000_create_migration_history
-- 001_initial_schema
-- 002_add_content_type_column
-- 004_add_document_upload_columns
-- 005_create_profiles_table
```

---

### **Step 4: Verify Tables Exist**

```sql
-- Check all tables created
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN (
    'migration_history',
    'profiles',
    'documents',
    'document_versions',
    'entities',
    'embeddings',
    'permissions',
    'file_hashes'
  )
ORDER BY table_name;

-- Should return 8 rows
```

---

### **Step 5: Create Test User (Optional)**

```sql
-- Insert a test profile (after you create a user via Supabase Auth Dashboard)
-- OR just signup via frontend and profile will auto-create
```

---

## ✅ After Migrations Complete

### **Test Backend Connection**

```bash
cd backend
python src/test/test_config.py
```

**Expected Output:**
```
✅ .env file found!
✅ SUPABASE_URL: https://...
✅ SUPABASE_ANON_KEY: eyJ...
✅ SUPABASE_SERVICE_ROLE_KEY: eyJ...
✅ GEMINI_API_KEY: AIza...
✅ Supabase connection successful!
✅ Can query database tables
✅ Table 'profiles' exists
✅ Table 'documents' exists
✅ Table 'notifications' exists (if created)
✅ All configuration checks passed!
```

---

## 🎯 Start Backend Server

```bash
cd backend
uvicorn src.main:app --reload --host 0.0.0.0 --port 8001
```

Visit: http://localhost:8001/docs

---

## 🔧 Troubleshooting

### **Error: "relation profiles already exists"**
✅ **Safe to ignore** - Table already created

### **Error: "migration_history does not exist"**
❌ Run **000_create_migration_history.sql** first

### **Error: "auth.users does not exist"**
✅ **Normal** - Supabase Auth creates this automatically

### **Error: "permission denied"**
❌ Make sure you're logged into Supabase Dashboard (has admin access)

---

## 📊 What Each Migration Does

| Migration | Purpose | Tables Created |
|-----------|---------|----------------|
| 000 | Migration tracking | `migration_history` |
| 001 | Core schema | `documents`, `document_versions`, `entities`, `embeddings`, `permissions`, `file_hashes` |
| 002 | Content type support | Adds column to `documents` |
| 004 | Upload flow support | Adds columns to `documents` |
| 005 | User profiles | `profiles` (syncs with `auth.users`) |

---

## ⚡ Total Time: ~5 minutes

1. Run 5 SQL files (2 min)
2. Verify tables (1 min)
3. Test backend (2 min)

---

## 🎯 Next: Test Document Upload Flow

After migrations complete:

1. ✅ Start backend
2. ✅ Test `/health` endpoint
3. ✅ Test document upload via Swagger UI (http://localhost:8001/docs)
4. ✅ Verify document appears in Supabase `documents` table

**You're ready to go!** 🚀
