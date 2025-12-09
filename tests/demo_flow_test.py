#!/usr/bin/env python3
"""
Integration Test: Task Workflow Demo Flow
Tests the complete task workflow from document upload to approval.

Flow:
1. Admin uploads document → auto-creates task (todo status)
2. Manager assigns task to staff (assigned status)
3. Staff starts work (in_progress status)
4. Staff submits task (submitted status)
5. Head approves task (approved status)
6. Verify complete event timeline

Usage:
    python tests/demo_flow_test.py

Requirements:
    pip install requests psycopg2-binary python-dotenv
"""

import os
import sys
import time
import requests
import psycopg2
from datetime import datetime
from typing import Optional, Dict, Any
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Configuration
API_BASE = os.getenv('NEXT_PUBLIC_API_URL', 'http://localhost:8001')
DB_URL = os.getenv('DATABASE_URL', 'postgresql://postgres:postgres@localhost:5432/datatrack')

# Test users (from backend demo token system)
USERS = {
    'admin': {
        'email': 'admin@kmrl.gov.in',
        'token': 'demo:admin-001:admin',
        'role': 'admin'
    },
    'manager': {
        'email': 'md@kmrl.gov.in',
        'token': 'demo:manager-001:manager',
        'role': 'manager'
    },
    'staff': {
        'email': 'ops.staff@kmrl.gov.in',
        'token': 'demo:staff-001:staff',
        'role': 'staff'
    },
    'head': {
        'email': 'safety@kmrl.gov.in',
        'token': 'demo:officer-001:officer',
        'role': 'officer'
    }
}

# Test data
TEST_DOCUMENT = {
    'filename': 'test_workflow_doc.pdf',
    'title': 'Test Workflow Document',
    'category': 'SAFETY',
    'priority': 7
}


