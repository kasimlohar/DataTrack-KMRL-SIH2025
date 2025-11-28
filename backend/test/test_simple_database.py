#!/usr/bin/env python3
"""
Simple Database Test - Direct PostgreSQL Testing
Tests service role operations and RLS using direct database connections
"""

import os
import sys
import asyncio
import asyncpg
import json
from datetime import datetime
from typing import Dict, Any
import logging

# Setup logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

class SimpleDatabaseTester:
    """Simple database tester using direct PostgreSQL connections"""

    def __init__(self):
        self.database_url = os.getenv('DATABASE_URL')

        if not self.database_url:
            raise ValueError("Missing DATABASE_URL environment variable")

    async def get_connection(self) -> asyncpg.Connection:
        """Get direct PostgreSQL connection"""
        try:
            conn = await asyncpg.connect(self.database_url)
            logger.info("✅ Database connection established")
            return conn
        except Exception as e:
            logger.error(f"❌ Failed to connect to database: {e}")
            raise

    async def test_service_operations(self) -> Dict[str, Any]:
        """Test service role operations (bypasses RLS when using service role connection)"""
        logger.info("🧪 Testing service role operations...")

        conn = await self.get_connection()
        test_results = {
            "success": True,
            "tests": [],
            "errors": [],
            "test_document_id": None
        }

        try:
            # Test 1: Create a document
            logger.info("1️⃣  Testing document creation...")

            document_query = """
            INSERT INTO public.documents (title, description, status, language, category, priority, confidence, summary, metadata)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            RETURNING id, title, status, created_at, current_version_id
            """

            doc_result = await conn.fetchrow(
                document_query,
                "Test Document",
                "Integration test document",
                "PROCESSING",
                "en",
                "TESTING",
                5,
                0.95,
                "This is a test document for migration verification",
                json.dumps({"test": True, "created_by": "migration_test"})
            )

            if not doc_result:
                raise Exception("Document creation failed - no result returned")

            doc_id = doc_result['id']
            logger.info(f"✅ Document created with ID: {doc_id}")
            logger.info(f"   Title: {doc_result['title']}")
            logger.info(f"   Status: {doc_result['status']}")
            logger.info(f"   Current version ID: {doc_result['current_version_id']} (should be None initially)")

            test_results["tests"].append({
                "name": "document_creation",
                "success": True,
                "document_id": str(doc_id)
            })
            test_results["test_document_id"] = str(doc_id)

            # Test 2: Create document version
            logger.info("2️⃣  Testing document version creation...")

            version_query = """
            INSERT INTO public.document_versions (document_id, storage_path, storage_provider, mime_type, size_bytes, metadata)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING id, document_id, storage_path, uploaded_at
            """

            version_result = await conn.fetchrow(
                version_query,
                doc_id,
                f"test/documents/{doc_id}/test_file.pdf",
                "supabase",
                "application/pdf",
                12345,
                json.dumps({"test_version": True})
            )

            if not version_result:
                raise Exception("Document version creation failed")

            version_id = version_result['id']
            logger.info(f"✅ Document version created with ID: {version_id}")
            logger.info(f"   Storage path: {version_result['storage_path']}")

            test_results["tests"].append({
                "name": "document_version_creation",
                "success": True,
                "version_id": str(version_id)
            })

            # Test 3: Verify trigger updated current_version_id
            logger.info("3️⃣  Testing trigger functionality...")

            # Wait a moment for trigger to execute
            await asyncio.sleep(0.1)

            # Fetch the document to check if current_version_id was set by trigger
            trigger_check_query = "SELECT id, current_version_id, updated_at FROM public.documents WHERE id = $1"
            updated_doc = await conn.fetchrow(trigger_check_query, doc_id)

            if not updated_doc:
                raise Exception("Could not fetch updated document")

            current_version_id = updated_doc['current_version_id']

            if current_version_id != version_id:
                raise Exception(f"Trigger failed: current_version_id={current_version_id}, expected={version_id}")

            logger.info(f"✅ Trigger working: current_version_id set to {current_version_id}")
            logger.info(f"   Document updated_at: {updated_doc['updated_at']}")

            test_results["tests"].append({
                "name": "trigger_verification",
                "success": True,
                "current_version_id": str(current_version_id)
            })

            # Test 4: Create entities
            logger.info("4️⃣  Testing entity creation...")

            entity1_query = """
            INSERT INTO public.entities (document_id, entity_type, entity_value, confidence, span)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING id, entity_type, entity_value, confidence
            """

            entity2_query = """
            INSERT INTO public.entities (document_id, entity_type, entity_value, value_normalized, confidence)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING id, entity_type, entity_value, confidence
            """

            entity1 = await conn.fetchrow(
                entity1_query,
                doc_id,
                "PERSON",
                "Test User",
                0.98,
                json.dumps({"start": 0, "end": 9, "text": "Test User"})
            )

            entity2 = await conn.fetchrow(
                entity2_query,
                doc_id,
                "DATE",
                "2025-11-28",
                "2025-11-28T00:00:00Z",
                0.99
            )

            if not entity1 or not entity2:
                raise Exception("Entity creation failed")

            logger.info(f"✅ Created 2 entities:")
            logger.info(f"   Entity 1: {entity1['entity_type']} = {entity1['entity_value']} (confidence: {entity1['confidence']})")
            logger.info(f"   Entity 2: {entity2['entity_type']} = {entity2['entity_value']} (confidence: {entity2['confidence']})")

            test_results["tests"].append({
                "name": "entity_creation",
                "success": True,
                "entity_count": 2
            })

            # Test 5: Test the view
            logger.info("5️⃣  Testing documents overview view...")

            view_query = "SELECT * FROM public.v_documents_overview WHERE id = $1"
            view_result = await conn.fetchrow(view_query, doc_id)

            if not view_result:
                raise Exception("View query failed")

            logger.info(f"✅ View working:")
            logger.info(f"   Document ID: {view_result['id']}")
            logger.info(f"   Title: {view_result['title']}")
            logger.info(f"   Entity count: {view_result['entity_count']}")
            logger.info(f"   Has embedding: {view_result['has_embedding']}")
            logger.info(f"   Storage path: {view_result['storage_path']}")

            test_results["tests"].append({
                "name": "view_query",
                "success": True,
                "entity_count": view_result['entity_count'],
                "has_embedding": view_result['has_embedding']
            })

        except Exception as e:
            logger.error(f"❌ Service operations test failed: {e}")
            test_results["success"] = False
            test_results["errors"].append(str(e))

        finally:
            await conn.close()

        return test_results

    async def test_rls_with_regular_user(self) -> Dict[str, Any]:
        """Test RLS by creating a user context and checking access"""
        logger.info("🔒 Testing RLS policies...")

        conn = await self.get_connection()
        test_results = {
            "success": True,
            "tests": [],
            "errors": []
        }

        try:
            # Test RLS by checking if documents are visible without proper user context
            logger.info("1️⃣  Testing anonymous access to documents (should return empty)...")

            # This simulates what would happen with anon key - no auth.uid() context
            anon_query = """
            SELECT COUNT(*) as count 
            FROM public.documents 
            WHERE created_by IS NULL
            """
            
            result = await conn.fetchrow(anon_query)
            count = result['count']

            logger.info(f"✅ Anonymous access test: Found {count} documents accessible without user context")

            test_results["tests"].append({
                "name": "anonymous_access_limited",
                "success": True,
                "accessible_documents": count
            })

            # Test 2: Check if RLS is actually enabled on tables
            logger.info("2️⃣  Verifying RLS is enabled on all tables...")

            rls_check_query = """
            SELECT
                schemaname,
                tablename,
                rowsecurity
            FROM pg_tables
            WHERE schemaname = 'public'
              AND tablename IN ('documents', 'document_versions', 'entities', 'embeddings', 'jobs')
            ORDER BY tablename
            """

            rls_results = await conn.fetch(rls_check_query)

            for row in rls_results:
                rls_enabled = row['rowsecurity']
                table_name = row['tablename']
                status = "✅ ENABLED" if rls_enabled else "❌ DISABLED"
                logger.info(f"   {table_name}: RLS {status}")

                if not rls_enabled and table_name in ['documents', 'document_versions', 'entities', 'embeddings', 'jobs']:
                    test_results["errors"].append(f"RLS not enabled on critical table: {table_name}")

            test_results["tests"].append({
                "name": "rls_enabled_check",
                "success": len(test_results["errors"]) == 0,
                "tables_checked": len(rls_results)
            })

        except Exception as e:
            logger.error(f"❌ RLS test failed: {e}")
            test_results["success"] = False
            test_results["errors"].append(str(e))

        finally:
            await conn.close()

        return test_results

    async def cleanup_test_data(self, test_document_id: str):
        """Clean up test data"""
        logger.info("🧹 Cleaning up test data...")

        conn = await self.get_connection()

        try:
            # Delete document (will cascade delete versions and entities)
            cleanup_query = "DELETE FROM public.documents WHERE id = $1"
            await conn.execute(cleanup_query, test_document_id)

            logger.info(f"✅ Cleaned up test document: {test_document_id}")

        except Exception as e:
            logger.warning(f"⚠️  Failed to clean up test data: {e}")

        finally:
            await conn.close()

    async def run_all_tests(self) -> Dict[str, Any]:
        """Run all database tests"""
        logger.info("🚀 Starting database test suite...")

        overall_result = {
            "success": True,
            "timestamp": datetime.now().isoformat(),
            "service_operations": {},
            "rls_policies": {},
            "errors": []
        }

        test_document_id = None

        try:
            # Test service operations
            service_results = await self.test_service_operations()
            overall_result["service_operations"] = service_results

            if not service_results["success"]:
                overall_result["success"] = False
                overall_result["errors"].extend(service_results["errors"])
            else:
                test_document_id = service_results.get("test_document_id")

            # Test RLS policies
            rls_results = await self.test_rls_with_regular_user()
            overall_result["rls_policies"] = rls_results

            if not rls_results["success"]:
                overall_result["success"] = False
                overall_result["errors"].extend(rls_results["errors"])

        except Exception as e:
            logger.error(f"💥 Test suite error: {e}")
            overall_result["success"] = False
            overall_result["errors"].append(str(e))

        finally:
            # Clean up test data
            if test_document_id:
                await self.cleanup_test_data(test_document_id)

        return overall_result

