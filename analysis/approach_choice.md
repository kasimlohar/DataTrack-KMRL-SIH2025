# Task Workflow Implementation Approach

**Date**: December 9, 2025
**Branch**: feature/task-workflow
**Decision**: FastAPI + Supabase with SSE for Real-time Updates

---

## Architecture Verification

### Backend Stack Confirmed ✅
- **Framework**: FastAPI (Python)
- **Database**: Supabase (PostgreSQL with RLS)
- **Storage**: AWS S3 with presigned URLs
- **AI Processing**: Google Gemini API
- **Authentication**: Supabase JWT + Demo token fallback

### Real-time Infrastructure Confirmed ✅
- **SSE Service**: `backend/src/services/sse_service.py`
  - Production-ready SSEManager with bounded queues
  - Per-user connection management
  - Non-blocking event emission with graceful drop policy
  - Already integrated in `backend/src/routers/realtime.py`

- **Frontend SSE Client**: `frontend/hooks/use-sse.ts`
  - Auto-reconnection with exponential backoff
  - Event handlers for document updates and notifications
  - Toast notifications support built-in

### Database Pattern Confirmed ✅
- Migration-based schema evolution (001-007 migrations exist)
- Row-Level Security (RLS) policies for multi-tenancy
- JSONB metadata columns for flexible data
- Audit columns (created_by, created_at, updated_at)
- UUID primary keys

---

## Implementation Decision

### Approach: Supabase Tables + Task Service + FastAPI Router + SSE

**Components to Build:**

#### 1. Database Schema (Migration 008)
```sql
-- Tables to create:
- tasks (main task entity)
- task_events (audit trail of state changes)
- task_assignments (many-to-many: tasks ↔ users)
- task_dependencies (optional: task → dependent_task_id)
```

**Schema Design:**
- Follow existing pattern from `001_full_schema_for_datatrack.sql`
- Use JSONB for flexible metadata (like `documents.metadata`)
- Add RLS policies matching `documents` table security model
- Include triggers for `updated_at` timestamps
- Index on `assignee_id`, `status`, `priority`, `due_date`

#### 2. Backend Service Layer
**File**: `backend/src/services/task_service.py`
- Pattern: Mirror `document_service.py` structure
- Use `get_supabase_admin()` for database operations
- Methods:
  - `create_task()`
  - `update_task_status()`
  - `assign_task()`
  - `get_user_tasks()`
  - `log_task_event()`
  - `get_task_timeline()`

#### 3. FastAPI Router
**File**: `backend/src/routers/tasks.py`
- Pattern: Follow `documents.py` and `inbox.py` router structure
- Use `Depends(get_current_user)` for authentication
- Endpoints:
  ```
  GET /api/tasks - List user's tasks (with filters)
  POST /api/tasks - Create new task
  GET /api/tasks/{task_id} - Get task details
  PATCH /api/tasks/{task_id} - Update task
  POST /api/tasks/{task_id}/status - Change status
  POST /api/tasks/{task_id}/assign - Assign to user
  GET /api/tasks/{task_id}/timeline - Get event history
  ```

**Integration**: Add to `backend/src/main.py` line ~146:
```python
from .routers.tasks import router as tasks_router
app.include_router(tasks_router)
```

#### 4. Real-time Updates via SSE
**Backend**: `backend/src/services/task_service.py`
```python
from .sse_service import emit_notification

async def update_task_status(task_id, new_status, user_id):
    # ... update database ...

    # Emit SSE event to assigned user
    await emit_notification(
        user_id=assigned_user_id,
        event_type="task_updated",
        data={
            "task_id": task_id,
            "status": new_status,
            "updated_by": user_id
        }
    )
```

**Frontend**: Extend `frontend/hooks/use-sse.ts`
```typescript
// Add handler in useSSE hook
handlers: {
  task_updated: (data) => {
    toast.info(`Task ${data.task_id} updated to ${data.status}`);
    // Refresh task list or update cache
  },
  task_assigned: (data) => {
    toast.success(`New task assigned: ${data.title}`);
  }
}
```

**Fallback**: If SSE connection fails, frontend can poll `/api/tasks?updated_since=<timestamp>`

#### 5. Frontend Integration
**New Page**: `frontend/app/(dashboard)/tasks/page.tsx`
- Task list with filters (status, priority, assigned to me)
- Kanban board view (TODO → IN_PROGRESS → DONE)
- Task detail modal with timeline
- Real-time updates via SSE

**API Service**: `frontend/lib/api-service.ts`
```typescript
export const tasksAPI = {
  async getTasks(filters?: TaskFilters) { ... },
  async createTask(task: CreateTaskRequest) { ... },
  async updateTaskStatus(taskId: string, status: TaskStatus) { ... },
  async assignTask(taskId: string, userId: string) { ... },
  async getTaskTimeline(taskId: string) { ... }
}
```