class TestRunner:
    """Integration test runner for task workflow"""

    def __init__(self):
        self.document_id: Optional[str] = None
        self.task_id: Optional[str] = None
        self.db_conn = None
        self.test_passed = True
        self.test_results = []

    def log(self, message: str, level: str = 'INFO'):
        """Log test progress"""
        timestamp = datetime.now().strftime('%H:%M:%S')
        prefix = {
            'INFO': '📋',
            'SUCCESS': '✅',
            'ERROR': '❌',
            'WARN': '⚠️'
        }.get(level, 'ℹ️')
        print(f"{prefix} [{timestamp}] {message}")

    def assert_true(self, condition: bool, message: str, detail: str = ''):
        """Assert condition is true"""
        if condition:
            self.log(f"PASS: {message}", 'SUCCESS')
            self.test_results.append(('PASS', message))
        else:
            self.log(f"FAIL: {message}", 'ERROR')
            if detail:
                self.log(f"  Detail: {detail}", 'ERROR')
            self.test_results.append(('FAIL', message))
            self.test_passed = False

    def assert_equal(self, actual: Any, expected: Any, message: str):
        """Assert values are equal"""
        if actual == expected:
            self.log(f"PASS: {message} (value: {actual})", 'SUCCESS')
            self.test_results.append(('PASS', message))
        else:
            self.log(f"FAIL: {message}", 'ERROR')
            self.log(f"  Expected: {expected}", 'ERROR')
            self.log(f"  Actual: {actual}", 'ERROR')
            self.test_results.append(('FAIL', message))
            self.test_passed = False

    def get_headers(self, user_key: str) -> Dict[str, str]:
        """Get auth headers for user"""
        user = USERS[user_key]
        return {
            'Authorization': f'Bearer {user["token"]}',
            'Content-Type': 'application/json'
        }

    def connect_db(self):
        """Connect to database for direct queries"""
        try:
            self.db_conn = psycopg2.connect(DB_URL)
            self.log("Connected to database", 'SUCCESS')
        except Exception as e:
            self.log(f"Failed to connect to database: {e}", 'ERROR')
            raise

    def query_db(self, query: str, params: tuple = None) -> list:
        """Execute database query"""
        if not self.db_conn:
            self.connect_db()

        cursor = self.db_conn.cursor()
        try:
            cursor.execute(query, params)
            return cursor.fetchall()
        except Exception as e:
            self.log(f"Database query failed: {e}", 'ERROR')
            raise
        finally:
            cursor.close()

    def test_1_upload_document(self):
        """Test 1: Admin uploads document and task is auto-created"""
        self.log("\n=== TEST 1: Document Upload & Task Creation ===", 'INFO')

        # Create document via API
        url = f"{API_BASE}/api/documents"
        headers = self.get_headers('admin')

        payload = {
            'filename': TEST_DOCUMENT['filename'],
            'title': TEST_DOCUMENT['title'],
            'category': TEST_DOCUMENT['category'],
            'content_type': 'application/pdf',
            'file_size': 1024000,
            'priority': TEST_DOCUMENT['priority'],
            's3_key': f'test/{TEST_DOCUMENT["filename"]}',
            'status': 'processed'
        }

        self.log(f"POST {url}")
        response = requests.post(url, json=payload, headers=headers)

        # Debug: print response details if error
        if response.status_code != 200:
            self.log(f"Response status: {response.status_code}", 'ERROR')
            self.log(f"Response body: {response.text}", 'ERROR')

        self.assert_equal(
            response.status_code, 200,
            "Document creation returns 200"
        )

        if response.status_code == 200:
            data = response.json()
            self.document_id = data.get('data', {}).get('id') or data.get('id')
            self.log(f"Document created: {self.document_id}")

            # Wait a moment for task creation
            time.sleep(1)

            # Verify task exists via API
            task_url = f"{API_BASE}/api/tasks?document_id={self.document_id}"
            self.log(f"GET {task_url}")
            task_response = requests.get(task_url, headers=headers)

            if task_response.status_code == 200:
                tasks_data = task_response.json()
                tasks = tasks_data.get('data', {}).get('tasks', []) or tasks_data.get('tasks', [])

                self.assert_true(
                    len(tasks) > 0,
                    "Task auto-created for document",
                    f"Found {len(tasks)} task(s)"
                )

                if len(tasks) > 0:
                    task = tasks[0]
                    self.task_id = task['id']
                    self.log(f"Task ID: {self.task_id}")

                    self.assert_equal(
                        task['status'], 'todo',
                        "Initial task status is 'todo'"
                    )

                    self.assert_equal(
                        task['document_id'], self.document_id,
                        "Task linked to document"
                    )

                    self.assert_equal(
                        task['priority'], TEST_DOCUMENT['priority'],
                        "Task inherits document priority"
                    )
            else:
                # Try direct DB check
                self.log("API check failed, trying database query", 'WARN')
                query = "SELECT id, status, document_id FROM tasks WHERE document_id = %s"
                results = self.query_db(query, (self.document_id,))

                self.assert_true(
                    len(results) > 0,
                    "Task exists in database",
                    f"Found {len(results)} task(s)"
                )

                if len(results) > 0:
                    self.task_id = results[0][0]
                    self.log(f"Task ID: {self.task_id}")

    def test_2_assign_task(self):
        """Test 2: Manager assigns task to staff"""
        self.log("\n=== TEST 2: Task Assignment ===", 'INFO')

        if not self.task_id:
            self.log("Skipping: No task_id available", 'WARN')
            return

        url = f"{API_BASE}/api/tasks/{self.task_id}/assign"
        headers = self.get_headers('manager')

        payload = {
            'assignee_email': USERS['staff']['email'],
            'comment': 'Please process this document ASAP'
        }

        self.log(f"PATCH {url}")
        response = requests.patch(url, json=payload, headers=headers)

        self.assert_equal(
            response.status_code, 200,
            "Task assignment returns 200"
        )

        if response.status_code == 200:
            data = response.json()
            task = data.get('data', {}).get('task', {}) or data.get('task', {})

            self.assert_equal(
                task.get('status'), 'assigned',
                "Task status changed to 'assigned'"
            )

            self.assert_equal(
                task.get('assignee_email'), USERS['staff']['email'],
                "Task assignee set correctly"
            )

            self.log(f"Task assigned to {USERS['staff']['email']}")

    def test_3_start_work(self):
        """Test 3: Staff starts working on task"""
        self.log("\n=== TEST 3: Start Work ===", 'INFO')

        if not self.task_id:
            self.log("Skipping: No task_id available", 'WARN')
            return

        url = f"{API_BASE}/api/tasks/{self.task_id}/status"
        headers = self.get_headers('staff')

        payload = {
            'to_status': 'in_progress',
            'comment': 'Starting work on this task'
        }

        self.log(f"PATCH {url}")
        response = requests.patch(url, json=payload, headers=headers)

        self.assert_equal(
            response.status_code, 200,
            "Status change to in_progress returns 200"
        )

        if response.status_code == 200:
            data = response.json()
            task = data.get('data', {}).get('task', {}) or data.get('task', {})

            self.assert_equal(
                task.get('status'), 'in_progress',
                "Task status changed to 'in_progress'"
            )

    def test_4_submit_task(self):
        """Test 4: Staff submits completed task"""
        self.log("\n=== TEST 4: Submit Task ===", 'INFO')

        if not self.task_id:
            self.log("Skipping: No task_id available", 'WARN')
            return

        url = f"{API_BASE}/api/tasks/{self.task_id}/status"
        headers = self.get_headers('staff')

        payload = {
            'to_status': 'submitted',
            'comment': 'Task completed. Document processed and verified.',
            'payload': {
                'submitted_at': datetime.now().isoformat(),
                'completion_notes': 'All safety checks passed'
            }
        }

        self.log(f"PATCH {url}")
        response = requests.patch(url, json=payload, headers=headers)

        self.assert_equal(
            response.status_code, 200,
            "Status change to submitted returns 200"
        )

        if response.status_code == 200:
            data = response.json()
            task = data.get('data', {}).get('task', {}) or data.get('task', {})

            self.assert_equal(
                task.get('status'), 'submitted',
                "Task status changed to 'submitted'"
            )

    def test_5_approve_task(self):
        """Test 5: Head approves submitted task"""
        self.log("\n=== TEST 5: Approve Task ===", 'INFO')

        if not self.task_id:
            self.log("Skipping: No task_id available", 'WARN')
            return

        url = f"{API_BASE}/api/tasks/{self.task_id}/status"
        headers = self.get_headers('head')

        payload = {
            'to_status': 'approved',
            'comment': 'Excellent work. Task approved.',
            'payload': {
                'reviewed_at': datetime.now().isoformat(),
                'reviewer_email': USERS['head']['email']
            }
        }

        self.log(f"PATCH {url}")
        response = requests.patch(url, json=payload, headers=headers)

        self.assert_equal(
            response.status_code, 200,
            "Status change to approved returns 200"
        )

        if response.status_code == 200:
            data = response.json()
            task = data.get('data', {}).get('task', {}) or data.get('task', {})

            self.assert_equal(
                task.get('status'), 'approved',
                "Task status changed to 'approved'"
            )

    def test_6_verify_timeline(self):
        """Test 6: Verify complete task event timeline"""
        self.log("\n=== TEST 6: Verify Event Timeline ===", 'INFO')

        if not self.task_id:
            self.log("Skipping: No task_id available", 'WARN')
            return

        # Get task with timeline via API
        url = f"{API_BASE}/api/tasks/{self.task_id}"
        headers = self.get_headers('admin')

        self.log(f"GET {url}")
        response = requests.get(url, headers=headers)

        if response.status_code == 200:
            data = response.json()
            task_data = data.get('data', {}) or data
            events = task_data.get('events', [])

            self.log(f"Found {len(events)} events in timeline")

            # Expected events: creation, assignment, in_progress, submitted, approved
            self.assert_true(
                len(events) >= 4,
                f"Timeline has at least 4 events (found {len(events)})"
            )

            # Verify event types and actors
            event_types = [e.get('event_type') for e in events]
            self.log(f"Event types: {event_types}")

            # Check for status changes
            status_changes = [e for e in events if e.get('event_type') == 'status_change']
            self.assert_true(
                len(status_changes) >= 3,
                f"At least 3 status changes recorded (found {len(status_changes)})"
            )

            # Verify actors
            actors = set(e.get('actor_email') for e in events if e.get('actor_email'))
            self.log(f"Actors involved: {actors}")

            self.assert_true(
                USERS['manager']['email'] in actors,
                "Manager appears in event timeline"
            )

            self.assert_true(
                USERS['staff']['email'] in actors,
                "Staff appears in event timeline"
            )

            self.assert_true(
                USERS['head']['email'] in actors,
                "Head appears in event timeline"
            )

            # Verify final status
            final_status = task_data.get('task', {}).get('status') or task_data.get('status')
            self.assert_equal(
                final_status, 'approved',
                "Final task status is 'approved'"
            )
        else:
            # Try direct DB check
            self.log("API check failed, trying database query", 'WARN')
            query = """
                SELECT event_type, actor_email, new_status, comment
                FROM task_events
                WHERE task_id = %s
                ORDER BY created_at
            """
            results = self.query_db(query, (self.task_id,))

            self.assert_true(
                len(results) >= 4,
                f"Timeline has at least 4 events in DB (found {len(results)})"
            )

            for event in results:
                self.log(f"  Event: {event[0]} by {event[1]} -> {event[2]}")

    def cleanup(self):
        """Clean up test data"""
        self.log("\n=== CLEANUP ===", 'INFO')

        if not self.task_id and not self.document_id:
            self.log("No cleanup needed", 'INFO')
            return

        try:
            # Delete task events
            if self.task_id and self.db_conn:
                self.log("Deleting task events...")
                cursor = self.db_conn.cursor()
                cursor.execute("DELETE FROM task_events WHERE task_id = %s", (self.task_id,))
                self.log(f"Deleted {cursor.rowcount} task events")

                # Delete task
                cursor.execute("DELETE FROM tasks WHERE id = %s", (self.task_id,))
                self.log(f"Deleted task {self.task_id}")
                cursor.close()
                self.db_conn.commit()

            # Delete document via API
            if self.document_id:
                url = f"{API_BASE}/api/documents/{self.document_id}"
                headers = self.get_headers('admin')
                self.log(f"DELETE {url}")
                response = requests.delete(url, headers=headers)
                if response.status_code == 200:
                    self.log(f"Deleted document {self.document_id}", 'SUCCESS')
                else:
                    self.log(f"Failed to delete document: {response.status_code}", 'WARN')

        except Exception as e:
            self.log(f"Cleanup error: {e}", 'ERROR')

        finally:
            if self.db_conn:
                self.db_conn.close()
                self.log("Database connection closed")

    def print_summary(self):
        """Print test summary"""
        self.log("\n" + "="*60, 'INFO')
        self.log("TEST SUMMARY", 'INFO')
        self.log("="*60, 'INFO')

        passed = sum(1 for result in self.test_results if result[0] == 'PASS')
        failed = sum(1 for result in self.test_results if result[0] == 'FAIL')
        total = len(self.test_results)

        self.log(f"Total Tests: {total}")
        self.log(f"Passed: {passed}", 'SUCCESS' if passed == total else 'INFO')
        self.log(f"Failed: {failed}", 'ERROR' if failed > 0 else 'INFO')

        if self.test_passed:
            self.log("\n🎉 ALL TESTS PASSED!", 'SUCCESS')
            return 0
        else:
            self.log("\n❌ SOME TESTS FAILED", 'ERROR')
            self.log("\nFailed tests:", 'ERROR')
            for result, message in self.test_results:
                if result == 'FAIL':
                    self.log(f"  - {message}", 'ERROR')
            return 1

    def run_all_tests(self):
        """Run all tests in sequence"""
        self.log("="*60, 'INFO')
        self.log("TASK WORKFLOW INTEGRATION TEST", 'INFO')
        self.log("="*60, 'INFO')
        self.log(f"API Base: {API_BASE}")
        self.log(f"Database: {DB_URL.split('@')[1] if '@' in DB_URL else 'configured'}")
        self.log("")

        try:
            # Connect to database
            self.connect_db()

            # Run tests
            self.test_1_upload_document()
            self.test_2_assign_task()
            self.test_3_start_work()
            self.test_4_submit_task()
            self.test_5_approve_task()
            self.test_6_verify_timeline()

        except Exception as e:
            self.log(f"Test execution error: {e}", 'ERROR')
            self.test_passed = False

        finally:
            # Cleanup
            self.cleanup()

            # Print summary
            exit_code = self.print_summary()

            return exit_code


def main():
    """Main entry point"""
    runner = TestRunner()
    exit_code = runner.run_all_tests()
    sys.exit(exit_code)


if __name__ == '__main__':
    main()
