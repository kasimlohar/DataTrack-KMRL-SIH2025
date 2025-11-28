#!/usr/bin/env python3
"""
Database Migration Utilities for DataTrack
Handles Supabase database migrations with proper error handling and transactions
"""

import os
import sys
import asyncio
import asyncpg
from pathlib import Path
from datetime import datetime
from typing import Optional, Dict, Any
import logging

# Setup logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

class MigrationManager:
    """Manages database migrations for DataTrack on Supabase"""

    def __init__(self, database_url: str):
        self.database_url = database_url
        self.migrations_dir = Path(__file__).parent / "migrations"

    async def get_connection(self) -> asyncpg.Connection:
        """Get database connection using service role credentials"""
        try:
            conn = await asyncpg.connect(self.database_url)
            logger.info("✅ Connected to Supabase database")
            return conn
        except Exception as e:
            logger.error(f"❌ Failed to connect to database: {e}")
            raise

    async def execute_sql_file(self, file_path: Path, conn: asyncpg.Connection) -> Dict[str, Any]:
        """Execute SQL file with proper error handling"""
        try:
            logger.info(f"📄 Executing SQL file: {file_path.name}")

            # Read the SQL file
            with open(file_path, 'r', encoding='utf-8') as f:
                sql_content = f.read()

            # Execute the SQL (the file should handle its own transactions)
            start_time = datetime.now()
            await conn.execute(sql_content)
            end_time = datetime.now()

            execution_time = (end_time - start_time).total_seconds()

            result = {
                "success": True,
                "file": file_path.name,
                "execution_time_seconds": execution_time,
                "timestamp": end_time.isoformat()
            }

            logger.info(f"✅ Successfully executed {file_path.name} in {execution_time:.2f}s")
            return result

        except Exception as e:
            logger.error(f"❌ Failed to execute {file_path.name}: {e}")
            return {
                "success": False,
                "file": file_path.name,
                "error": str(e),
                "timestamp": datetime.now().isoformat()
            }

    async def run_migration(self, migration_file: str) -> Dict[str, Any]:
        """Run a specific migration file"""
        migration_path = self.migrations_dir / migration_file

        if not migration_path.exists():
            raise FileNotFoundError(f"Migration file not found: {migration_path}")

        conn = await self.get_connection()

        try:
            result = await self.execute_sql_file(migration_path, conn)
            return result
        finally:
            await conn.close()
            logger.info("🔌 Database connection closed")

    async def run_rollback(self, rollback_file: str) -> Dict[str, Any]:
        """Run a rollback script"""
        rollback_path = self.migrations_dir / rollback_file

        if not rollback_path.exists():
            raise FileNotFoundError(f"Rollback file not found: {rollback_path}")

        logger.warning(f"⚠️  Running rollback: {rollback_file}")
        logger.warning("⚠️  This will DELETE data! Ensure you have backups!")

        conn = await self.get_connection()

        try:
            result = await self.execute_sql_file(rollback_path, conn)
            return result
        finally:
            await conn.close()

    async def validate_schema(self) -> Dict[str, Any]:
        """Validate that the schema was applied correctly"""
        conn = await self.get_connection()

        try:
            logger.info("🔍 Validating database schema...")

            # Check if all expected tables exist
            expected_tables = [
                'documents', 'document_versions', 'entities',
                'embeddings', 'jobs', 'permissions', 'file_hashes'
            ]

            query = """
            SELECT table_name
            FROM information_schema.tables
            WHERE table_schema = 'public'
              AND table_name = ANY($1)
            ORDER BY table_name
            """

            existing_tables = await conn.fetch(query, expected_tables)
            existing_table_names = [row['table_name'] for row in existing_tables]

            # Check triggers
            trigger_query = """
            SELECT trigger_name, event_object_table
            FROM information_schema.triggers
            WHERE trigger_schema = 'public'
              AND trigger_name IN ('trg_set_current_version', 'trg_documents_updated_at')
            ORDER BY trigger_name
            """

            triggers = await conn.fetch(trigger_query)

            # Check RLS status
            rls_query = """
            SELECT tablename, rowsecurity
            FROM pg_tables
            WHERE schemaname = 'public'
              AND tablename = ANY($1)
            ORDER BY tablename
            """

            rls_status = await conn.fetch(rls_query, expected_tables)

            validation_result = {
                "success": True,
                "tables_expected": len(expected_tables),
                "tables_found": len(existing_table_names),
                "missing_tables": list(set(expected_tables) - set(existing_table_names)),
                "existing_tables": existing_table_names,
                "triggers": [{"name": t['trigger_name'], "table": t['event_object_table']} for t in triggers],
                "rls_enabled": [{"table": r['tablename'], "enabled": r['rowsecurity']} for r in rls_status],
                "timestamp": datetime.now().isoformat()
            }

            if len(existing_table_names) != len(expected_tables):
                validation_result["success"] = False
                logger.error(f"❌ Schema validation failed: Missing tables {validation_result['missing_tables']}")
            else:
                logger.info("✅ Schema validation passed: All tables exist")

            return validation_result

        except Exception as e:
            logger.error(f"❌ Schema validation failed: {e}")
            return {
                "success": False,
                "error": str(e),
                "timestamp": datetime.now().isoformat()
            }
        finally:
            await conn.close()

async def main():
    """Main function to run migrations"""

    # Get database URL from environment
    database_url = os.getenv('DATABASE_URL')
    if not database_url:
        logger.error("❌ DATABASE_URL environment variable not set")
        sys.exit(1)

    # Create migration manager
    manager = MigrationManager(database_url)

    if len(sys.argv) < 2:
        print("Usage:")
        print("  python migrate.py run <migration_file>     # Run migration")
        print("  python migrate.py rollback <rollback_file> # Run rollback")
        print("  python migrate.py validate                 # Validate schema")
        print("")
        print("Examples:")
        print("  python migrate.py run 001_initial_schema.sql")
        print("  python migrate.py rollback rollback_001_initial_schema.sql")
        print("  python migrate.py validate")
        sys.exit(1)

    command = sys.argv[1]

    try:
        if command == "run" and len(sys.argv) == 3:
            migration_file = sys.argv[2]
            result = await manager.run_migration(migration_file)

        elif command == "rollback" and len(sys.argv) == 3:
            rollback_file = sys.argv[2]
            # Confirm rollback
            confirmation = input("⚠️  Are you sure you want to run rollback? This will DELETE data! (yes/no): ")
            if confirmation.lower() != 'yes':
                logger.info("Rollback cancelled")
                return
            result = await manager.run_rollback(rollback_file)

        elif command == "validate":
            result = await manager.validate_schema()

        else:
            logger.error("❌ Invalid command or arguments")
            sys.exit(1)

        # Print result
        print("\n" + "="*50)
        print("MIGRATION RESULT:")
        print("="*50)
        for key, value in result.items():
            print(f"{key}: {value}")

        if result.get("success"):
            logger.info("🎉 Migration completed successfully!")
            sys.exit(0)
        else:
            logger.error("💥 Migration failed!")
            sys.exit(1)

    except Exception as e:
        logger.error(f"💥 Migration error: {e}")
        sys.exit(1)

if __name__ == "__main__":
    asyncio.run(main())