---

## Justification

### Why This Approach?

1. **Consistency with Existing Architecture** ✅
   - Matches document management pattern (table + service + router)
   - Uses existing SSE infrastructure (no new tech debt)
   - Follows established auth and RLS patterns
   - Leverages existing Supabase client management

2. **Real-time Capability** ✅
   - SSEManager already production-ready in codebase
   - Frontend SSE client handles reconnection automatically
   - Graceful degradation: SSE → polling fallback
   - No WebSocket complexity (SSE is simpler for one-way notifications)

3. **Database-First Design** ✅
   - PostgreSQL provides ACID guarantees for task state
   - RLS policies ensure proper access control
   - JSONB metadata allows flexible task properties
   - Audit trail via `task_events` table

4. **Development Velocity** ✅
   - Reuse patterns from 6 existing routers
   - Copy-paste migration structure from 001-007
   - Service layer follows `document_service.py` template
   - Frontend hooks already support new event types

5. **Production Readiness** ✅
   - SSE bounded queues prevent memory leaks
   - Non-blocking event emission prevents slow-client issues
   - Supabase admin client bypasses RLS for server operations
   - Token-based auth with role validation

### Why NOT Alternative Approaches?

❌ **Separate Task Management Service**
- Adds deployment complexity
- Requires cross-service auth
- Increases latency for task-document relationships
- Overkill for MVP scope

❌ **WebSockets Instead of SSE**
- More complex than needed (two-way not required)
- SSE already implemented and working
- WebSocket state management is harder
- Frontend already has SSE client

❌ **Redis/Queue-based Events**
- Adds infrastructure dependency
- Supabase + SSE is simpler
- Not needed for expected load (<100 concurrent users)
- Can migrate later if needed

❌ **Frontend-Only (No Backend)**
- Can't enforce business rules
- Security issues (direct DB access)
- Can't integrate with document processing pipeline
- No audit trail

---

## Implementation Checklist

### Phase 1: Database & Service (Backend)
- [ ] Create `backend/migrations/008_tasks_and_workflow.sql`
- [ ] Implement `backend/src/services/task_service.py`
- [ ] Create `backend/src/schemas/tasks.py` (request/response models)
- [ ] Unit tests for task service

### Phase 2: API Layer (Backend)
- [ ] Create `backend/src/routers/tasks.py`
- [ ] Add router to `backend/src/main.py`
- [ ] Integrate SSE events in task service
- [ ] API integration tests

### Phase 3: Frontend
- [ ] Extend `frontend/lib/api-service.ts` with tasksAPI
- [ ] Add SSE handlers in `frontend/hooks/use-sse.ts`
- [ ] Create `frontend/app/(dashboard)/tasks/page.tsx`
- [ ] Add tasks navigation link to sidebar
- [ ] UI component tests

### Phase 4: Integration
- [ ] Test SSE real-time updates end-to-end
- [ ] Verify RLS policies prevent unauthorized access
- [ ] Test with multiple users (role-based filtering)
- [ ] Performance test (100 tasks, 10 users)

### Phase 5: Documentation
- [ ] API documentation in `backend/docs/TASKS_API.md`
- [ ] Migration guide for deployment
- [ ] User guide for task workflow

---

## Risk Mitigation

### Identified Risks

1. **SSE Connection Limits**
   - **Mitigation**: Bounded queues (100 events), graceful drop
   - **Fallback**: Frontend polling if SSE fails
   - **Monitoring**: SSE metrics already tracked in SSEManager

2. **Database Lock Contention**
   - **Mitigation**: Use optimistic locking (version field)
   - **Monitoring**: Add slow query logging
   - **Scaling**: Read replicas if needed (Supabase supports)

3. **RLS Policy Complexity**
   - **Mitigation**: Copy proven patterns from `documents` table
   - **Testing**: Dedicated RLS test cases per role
   - **Review**: Security audit before production

4. **Frontend State Sync**
   - **Mitigation**: SSE events trigger cache invalidation
   - **Fallback**: Periodic refresh every 30s
   - **Library**: Consider React Query for cache management

---

## Success Metrics

- ✅ Task CRUD operations < 200ms (p95)
- ✅ SSE event delivery < 1s (p99)
- ✅ Zero unauthorized task access (RLS enforcement)
- ✅ Support 100 concurrent users with <2% error rate
- ✅ Frontend renders task list in < 500ms

---

## Next Steps

1. Review this approach with team
2. Create feature branch: `feature/task-workflow` ✅ (Already created)
3. Start with Phase 1: Database migration
4. Incremental commits per component
5. PR review before merging to `fix/database`

---

**Approved By**: GitHub Copilot
**Implementation Start**: December 9, 2025
**Target Completion**: December 11, 2025 (2 days)
