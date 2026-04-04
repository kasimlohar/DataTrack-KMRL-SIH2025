-- =====================================================================
-- SMOKE TESTS - DataTrack Database Verification
-- =====================================================================
-- Purpose: Verify database rebuild was successful
-- Run these queries in Supabase SQL Editor after running rebuild.sql
-- All tests should return expected results (documented below each query)
-- =====================================================================

-- =====================================================================
-- TEST 1: Verify All Tables Exist
-- =====================================================================
SELECT 
  'TEST 1: Table Count' as test_name,
  COUNT(*) as table_count,
  CASE 
    WHEN COUNT(*) >= 18 THEN '✅ PASS'
    ELSE '❌ FAIL - Expected 18+ tables'
  END as status
FROM information_schema.tables 
WHERE table_schema = 'public'
AND table_type = 'BASE TABLE';

-- Expected: table_count >= 18, status = '✅ PASS'

-- =====================================================================
-- TEST 2: Verify Core Tables Exist
-- =====================================================================
SELECT 
  'TEST 2: Core Tables' as test_name,
  CASE 
    WHEN COUNT(*) = 7 THEN '✅ PASS - All core tables exist'
    ELSE '❌ FAIL - Missing tables: ' || STRING_AGG(missing_table, ', ')
  END as status
FROM (
  SELECT unnest(ARRAY[
    'documents', 'users', 'notifications', 'embeddings', 
    'entities', 'migration_history', 'workflow_thresholds'
  ]) as required_table
) required
LEFT JOIN information_schema.tables t 
  ON t.table_name = required.required_table 
  AND t.table_schema = 'public'
WHERE t.table_name IS NULL;

-- Expected: status = '✅ PASS - All core tables exist'

-- =====================================================================
-- TEST 3: Verify Demo Users Created
-- =====================================================================
SELECT 
  'TEST 3: Demo Users' as test_name,
  COUNT(*) as user_count,
  CASE 
    WHEN COUNT(*) >= 10 THEN '✅ PASS'
    ELSE '❌ FAIL - Expected 10 demo users'
  END as status
FROM public.users
WHERE email LIKE '%@kmrl.gov.in';

-- Expected: user_count = 10, status = '✅ PASS'

-- =====================================================================
-- TEST 4: Verify Role Conflict Fix (officer → executive)
-- =====================================================================
SELECT 
  'TEST 4: Executive Role Fix' as test_name,
  COUNT(*) as executive_count,
  CASE 
    WHEN COUNT(*) = 3 THEN '✅ PASS - 3 executive users found'
    WHEN COUNT(*) = 0 THEN '❌ FAIL - No executive users (still using "officer"?)'
    ELSE '⚠️  WARNING - Expected 3 executives, found ' || COUNT(*)
  END as status
FROM public.users
WHERE role = 'executive';

-- Expected: executive_count = 3, status = '✅ PASS'

-- =====================================================================
-- TEST 5: Verify No "officer" Role Remains
-- =====================================================================
SELECT 
  'TEST 5: No Officer Role' as test_name,
  COUNT(*) as officer_count,
  CASE 
    WHEN COUNT(*) = 0 THEN '✅ PASS - No officer roles found'
    ELSE '❌ FAIL - Found ' || COUNT(*) || ' users with role=officer (should be executive)'
  END as status
FROM public.users
WHERE role = 'officer';

-- Expected: officer_count = 0, status = '✅ PASS'

-- =====================================================================
-- TEST 6: Verify Category Constraint Exists
-- =====================================================================
SELECT 
  'TEST 6: Category Constraint' as test_name,
  COUNT(*) as constraint_count,
  CASE 
    WHEN COUNT(*) = 1 THEN '✅ PASS - check_valid_category constraint exists'
    ELSE '❌ FAIL - Category constraint not found'
  END as status
FROM pg_constraint 
WHERE conrelid = 'public.documents'::regclass 
AND conname = 'check_valid_category';

-- Expected: constraint_count = 1, status = '✅ PASS'

