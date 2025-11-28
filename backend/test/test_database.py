#!/usr/bin/env python3
"""
Database Test Suite for DataTrack
Tests service role operations, RLS policies, and schema integrity
"""

import os
import sys
import asyncio
import asyncpg
import json
from datetime import datetime
from typing import Dict, Any, Optional
import logging
from supabase import create_client, Client

# Setup logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

class DatabaseTester:
    """Test database operations and RLS policies"""

    def __init__(self):
        self.database_url = os.getenv('DATABASE_URL')
        self.supabase_url = os.getenv('SUPABASE_URL')
        self.service_role_key = os.getenv('SUPABASE_SERVICE_ROLE_KEY')
        self.anon_key = os.getenv('NEXT_PUBLIC_SUPABASE_ANON_KEY', os.getenv('SUPABASE_ANON_KEY'))

        # Validate required environment variables
        if not all([self.database_url, self.supabase_url, self.service_role_key]):
            raise ValueError("Missing required environment variables: DATABASE_URL, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY")

    async def get_direct_connection(self) -> asyncpg.Connection:
        """Get direct PostgreSQL connection"""
        try:
            conn = await asyncpg.connect(self.database_url)
            logger.info("✅ Direct database connection established")
            return conn
        except Exception as e:
            logger.error(f"❌ Failed to connect to database: {e}")
            raise

    def get_service_client(self) -> Client:
        """Get Supabase client with service role key (bypasses RLS)"""
        try:
            client = create_client(
                self.supabase_url,
                self.service_role_key
            )
            logger.info("✅ Service role client created")
            return client
        except Exception as e:
            logger.error(f"❌ Failed to create service client: {e}")
            raise

    def get_anon_client(self) -> Optional[Client]:
        """Get Supabase client with anonymous key (respects RLS)"""
        if not self.anon_key:
            logger.warning("⚠️  No anonymous key available, skipping anon client tests")
            return None

        try:
            client = create_client(
                self.supabase_url,
                self.anon_key
            )
            logger.info("✅ Anonymous client created")
            return client
        except Exception as e:
            logger.error(f"❌ Failed to create anonymous client: {e}")
            raise

    async def test_service_role_operations(self) -> Dict[str, Any]:
        """Test that service role can create documents and versions, verify triggers work"""
        logger.info("🧪 Testing service role operations...")

        service_client = self.get_service_client()
        test_results = {
            "success": True,
            "tests": [],
            "errors": []
        }

        try:
            # Test 1: Create a document
            logger.info("1️⃣  Testing document creation...")

            document_data = {
                "title": "Test Document",
                "description": "Integration test document",
                "status": "PROCESSING",
                "language": "en",
                "category": "TESTING",
                "priority": 5,
                "confidence": 0.95,
                "summary": "This is a test document for migration verification",
                "metadata": {"test": True, "created_by": "migration_test"}
            }

            doc_response = service_client.table('documents').insert(document_data).execute()

            if not doc_response.data:
                raise Exception("Document creation failed - no data returned")

            doc_id = doc_response.data[0]['id']
            logger.info(f"✅ Document created with ID: {doc_id}")

            test_results["tests"].append({
                "name": "document_creation",
                "success": True,
                "document_id": doc_id
            })

            # Test 2: Create document version
            logger.info("2️⃣  Testing document version creation...")

            version_data = {
                "document_id": doc_id,
                "storage_path": f"test/documents/{doc_id}/test_file.pdf",
                "storage_provider": "supabase",
                "mime_type": "application/pdf",
                "size_bytes": 12345,
                "metadata": {"test_version": True}
            }

            version_response = service_client.table('document_versions').insert(version_data).execute()

            if not version_response.data:
                raise Exception("Document version creation failed")

            version_id = version_response.data[0]['id']
            logger.info(f"✅ Document version created with ID: {version_id}")

            test_results["tests"].append({
                "name": "document_version_creation",
                "success": True,
                "version_id": version_id
            })

            # Test 3: Verify trigger updated current_version_id
            logger.info("3️⃣  Testing trigger functionality...")

            # Wait a moment for trigger to execute
            await asyncio.sleep(0.1)

            # Fetch the document to check if current_version_id was set
            updated_doc = service_client.table('documents').select('*').eq('id', doc_id).execute()

            if not updated_doc.data:
                raise Exception("Could not fetch updated document")

            current_version_id = updated_doc.data[0]['current_version_id']

            if current_version_id != version_id:
                raise Exception(f"Trigger failed: current_version_id={current_version_id}, expected={version_id}")

            logger.info(f"✅ Trigger working: current_version_id set to {current_version_id}")

            test_results["tests"].append({
                "name": "trigger_verification",
                "success": True,
                "current_version_id": current_version_id
            })

            # Test 4: Create entities
            logger.info("4️⃣  Testing entity creation...")

            entities_data = [
                {
                    "document_id": doc_id,
                    "entity_type": "PERSON",
                    "entity_value": "Test User",
                    "confidence": 0.98,
                    "span": {"start": 0, "end": 9, "text": "Test User"}
                },
                {
                    "document_id": doc_id,
                    "entity_type": "DATE",
                    "entity_value": "2025-11-28",
                    "value_normalized": "2025-11-28T00:00:00Z",
                    "confidence": 0.99
                }
            ]

            entities_response = service_client.table('entities').insert(entities_data).execute()

            if not entities_response.data or len(entities_response.data) != 2:
                raise Exception("Entity creation failed")

            logger.info(f"✅ Created {len(entities_response.data)} entities")

            test_results["tests"].append({
                "name": "entity_creation",
                "success": True,
                "entity_count": len(entities_response.data)
            })

            # Store document ID for cleanup
            test_results["test_document_id"] = doc_id

        except Exception as e:
            logger.error(f"❌ Service role test failed: {e}")
            test_results["success"] = False
            test_results["errors"].append(str(e))

        return test_results

    async def test_rls_policies(self, test_document_id: str) -> Dict[str, Any]:
        """Test that RLS policies work correctly with anonymous client"""
        logger.info("🔒 Testing RLS policies...")

        anon_client = self.get_anon_client()
        if not anon_client:
            return {
                "success": True,
                "skipped": True,
                "reason": "No anonymous key available"
            }

        test_results = {
            "success": True,
            "tests": [],
            "errors": []
        }

        try:
            # Test 1: Anonymous client should NOT be able to read documents
            logger.info("1️⃣  Testing anonymous read access (should fail)...")

            try:
                doc_response = anon_client.table('documents').select('*').eq('id', test_document_id).execute()

                # If we get here and have data, RLS is not working properly
                if doc_response.data:
                    raise Exception("RLS SECURITY ISSUE: Anonymous client can read documents!")

                # Empty response is expected for RLS
                logger.info("✅ RLS working: Anonymous client cannot read documents")
                test_results["tests"].append({
                    "name": "anonymous_read_blocked",
                    "success": True,
                    "expected": "blocked",
                    "actual": "blocked"
                })

            except Exception as e:
                if "RLS SECURITY ISSUE" in str(e):
                    test_results["success"] = False
                    test_results["errors"].append(str(e))
                else:
                    # Other errors might be expected (like auth errors)
                    logger.info("✅ RLS working: Anonymous access properly blocked")
                    test_results["tests"].append({
                        "name": "anonymous_read_blocked",
                        "success": True,
                        "error_type": type(e).__name__
                    })

            # Test 2: Anonymous client should NOT be able to write documents
            logger.info("2️⃣  Testing anonymous write access (should fail)...")

            try:
                write_data = {
                    "title": "Unauthorized Document",
                    "description": "This should not be allowed",
                    "status": "UPLOADING"
                }

                write_response = anon_client.table('documents').insert(write_data).execute()

                # If we get here and have data, RLS is not working
                if write_response.data:
                    raise Exception("RLS SECURITY ISSUE: Anonymous client can write documents!")

            except Exception as e:
                if "RLS SECURITY ISSUE" in str(e):
                    test_results["success"] = False
                    test_results["errors"].append(str(e))
                else:
                    # Write should be blocked - this is expected
                    logger.info("✅ RLS working: Anonymous write properly blocked")
                    test_results["tests"].append({
                        "name": "anonymous_write_blocked",
                        "success": True,
                        "error_type": type(e).__name__
                    })

        except Exception as e:
            logger.error(f"❌ RLS test failed: {e}")
            test_results["success"] = False
            test_results["errors"].append(str(e))

        return test_results

    async def cleanup_test_data(self, test_document_id: str):
        """Clean up test data after tests complete"""
        logger.info("🧹 Cleaning up test data...")

        try:
            service_client = self.get_service_client()

            # Delete document (will cascade delete versions and entities)
            delete_response = service_client.table('documents').delete().eq('id', test_document_id).execute()

            logger.info(f"✅ Cleaned up test document: {test_document_id}")

        except Exception as e:
            logger.warning(f"⚠️  Failed to clean up test data: {e}")

    async def run_all_tests(self) -> Dict[str, Any]:
        """Run all database tests"""
        logger.info("🚀 Starting database test suite...")

        overall_result = {
            "success": True,
            "timestamp": datetime.now().isoformat(),
            "service_role_tests": {},
            "rls_tests": {},
            "errors": []
        }

        test_document_id = None

        try:
            # Test service role operations
            service_results = await self.test_service_role_operations()
            overall_result["service_role_tests"] = service_results

            if not service_results["success"]:
                overall_result["success"] = False
                overall_result["errors"].extend(service_results["errors"])
            else:
                test_document_id = service_results.get("test_document_id")

            # Test RLS policies (only if service tests passed)
            if test_document_id:
                rls_results = await self.test_rls_policies(test_document_id)
                overall_result["rls_tests"] = rls_results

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
    """Main function to run database tests"""

    try:
        tester = DatabaseTester()
        results = await tester.run_all_tests()

        # Print results
        print("\n" + "="*60)
        print("DATABASE TEST RESULTS")
        print("="*60)

        print(f"Overall Success: {'✅ PASS' if results['success'] else '❌ FAIL'}")
        print(f"Timestamp: {results['timestamp']}")

        # Service Role Tests
        print("\n🔑 Service Role Tests:")
        service_tests = results.get("service_role_tests", {})
        for test in service_tests.get("tests", []):
            status = "✅ PASS" if test["success"] else "❌ FAIL"
            print(f"  {test['name']}: {status}")

        # RLS Tests
        print("\n🔒 RLS Policy Tests:")
        rls_tests = results.get("rls_tests", {})
        if rls_tests.get("skipped"):
            print(f"  Skipped: {rls_tests['reason']}")
        else:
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
