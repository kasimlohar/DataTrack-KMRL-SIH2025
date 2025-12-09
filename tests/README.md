# Task Workflow Integration Tests

## Overview
Integration tests for the complete task workflow feature, testing the full lifecycle from document upload to task approval.

## Test Script: `demo_flow_test.py`

### What It Tests
1. **Document Upload & Task Creation** - Admin uploads document, task auto-created with `todo` status
2. **Task Assignment** - Manager assigns task to staff member
3. **Work Progress** - Staff starts work (`in_progress` status)
4. **Task Submission** - Staff submits completed task
5. **Task Approval** - Head/Officer approves the task
6. **Event Timeline** - Verifies complete audit trail with all actors and status changes

### Prerequisites

```bash
# Install dependencies
pip install requests psycopg2-binary python-dotenv

# Ensure backend is running
cd backend
python -m uvicorn src.main:app --reload --host 0.0.0.0 --port 8001

# Ensure database is accessible (see .env for DATABASE_URL)
```

### Configuration
The test reads from `.env` file:
- `NEXT_PUBLIC_API_URL` - Backend API URL (default: `http://localhost:8001`)
- `DATABASE_URL` - PostgreSQL connection string

### Usage

```bash
# Run the test
python tests/demo_flow_test.py

# Expected output on success:
# 📋 [HH:MM:SS] === TEST 1: Document Upload & Task Creation ===
# ✅ [HH:MM:SS] PASS: Document creation returns 200
# ✅ [HH:MM:SS] PASS: Task auto-created for document
# ... (more tests)
# 🎉 ALL TESTS PASSED!
# Exit code: 0
```

### Test Users
The script uses demo tokens for authentication:

| Role | Email | Token |
|------|-------|-------|
| Admin | admin@kmrl.gov.in | `demo:admin-001:admin` |
| Manager | md@kmrl.gov.in | `demo:manager-001:manager` |
| Staff | ops.staff@kmrl.gov.in | `demo:staff-001:staff` |
| Head/Officer | safety@kmrl.gov.in | `demo:officer-001:officer` |

### Exit Codes
- `0` - All tests passed
- `Non-zero` - One or more tests failed

### Cleanup
The test automatically cleans up:
- Task events from `task_events` table
- Task record from `tasks` table
- Document record via DELETE API endpoint

### Troubleshooting

**Connection Errors:**
```bash
# Check backend is running
curl http://localhost:8001/health

# Check database connection
psql $DATABASE_URL -c "SELECT 1"
```

**Authentication Errors:**
- Ensure demo token support is enabled in backend
- Check `backend/src/auth.py` for demo token logic

**Test Failures:**
- Review detailed logs for specific assertion failures
- Check backend logs for API errors
- Verify database migrations are up to date (migration 008)

### Example Output

```
📋 [15:30:45] ============================================================
📋 [15:30:45] TASK WORKFLOW INTEGRATION TEST
📋 [15:30:45] ============================================================
📋 [15:30:45] API Base: http://localhost:8001
📋 [15:30:45] Database: localhost:5432/datatrack
📋 [15:30:45]

✅ [15:30:45] Connected to database

📋 [15:30:45] === TEST 1: Document Upload & Task Creation ===
📋 [15:30:45] POST http://localhost:8001/api/documents
✅ [15:30:45] PASS: Document creation returns 200 (value: 200)
📋 [15:30:45] Document created: 550e8400-e29b-41d4-a716-446655440000
📋 [15:30:46] GET http://localhost:8001/api/tasks?document_id=...
✅ [15:30:46] PASS: Task auto-created for document
📋 [15:30:46] Task ID: 660e8400-e29b-41d4-a716-446655440000
✅ [15:30:46] PASS: Initial task status is 'todo' (value: todo)

... (more tests)

📋 [15:30:50] === CLEANUP ===
📋 [15:30:50] Deleting task events...
📋 [15:30:50] Deleted 5 task events
📋 [15:30:50] Deleted task 660e8400-e29b-41d4-a716-446655440000
✅ [15:30:50] Deleted document 550e8400-e29b-41d4-a716-446655440000

📋 [15:30:50] ============================================================
📋 [15:30:50] TEST SUMMARY
📋 [15:30:50] ============================================================
📋 [15:30:50] Total Tests: 15
✅ [15:30:50] Passed: 15
📋 [15:30:50] Failed: 0

✅ [15:30:50] 🎉 ALL TESTS PASSED!
```

### Integration with CI/CD
Add to your CI pipeline:

```yaml
# .github/workflows/test.yml
- name: Run Integration Tests
  run: |
    python tests/demo_flow_test.py
  env:
    NEXT_PUBLIC_API_URL: http://localhost:8001
    DATABASE_URL: ${{ secrets.DATABASE_URL }}
```

### Future Enhancements
- [ ] Add test for task rejection flow
- [ ] Test permission boundaries (unauthorized actions)
- [ ] Test concurrent task assignments
- [ ] Add performance benchmarks
- [ ] Test SSE event delivery