-- =====================================================================
-- TEST 7: Test Category Constraint (Valid Category)
-- =====================================================================
-- This test inserts a document with valid category, then deletes it
DO $$
DECLARE
  test_user_id uuid;
  test_doc_id uuid;
BEGIN
  -- Get a test user
  SELECT id INTO test_user_id FROM auth.users LIMIT 1;
  
  -- Try inserting with valid category
  INSERT INTO public.documents (filename, category, status, created_by)
  VALUES ('smoke_test_valid.pdf', 'Safety', 'UPLOADING', test_user_id)
  RETURNING id INTO test_doc_id;
  
  -- Clean up
  DELETE FROM public.documents WHERE id = test_doc_id;
  
  RAISE NOTICE 'TEST 7: ✅ PASS - Valid category accepted';
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'TEST 7: ❌ FAIL - Error: %', SQLERRM;
END $$;

-- Expected: NOTICE: TEST 7: ✅ PASS - Valid category accepted

-- =====================================================================
-- TEST 8: Test Category Constraint (Invalid Category)
-- =====================================================================
-- This test attempts to insert invalid category (should fail)
DO $$
DECLARE
  test_user_id uuid;
BEGIN
  SELECT id INTO test_user_id FROM auth.users LIMIT 1;
  
  -- Try inserting with INVALID category (should fail)
  INSERT INTO public.documents (filename, category, status, created_by)
  VALUES ('smoke_test_invalid.pdf', 'InvalidCategory', 'UPLOADING', test_user_id);
  
  RAISE NOTICE 'TEST 8: ❌ FAIL - Invalid category was accepted (constraint not working)';
EXCEPTION
  WHEN check_violation THEN
    RAISE NOTICE 'TEST 8: ✅ PASS - Invalid category rejected (constraint working)';
  WHEN OTHERS THEN
    RAISE NOTICE 'TEST 8: ⚠️  WARNING - Unexpected error: %', SQLERRM;
END $$;

-- Expected: NOTICE: TEST 8: ✅ PASS - Invalid category rejected

-- =====================================================================
-- TEST 9: Verify Department Validation Trigger Exists
-- =====================================================================
SELECT 
  'TEST 9: Department Trigger' as test_name,
  COUNT(*) as trigger_count,
  CASE 
    WHEN COUNT(*) = 1 THEN '✅ PASS - Department validation trigger exists'
    ELSE '❌ FAIL - Department validation trigger not found'
  END as status
FROM pg_trigger 
WHERE tgname = 'trigger_validate_document_department';

-- Expected: trigger_count = 1, status = '✅ PASS'

-- =====================================================================
-- TEST 10: Test Department Validation (Valid Department)
-- =====================================================================
DO $$
DECLARE
  test_user_id uuid;
  test_doc_id uuid;
  inserted_dept text;
BEGIN
  SELECT id INTO test_user_id FROM auth.users LIMIT 1;
  
  -- Insert with valid department
  INSERT INTO public.documents (filename, department, status, created_by)
  VALUES ('smoke_test_dept_valid.pdf', 'ENGINEERING', 'UPLOADING', test_user_id)
  RETURNING id, department INTO test_doc_id, inserted_dept;
  
  -- Verify department was kept
  IF inserted_dept = 'ENGINEERING' THEN
    RAISE NOTICE 'TEST 10: ✅ PASS - Valid department kept';
  ELSE
    RAISE NOTICE 'TEST 10: ❌ FAIL - Department was changed to: %', inserted_dept;
  END IF;
  
  -- Clean up
  DELETE FROM public.documents WHERE id = test_doc_id;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'TEST 10: ❌ FAIL - Error: %', SQLERRM;
END $$;

-- Expected: NOTICE: TEST 10: ✅ PASS - Valid department kept

-- =====================================================================
-- TEST 11: Test Department Validation (Invalid Department)
-- =====================================================================
DO $$
DECLARE
  test_user_id uuid;
  test_doc_id uuid;
  inserted_dept text;