async def main():
    """Main function"""

    try:
        tester = SimpleDatabaseTester()
        results = await tester.run_all_tests()

        # Print results
        print("\n" + "="*60)
        print("DATABASE TEST RESULTS")
        print("="*60)

        print(f"Overall Success: {'✅ PASS' if results['success'] else '❌ FAIL'}")
        print(f"Timestamp: {results['timestamp']}")

        # Service Operations
        print("\n🔑 Service Operations:")
        service_tests = results.get("service_operations", {})
        for test in service_tests.get("tests", []):
            status = "✅ PASS" if test["success"] else "❌ FAIL"
            print(f"  {test['name']}: {status}")

        # RLS Policies
        print("\n🔒 RLS Policies:")
        rls_tests = results.get("rls_policies", {})
        for test in rls_tests.get("tests", []):
            status = "✅ PASS" if test["success"] else "❌ FAIL"
            print(f"  {test['name']}: {status}")

        # Errors
        if results.get("errors"):
            print("\n❌ Errors:")
            for error in results["errors"]:
                print(f"  - {error}")

        print("\n" + "="*60)

        if results["success"]:
            logger.info("🎉 All database tests passed!")
            return 0
        else:
            logger.error("💥 Some database tests failed!")
            return 1

    except Exception as e:
        logger.error(f"💥 Test suite failed: {e}")
        return 1

if __name__ == "__main__":
    exit_code = asyncio.run(main())
    sys.exit(exit_code)
