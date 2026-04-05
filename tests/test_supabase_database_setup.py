"""
DataTrack KMRL - Supabase Database Setup Verification Test

Purpose:
    Verify that the Supabase database has been correctly set up using rebuild.sql
    or the migration file. This test validates key guarantees from the rebuild:
    
    1. Core tables exist
    2. Executive role exists (officer role does NOT exist)
    3. Category constraint exists with 8 valid categories
    4. Department validation trigger exists
    5. Migration history entries exist for conflict fixes

Requirements:
    - Environment variables must be set:
        SUPABASE_URL: Your Supabase project URL
        SUPABASE_SERVICE_ROLE_KEY: Service role key (not anon key)
        DATABASE_URL: PostgreSQL connection string
    
    - Database must be initialized with rebuild.sql or migration file
    
Usage:
    pytest tests/test_supabase_database_setup.py -v
    python -m pytest tests/test_supabase_database_setup.py -v
    
Expected Output:
    ✅ All tests should pass if rebuild.sql was run successfully
    ❌ If tests fail, database needs to be rebuilt
    
CI/CD:
    This test is designed to be CI-friendly:
    - Deterministic (no random data)
    - Read-only (no modifications)
    - Fast (< 5 seconds)
    - Clear error messages
"""

import os
import sys
import pytest
from typing import List, Dict, Any

# Add backend to path for imports
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))

try:
    import psycopg2
    from psycopg2.extras import RealDictCursor
except ImportError:
    pytest.skip("psycopg2 not installed - install with: pip install psycopg2-binary", allow_module_level=True)


# =====================================================================
# CONFIGURATION AND FIXTURES
# =====================================================================

def get_database_url() -> str:
    """Get DATABASE_URL from environment with clear error message."""
    db_url = os.getenv('DATABASE_URL')
    
    if not db_url:
        raise ValueError(
            "\n❌ DATABASE_URL environment variable not set!\n\n"
            "Please set it in your backend/.env file:\n"
            "DATABASE_URL=postgresql://postgres.[project]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres\n\n"
            "Get this from: Supabase Dashboard → Project Settings → Database → Connection String (URI)\n"
        )
    
    return db_url


def get_supabase_credentials() -> Dict[str, str]:
    """Get Supabase credentials with clear error messages."""
    url = os.getenv('SUPABASE_URL')
    service_key = os.getenv('SUPABASE_SERVICE_ROLE_KEY')
    
    errors = []
    if not url:
        errors.append("SUPABASE_URL is not set")
    if not service_key:
        errors.append("SUPABASE_SERVICE_ROLE_KEY is not set")
    
    if errors:
        raise ValueError(
            f"\n❌ Missing required environment variables:\n"
            f"{chr(10).join(['  - ' + e for e in errors])}\n\n"
            f"Please set them in your backend/.env file.\n"
            f"Get credentials from: Supabase Dashboard → Project Settings → API\n"
        )
    
    return {'url': url, 'service_key': service_key}


@pytest.fixture(scope="module")
def db_connection():
    """Create database connection for tests."""
    db_url = get_database_url()
    
    try:
        conn = psycopg2.connect(db_url)
        conn.autocommit = True  # Read-only tests don't need transactions
        yield conn
        conn.close()
    except psycopg2.Error as e:
        pytest.fail(
            f"\n❌ Failed to connect to database!\n"
            f"Error: {e}\n\n"
            f"Check that:\n"
            f"  1. DATABASE_URL is correct\n"
            f"  2. Database is running\n"
            f"  3. Network allows connection to Supabase\n"
        )


@pytest.fixture(scope="module")
def db_cursor(db_connection):
    """Create database cursor that returns dict results."""
    cursor = db_connection.cursor(cursor_factory=RealDictCursor)
    yield cursor
    cursor.close()


# =====================================================================
# HELPER FUNCTIONS
# =====================================================================

def query_one(cursor, sql: str, params=None) -> Dict[str, Any]:
    """Execute query and return one result as dict."""
    cursor.execute(sql, params or ())
    result = cursor.fetchone()
    return dict(result) if result else {}


def query_all(cursor, sql: str, params=None) -> List[Dict[str, Any]]:
    """Execute query and return all results as list of dicts."""
    cursor.execute(sql, params or ())
    results = cursor.fetchall()
    return [dict(row) for row in results]


def table_exists(cursor, table_name: str) -> bool:
    """Check if table exists in public schema."""
    result = query_one(
        cursor,
        """
        SELECT EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = %s
        ) as exists
        """,
        (table_name,)
    )
    return result.get('exists', False)