BEGIN
  SELECT id INTO test_user_id FROM auth.users LIMIT 1;
  
  -- Insert with INVALID department (should be set to NULL by trigger)
  INSERT INTO public.documents (filename, department, status, created_by)
  VALUES ('smoke_test_dept_invalid.pdf', 'NONEXISTENT_DEPT', 'UPLOADING', test_user_id)
  RETURNING id, department INTO test_doc_id, inserted_dept;
  
  -- Verify department was set to NULL
  IF inserted_dept IS NULL THEN
    RAISE NOTICE 'TEST 11: ✅ PASS - Invalid department set to NULL';
  ELSE
    RAISE NOTICE 'TEST 11: ❌ FAIL - Invalid department was kept: %', inserted_dept;
  END IF;
  
  -- Clean up
  DELETE FROM public.documents WHERE id = test_doc_id;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'TEST 11: ❌ FAIL - Error: %', SQLERRM;
END $$;

-- Expected: NOTICE: TEST 11: ✅ PASS - Invalid department set to NULL
-- Expected: WARNING: Department NONEXISTENT_DEPT does not exist in active users...

-- =====================================================================
-- TEST 12: Verify RLS Policies Exist
-- =====================================================================
SELECT 
  'TEST 12: RLS Policies' as test_name,
  COUNT(*) as policy_count,
  CASE 
    WHEN COUNT(*) >= 15 THEN '✅ PASS - RLS policies configured'
    ELSE '❌ FAIL - Expected 15+ RLS policies'
  END as status
FROM pg_policies
WHERE schemaname = 'public';

-- Expected: policy_count >= 15, status = '✅ PASS'

-- =====================================================================
-- TEST 13: Verify Indexes Created
-- =====================================================================
SELECT 
  'TEST 13: Performance Indexes' as test_name,
  COUNT(*) as index_count,
  CASE 
    WHEN COUNT(*) >= 40 THEN '✅ PASS - Performance indexes created'
    ELSE '⚠️  WARNING - Expected 40+ indexes, found ' || COUNT(*)
  END as status
FROM pg_indexes
WHERE schemaname = 'public'
AND tablename IN ('documents', 'users', 'notifications', 'entities', 'embeddings');

-- Expected: index_count >= 40, status = '✅ PASS'

-- =====================================================================
-- TEST 14: Verify Workflow Thresholds Seeded
-- =====================================================================
SELECT 
  'TEST 14: Workflow Thresholds' as test_name,
  COUNT(*) as threshold_count,
  CASE 
    WHEN COUNT(*) >= 10 THEN '✅ PASS - Workflow thresholds seeded'
    ELSE '❌ FAIL - Expected 10+ workflow thresholds'
  END as status
FROM public.workflow_thresholds;

-- Expected: threshold_count >= 10, status = '✅ PASS'

-- =====================================================================
-- TEST 15: Verify Migration History
-- =====================================================================
SELECT 
  'TEST 15: Migration History' as test_name,
  COUNT(*) as migration_count,
  CASE 
    WHEN COUNT(*) >= 11 THEN '✅ PASS - All migrations recorded'
    ELSE '❌ FAIL - Expected 11+ migration records'
  END as status
FROM public.migration_history;

-- Expected: migration_count >= 11, status = '✅ PASS'

-- =====================================================================
-- TEST 16: Verify Conflict Fix Migrations Recorded
-- =====================================================================
SELECT 
  'TEST 16: Conflict Fixes Recorded' as test_name,
  CASE 
    WHEN COUNT(*) = 3 THEN '✅ PASS - All 3 conflict fixes recorded'
    ELSE '❌ FAIL - Expected 3 conflict fix entries, found ' || COUNT(*)
  END as status
FROM public.migration_history
WHERE version LIKE 'CONFLICT_FIX%';

-- Expected: status = '✅ PASS - All 3 conflict fixes recorded'

