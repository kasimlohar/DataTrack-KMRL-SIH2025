#!/usr/bin/env python3
"""
Apply migration 008: Update tasks table schema
This drops the old tasks table and creates the new one with email-based references
"""
import psycopg2
import os
from dotenv import load_dotenv

load_dotenv()

conn = psycopg2.connect(os.getenv('DATABASE_URL'))
conn.autocommit = False

try:
    cur = conn.cursor()

    print("🔧 Applying migration 008: tasks and task_events tables")
    print("=" * 60)

    # Read the migration file
    migration_path = '../backend/migrations/008_add_tasks_and_events.sql'
    with open(migration_path, 'r') as f:
        migration_sql = f.read()

    # Drop existing tables first (since schema is incompatible)
    print("\n1. Dropping old tasks tables...")
    cur.execute("DROP TABLE IF EXISTS task_events CASCADE")
    cur.execute("DROP TABLE IF EXISTS tasks CASCADE")
    print("   ✅ Old tables dropped")

    # Apply the migration
    print("\n2. Creating new tasks tables with email-based schema...")
    cur.execute(migration_sql)
    print("   ✅ Migration applied successfully")

    # Verify the new schema
    cur.execute("""
        SELECT column_name
        FROM information_schema.columns
        WHERE table_name = 'tasks' AND column_name IN ('creator_email', 'assignee_email')
    """)
    email_columns = cur.fetchall()

    if len(email_columns) == 2:
        print("\n3. Verification:")
        print("   ✅ creator_email column exists")
        print("   ✅ assignee_email column exists")
        print("\n🎉 Migration completed successfully!")
        conn.commit()
    else:
        print("\n❌ Verification failed - email columns not found")
        conn.rollback()

except Exception as e:
    print(f"\n❌ Migration failed: {e}")
    conn.rollback()
    raise
finally:
    cur.close()
    conn.close()