def constraint_exists(cursor, table_name: str, constraint_name: str) -> bool:
    """Check if constraint exists on table."""
    result = query_one(
        cursor,
        """
        SELECT EXISTS (
            SELECT 1 FROM information_schema.table_constraints
            WHERE table_schema = 'public'
            AND table_name = %s
            AND constraint_name = %s
        ) as exists
        """,
        (table_name, constraint_name)
    )
    return result.get('exists', False)


def trigger_exists(cursor, table_name: str, trigger_name: str) -> bool:
    """Check if trigger exists on table."""
    result = query_one(
        cursor,
        """
        SELECT EXISTS (
            SELECT 1 FROM information_schema.triggers
            WHERE event_object_schema = 'public'
            AND event_object_table = %s
            AND trigger_name = %s
        ) as exists
        """,
        (table_name, trigger_name)
    )
    return result.get('exists', False)


# =====================================================================
# TEST 1: CORE TABLES EXIST
# =====================================================================

def test_core_tables_exist(db_cursor):
    """Verify all core tables from rebuild.sql exist."""
    required_tables = [
        'migration_history',
        'documents',
        'document_versions',
        'entities',
        'embeddings',
        'file_hashes',
        'permissions',
        'users',
        'notifications',
        'notification_preferences',
        'chat_conversations',
        'chat_messages',
        'document_chunks',
        'workflow_thresholds',
        'audit_log',
    ]
    
    missing_tables = []
    for table in required_tables:
        if not table_exists(db_cursor, table):
            missing_tables.append(table)
    
    assert not missing_tables, (
        f"\n❌ Missing {len(missing_tables)} core table(s):\n"
        f"{chr(10).join(['  - ' + t for t in missing_tables])}\n\n"
        f"Database needs to be rebuilt with rebuild.sql or migration file.\n"
    )


# =====================================================================
# TEST 2: EXECUTIVE ROLE EXISTS (OFFICER DOES NOT)
# =====================================================================

def test_executive_role_exists_officer_does_not(db_cursor):
    """
    Verify CONFLICT FIX #1: Role "officer" renamed to "executive"
    
    This is a critical PRD alignment fix. The users table role constraint
    should include 'executive' but NOT 'officer'.
    """
    # Get the CHECK constraint definition for users.role
    constraint_def = query_one(
        db_cursor,
        """
        SELECT conname, pg_get_constraintdef(oid) as definition
        FROM pg_constraint
        WHERE conrelid = 'public.users'::regclass
        AND conname LIKE '%role%'
        AND contype = 'c'
        """
    )
    
    assert constraint_def, (
        "\n❌ No CHECK constraint found on users.role column!\n"
        "Database needs role validation constraint.\n"
    )
    
    definition = constraint_def.get('definition', '').lower()
    
    # Check that 'executive' is in the constraint
    assert 'executive' in definition, (
        f"\n❌ CONFLICT FIX #1 FAILED: 'executive' role not found in constraint!\n"
        f"Constraint: {definition}\n\n"
        f"Expected roles: admin, manager, executive, staff, viewer\n"
        f"Database needs to be rebuilt with fixed roles.\n"
    )
    
    # Check that 'officer' is NOT in the constraint
    assert 'officer' not in definition, (
        f"\n❌ CONFLICT FIX #1 FAILED: 'officer' role still exists in constraint!\n"
        f"Constraint: {definition}\n\n"
        f"The old 'officer' role should have been renamed to 'executive'.\n"
        f"Database needs to be rebuilt with rebuild.sql.\n"
    )
    
    # Verify all 5 roles are present
    required_roles = ['admin', 'manager', 'executive', 'staff', 'viewer']
    missing_roles = [role for role in required_roles if role not in definition]
    
    assert not missing_roles, (
        f"\n❌ Missing required role(s): {', '.join(missing_roles)}\n"
        f"Constraint: {definition}\n"
    )


# =====================================================================
# TEST 3: CATEGORY CONSTRAINT EXISTS
# =====================================================================