-- =====================================================================
-- TEST 17: Verify User Roles Distribution
-- =====================================================================
SELECT 
  'TEST 17: Role Distribution' as test_name,
  json_object_agg(role, count) as role_counts,
  CASE 
    WHEN 
      MAX(CASE WHEN role = 'admin' THEN count END) = 1 AND
      MAX(CASE WHEN role = 'manager' THEN count END) = 3 AND
      MAX(CASE WHEN role = 'executive' THEN count END) = 3 AND
      MAX(CASE WHEN role = 'staff' THEN count END) = 2 AND
      MAX(CASE WHEN role = 'viewer' THEN count END) = 1
    THEN '✅ PASS - Correct role distribution'
    ELSE '⚠️  WARNING - Unexpected role distribution'
  END as status
FROM (
  SELECT role, COUNT(*) as count
  FROM public.users
  WHERE email LIKE '%@kmrl.gov.in'
  GROUP BY role
) role_counts;

-- Expected: role_counts = {"admin":1, "manager":3, "executive":3, "staff":2, "viewer":1}
-- Expected: status = '✅ PASS - Correct role distribution'

-- =====================================================================
-- TEST 18: Verify Departments Populated
-- =====================================================================
SELECT 
  'TEST 18: Department Coverage' as test_name,
  COUNT(DISTINCT department) as dept_count,
  CASE 
    WHEN COUNT(DISTINCT department) >= 8 THEN '✅ PASS - All departments covered'
    ELSE '⚠️  WARNING - Expected 9 departments, found ' || COUNT(DISTINCT department)
  END as status
FROM public.users
WHERE status = 'active';

-- Expected: dept_count = 9, status = '✅ PASS'

-- =====================================================================
-- SUMMARY: All Tests
-- =====================================================================
SELECT 
  '========== SMOKE TEST SUMMARY ==========' as summary,
  '' as blank_line;

SELECT 
  'Total Tables:' as metric,
  COUNT(*)::text as value
FROM information_schema.tables 
WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
UNION ALL
SELECT 
  'Demo Users:',
  COUNT(*)::text
FROM public.users WHERE email LIKE '%@kmrl.gov.in'
UNION ALL
SELECT 
  'Executive Users:',
  COUNT(*)::text
FROM public.users WHERE role = 'executive'
UNION ALL
SELECT 
  'Officer Users (should be 0):',
  COUNT(*)::text
FROM public.users WHERE role = 'officer'
UNION ALL
SELECT 
  'RLS Policies:',
  COUNT(*)::text
FROM pg_policies WHERE schemaname = 'public'
UNION ALL
SELECT 
  'Performance Indexes:',
  COUNT(*)::text
FROM pg_indexes WHERE schemaname = 'public'
UNION ALL
SELECT 
  'Migrations Applied:',
  COUNT(*)::text
FROM public.migration_history
UNION ALL
SELECT 
  'Conflict Fixes:',
  COUNT(*)::text
FROM public.migration_history WHERE version LIKE 'CONFLICT_FIX%';

-- =====================================================================
-- FINAL VERDICT
-- =====================================================================
SELECT 
  '========================================' as final_verdict,
  '' as blank;

SELECT 
  CASE 
    WHEN 
      (SELECT COUNT(*) FROM public.users WHERE role = 'executive') = 3 AND
      (SELECT COUNT(*) FROM public.users WHERE role = 'officer') = 0 AND
      (SELECT COUNT(*) FROM pg_constraint WHERE conname = 'check_valid_category') = 1 AND
      (SELECT COUNT(*) FROM pg_trigger WHERE tgname = 'trigger_validate_document_department') = 1 AND
      (SELECT COUNT(*) FROM public.migration_history WHERE version LIKE 'CONFLICT_FIX%') = 3
    THEN '🎉 ALL SMOKE TESTS PASSED! 🎉'
    ELSE '⚠️  SOME TESTS FAILED - Review output above'
  END as result;

-- Expected: result = '🎉 ALL SMOKE TESTS PASSED! 🎉'
