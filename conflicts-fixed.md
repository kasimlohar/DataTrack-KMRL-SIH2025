# Conflicts Fixed - DataTrack Database Rebuild

## Summary
This document details all changes made to fix PRD ↔ Code conflicts during database rebuild.

---

## ✅ Conflict #1: Role Naming - "officer" → "executive"

### Problem
- **PRD Section 3.1** specifies role: "Executive"
- **Migrations** created role: "officer"
- **Impact**: UI displays might show "officer" instead of "Executive", confusing users

### Solution Applied
Renamed all instances of "officer" to "executive" throughout the database schema.

### Changes in `rebuild.sql`

**Line 182-184** - Users table comment:
```sql
-- ✅ Role values: admin, manager, executive, staff, viewer (was "officer")
```

**Lines 1095-1100** - Safety Officer user (demo user #4):
```sql
-- ✅ Safety Officer: officer → executive
UPDATE public.users SET
  name = 'Priya Nair', employee_id = 'KMRL-2020-0087',
  role = 'executive', department = 'SAFETY',
  ...
```

**Lines 1122-1127** - HR Officer user (demo user #8):
```sql
-- ✅ HR Officer: officer → executive
UPDATE public.users SET
  name = 'Anjali Menon', employee_id = 'KMRL-2019-0098',
  role = 'executive', department = 'HR',
  ...
```

**Lines 1129-1134** - Legal Advisor user (demo user #9):
```sql
-- ✅ Legal Advisor: officer → executive
UPDATE public.users SET
  name = 'Adv. Ramesh Pillai', employee_id = 'KMRL-2017-0012',
  role = 'executive', department = 'LEGAL',
  ...
```

**Lines 1152-1153** - Migration history entry:
```sql
('CONFLICT_FIX_1_executive_role', 'Renamed officer to executive', 'rebuild_v1'),
```

### Verification
Run after rebuild:
```sql
SELECT role, COUNT(*) as count 
FROM public.users 
GROUP BY role 
ORDER BY role;
```
Expected: No rows with role = 'officer', 3 users with role = 'executive'

---

## ✅ Conflict #2: Category Validation - CHECK Constraint

### Problem
- **PRD Section 3.4** defines 8 specific categories: Engineering, Maintenance, Safety, Financial, Regulatory, HR, Legal, Operational
- **Schema** had `documents.category` as free text with no validation
- **Impact**: Typos or invalid categories could break filters/routing

### Solution Applied
Added CHECK constraint to enforce valid category values.

### Changes in `rebuild.sql`

**Lines 68-70** - Comment in documents table:
```sql
category text, -- ✅ CONFLICT FIX #2: Will add CHECK constraint below
```

**Lines 113-123** - CHECK constraint definition:
```sql
-- ✅ CONFLICT FIX #2: Add category validation constraint
ALTER TABLE public.documents 
DROP CONSTRAINT IF EXISTS check_valid_category;

ALTER TABLE public.documents 
ADD CONSTRAINT check_valid_category 
CHECK (category IS NULL OR category IN (
  'Engineering', 
  'Maintenance', 
  'Safety', 
  'Financial', 
  'Regulatory', 
  'HR', 
  'Legal', 
  'Operational'
));
```

**Lines 1154** - Migration history entry:
```sql
('CONFLICT_FIX_2_category_constraint', 'Added category validation', 'rebuild_v1'),
```

### Verification
Run after rebuild:
```sql
-- This should succeed (valid category)
INSERT INTO public.documents (filename, category, status, created_by)
VALUES ('test.pdf', 'Safety', 'UPLOADING', (SELECT id FROM auth.users LIMIT 1));

-- This should FAIL (invalid category)
INSERT INTO public.documents (filename, category, status, created_by)
VALUES ('test2.pdf', 'InvalidCategory', 'UPLOADING', (SELECT id FROM auth.users LIMIT 1));
```
Expected: First insert succeeds, second fails with constraint violation

---

## ✅ Conflict #3: Department Validation - Trigger-based FK

### Problem
- **Schema** had `documents.department` as free text
- **Expected behavior**: Department should reference valid departments from `users.department` where `status='active'`
- **Impact**: Documents could be assigned to non-existent departments

### Solution Applied
Created trigger function to validate department exists in active users before insert/update.

### Changes in `rebuild.sql`

**Lines 89** - Comment in documents table:
```sql
department text, -- ✅ CONFLICT FIX #3: Will add validation trigger below
```

**Lines 604-631** - Department validation trigger:
```sql
-- ✅ CONFLICT FIX #3: Department validation trigger
CREATE OR REPLACE FUNCTION validate_document_department()
RETURNS TRIGGER AS $$
DECLARE
  dept_exists boolean;
BEGIN
  -- Only validate if department is not null
  IF NEW.department IS NOT NULL THEN
    -- Check if department exists in active users
    SELECT EXISTS(
      SELECT 1 FROM public.users 
      WHERE department = NEW.department 
      AND status = 'active'
    ) INTO dept_exists;
    
    -- If department doesn't exist, set to NULL and log warning
    IF NOT dept_exists THEN
      RAISE WARNING 'Department % does not exist in active users. Setting to NULL.', NEW.department;
      NEW.department := NULL;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_validate_document_department ON public.documents;
CREATE TRIGGER trigger_validate_document_department
  BEFORE INSERT OR UPDATE ON public.documents
  FOR EACH ROW
  EXECUTE FUNCTION validate_document_department();
```

**Lines 1155** - Migration history entry:
```sql
('CONFLICT_FIX_3_department_validation', 'Added department validation trigger', 'rebuild_v1'),
```

### Verification
Run after rebuild:
```sql
-- This should succeed (department exists in users table)
INSERT INTO public.documents (filename, department, status, created_by)
VALUES ('test.pdf', 'ENGINEERING', 'UPLOADING', (SELECT id FROM auth.users LIMIT 1));

-- This should warn and set department to NULL (invalid department)
INSERT INTO public.documents (filename, department, status, created_by)
VALUES ('test2.pdf', 'NONEXISTENT_DEPT', 'UPLOADING', (SELECT id FROM auth.users LIMIT 1));

-- Verify second document has NULL department
SELECT filename, department FROM public.documents WHERE filename = 'test2.pdf';
```
Expected: Warning logged for second insert, department set to NULL

---

## Additional Fixes Applied

### 1. Migration Ordering Conflict Resolution
- **Issue**: Two migrations named `004_*` (collision)
- **Fix**: Merged both into single rebuild script with proper ordering

### 2. RLS Recursion Fix
- **Issue**: Users table RLS policies caused infinite recursion
- **Fix**: Applied simplified policies from `006_fix_users_rls_recursion.sql` (lines 918-976)

### 3. Idempotent SQL
- All `CREATE TABLE` use `IF NOT EXISTS`
- All `DROP POLICY/TRIGGER/FUNCTION` use `IF EXISTS`
- All `INSERT` seed data use `ON CONFLICT DO NOTHING`
- Ensures script can be re-run safely

---

## Code Changes Required (User Action)

See separate section below for backend/frontend code changes needed.