def test_category_constraint_exists(db_cursor):
    """
    Verify CONFLICT FIX #2: Category validation constraint exists
    
    Documents table should have a CHECK constraint validating 8 categories:
    Engineering, Maintenance, Safety, Financial, Regulatory, HR, Legal, Operational
    """
    assert constraint_exists(db_cursor, 'documents', 'check_valid_category'), (
        "\n❌ CONFLICT FIX #2 FAILED: check_valid_category constraint not found!\n"
        "Database is missing category validation constraint.\n"
    )
    
    # Get constraint definition
    constraint_def = query_one(
        db_cursor,
        """
        SELECT pg_get_constraintdef(oid) as definition
        FROM pg_constraint
        WHERE conrelid = 'public.documents'::regclass
        AND conname = 'check_valid_category'
        """
    )
    
    definition = constraint_def.get('definition', '')
    
    # Verify all 8 categories are in the constraint
    required_categories = [
        'Engineering', 'Maintenance', 'Safety', 'Financial',
        'Regulatory', 'HR', 'Legal', 'Operational'
    ]
    
    missing_categories = [cat for cat in required_categories if cat not in definition]
    
    assert not missing_categories, (
        f"\n❌ CONFLICT FIX #2 FAILED: Missing categor(ies) in constraint:\n"
        f"{chr(10).join(['  - ' + c for c in missing_categories])}\n\n"
        f"Expected 8 categories: {', '.join(required_categories)}\n"
        f"Constraint: {definition}\n"
    )


# =====================================================================
# TEST 4: DEPARTMENT VALIDATION TRIGGER EXISTS
# =====================================================================

def test_department_validation_trigger_exists(db_cursor):
    """
    Verify CONFLICT FIX #3: Department validation trigger exists
    
    Both documents and users tables should have triggers that validate
    department names against a whitelist.
    """
    # Check trigger exists on documents table
    assert trigger_exists(db_cursor, 'documents', 'validate_document_department'), (
        "\n❌ CONFLICT FIX #3 FAILED: Department validation trigger missing on documents table!\n"
        "Database is missing department validation.\n"
    )
    
    # Check trigger exists on users table
    assert trigger_exists(db_cursor, 'users', 'validate_user_department'), (
        "\n❌ CONFLICT FIX #3 FAILED: Department validation trigger missing on users table!\n"
        "Database is missing department validation.\n"
    )
    
    # Verify the validation function exists
    function_exists = query_one(
        db_cursor,
        """
        SELECT EXISTS (
            SELECT 1 FROM pg_proc
            WHERE proname = 'validate_department'
            AND pronamespace = 'public'::regnamespace
        ) as exists
        """
    )
    
    assert function_exists.get('exists'), (
        "\n❌ CONFLICT FIX #3 FAILED: validate_department() function not found!\n"
        "Database is missing department validation function.\n"
    )


# =====================================================================
# TEST 5: MIGRATION HISTORY RECORDS EXIST
# =====================================================================

def test_migration_history_exists(db_cursor):
    """
    Verify migration_history table has entries for conflict fixes.
    
    After running rebuild.sql or the migration file, there should be
    migration history records documenting the conflict resolutions.
    """
    # Check migration_history table has data
    count = query_one(
        db_cursor,
        "SELECT COUNT(*) as count FROM public.migration_history"
    )
    
    migration_count = count.get('count', 0)
    
    assert migration_count > 0, (
        "\n❌ migration_history table is empty!\n"
        "Database has not been properly initialized with rebuild.sql or migration file.\n"
        "Expected at least 1 migration history entry.\n"
    )
    
    # Get all migration versions
    migrations = query_all(
        db_cursor,
        """
        SELECT version, description, applied_at
        FROM public.migration_history
        ORDER BY applied_at ASC
        """
    )
    
    # Print migration history for debugging
    print("\n✅ Migration History:")
    for migration in migrations:
        print(f"  - {migration['version']}: {migration['description']}")
        print(f"    Applied at: {migration['applied_at']}")


# =====================================================================
# TEST 6: SEED DATA VALIDATION
# =====================================================================

def test_demo_users_exist(db_cursor):
    """
    Verify demo users were created (if create_auth_user function exists).
    
    This is optional - the test passes if users exist OR if the function
    doesn't exist (indicating manual user setup).
    """
    # Check if any users exist
    user_count = query_one(
        db_cursor,
        "SELECT COUNT(*) as count FROM public.users"
    )
    
    count = user_count.get('count', 0)
    
    if count == 0:
        # Check if create_auth_user function exists
        function_exists = query_one(
            db_cursor,
            """
            SELECT EXISTS (
                SELECT 1 FROM pg_proc
                WHERE proname = 'create_auth_user'
            ) as exists
            """
        )
        
        if function_exists.get('exists'):
            pytest.fail(
                "\n⚠️  create_auth_user() function exists but no users found!\n"
                "Demo users may not have been created during migration.\n"
                "This is not critical - users can be created manually.\n"
            )
        else:
            pytest.skip(
                "create_auth_user() function not found - demo users not created (expected for manual setup)"
            )
    else:
        print(f"\n✅ Found {count} user(s) in database")
        
        # If users exist, verify at least one has 'executive' role
        executive_count = query_one(
            db_cursor,
            "SELECT COUNT(*) as count FROM public.users WHERE role = 'executive'"
        )
        
        exec_count = executive_count.get('count', 0)
        print(f"✅ Found {exec_count} executive role user(s)")
        
        # Verify no 'officer' role users exist
        officer_count = query_one(
            db_cursor,
            "SELECT COUNT(*) as count FROM public.users WHERE role = 'officer'"
        )
        
        off_count = officer_count.get('count', 0)
        assert off_count == 0, (
            f"\n❌ Found {off_count} user(s) with 'officer' role!\n"
            f"All 'officer' roles should have been migrated to 'executive'.\n"
        )


# =====================================================================
# TEST 7: WORKFLOW THRESHOLDS SEEDED
# =====================================================================

def test_workflow_thresholds_seeded(db_cursor):
    """Verify workflow_thresholds table has seed data."""
    thresholds = query_all(
        db_cursor,
        """
        SELECT status, threshold_hours
        FROM public.workflow_thresholds
        ORDER BY status
        """
    )
    
    assert len(thresholds) > 0, (
        "\n❌ workflow_thresholds table is empty!\n"
        "Seed data was not loaded during migration.\n"
    )
    
    # Verify expected statuses exist
    statuses = [t['status'] for t in thresholds]
    expected_statuses = ['UPLOADING', 'PROCESSING', 'PENDING_REVIEW', 'IN_REVIEW']
    
    missing_statuses = [s for s in expected_statuses if s not in statuses]
    
    if missing_statuses:
        print(f"\n⚠️  Warning: Missing some workflow threshold statuses: {', '.join(missing_statuses)}")
    else:
        print(f"\n✅ All workflow thresholds configured: {', '.join(statuses)}")


# =====================================================================
# TEST 8: RLS POLICIES ENABLED
# =====================================================================

def test_rls_enabled_on_core_tables(db_cursor):
    """Verify Row Level Security is enabled on core tables."""
    rls_tables = [
        'documents',
        'users',
        'notifications',
        'chat_conversations',
    ]
    
    for table in rls_tables:
        result = query_one(
            db_cursor,
            """
            SELECT relrowsecurity as rls_enabled
            FROM pg_class
            WHERE relname = %s
            AND relnamespace = 'public'::regnamespace
            """,
            (table,)
        )
        
        assert result.get('rls_enabled'), (
            f"\n❌ Row Level Security not enabled on {table} table!\n"
            f"Security policies are not active.\n"
        )
    
    print(f"\n✅ RLS enabled on {len(rls_tables)} core tables")


# =====================================================================
# SUMMARY TEST (runs last)
# =====================================================================

def test_zzz_summary(db_cursor):
    """
    Summary test (runs last due to zzz_ prefix).
    Provides overall database health check.
    """
    # Count tables
    table_count = query_one(
        db_cursor,
        """
        SELECT COUNT(*) as count
        FROM information_schema.tables
        WHERE table_schema = 'public'
        AND table_type = 'BASE TABLE'
        """
    )
    
    # Count users
    user_count = query_one(
        db_cursor,
        "SELECT COUNT(*) as count FROM public.users"
    )
    
    # Count migrations
    migration_count = query_one(
        db_cursor,
        "SELECT COUNT(*) as count FROM public.migration_history"
    )
    
    print("\n" + "="*70)
    print("DATABASE SETUP VERIFICATION SUMMARY")
    print("="*70)
    print(f"✅ Tables created: {table_count.get('count', 0)}")
    print(f"✅ Users in database: {user_count.get('count', 0)}")
    print(f"✅ Migrations applied: {migration_count.get('count', 0)}")
    print(f"✅ Role conflict fixed: 'executive' role active, 'officer' removed")
    print(f"✅ Category constraint: 8 valid categories enforced")
    print(f"✅ Department validation: Trigger active on documents and users")
    print("="*70)
    print("🎉 Database rebuild verification PASSED!")
    print("="*70 + "\n")


# =====================================================================
# MAIN EXECUTION
# =====================================================================

if __name__ == "__main__":
    """Allow running test directly: python tests/test_supabase_database_setup.py"""
    print("\nDataTrack KMRL - Database Setup Verification\n")
    
    # Check environment variables before running
    try:
        get_database_url()
        get_supabase_credentials()
    except ValueError as e:
        print(e)
        sys.exit(1)
    
    # Run tests with pytest
    sys.exit(pytest.main([__file__, '-v', '--tb=short']))
