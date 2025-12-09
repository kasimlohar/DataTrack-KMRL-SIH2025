### Task Management Endpoints

#### POST /api/tasks

Create a new task.

**Authentication:** Required (User/Admin)

**Role Requirements:**
- **Create**: Any authenticated user can create tasks
- **Assign**: Only managers (`md@kmrl.gov.in`) can assign tasks
- **Approve**: Only department heads can approve tasks

**Request Body:**
```json
{
  "document_id": "doc-uuid-123",
  "title": "Review Safety Report",
  "description": "Review and approve the monthly safety inspection report",
  "creator_email": "admin@kmrl.gov.in",
  "assignee_email": "ops.staff@kmrl.gov.in",
  "priority": 5,
  "due_date": "2025-12-15T23:59:59Z",
  "payload": {
    "custom_field": "value"
  }
}
```

**Parameters:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `document_id` | string (UUID) | Yes | Associated document ID |
| `title` | string | Yes | Task title (max 255 chars) |
| `description` | string | No | Detailed task description |
| `creator_email` | string | Yes | Email of task creator |
| `assignee_email` | string | No | Email of assigned user (null for unassigned) |
| `priority` | integer | No | Priority (1-10, default: 5) |
| `due_date` | string (ISO 8601) | No | Task deadline |
| `payload` | object | No | Additional custom metadata |

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "task-uuid-456",
    "document_id": "doc-uuid-123",
    "title": "Review Safety Report",
    "description": "Review and approve the monthly safety inspection report",
    "status": "todo",
    "creator_email": "admin@kmrl.gov.in",
    "assignee_email": "ops.staff@kmrl.gov.in",
    "priority": 5,
    "category": "SAFETY",
    "due_date": "2025-12-15T23:59:59Z",
    "created_at": "2025-12-09T12:00:00Z",
    "updated_at": "2025-12-09T12:00:00Z",
    "metadata": {}
  },
  "message": "Task created successfully"
}
```

**Task Status State Machine:**
```
todo → assigned → in_progress → submitted → approved/rejected
```

**Status Transitions:**
- `todo`: Initial state after creation
- `assigned`: Manager assigns task to staff member
- `in_progress`: Staff member starts working on task
- `submitted`: Staff member completes and submits task
- `approved`: Department head approves completed task
- `rejected`: Department head rejects task (returns to in_progress)

**cURL Example:**
```bash
curl -X POST http://localhost:8001/api/tasks \
  -H "Authorization: Bearer demo:admin-001:admin" \
  -H "Content-Type: application/json" \
  -d '{
    "document_id": "doc-uuid-123",
    "title": "Review Safety Report",
    "description": "Review monthly safety report",
    "creator_email": "admin@kmrl.gov.in",
    "assignee_email": "ops.staff@kmrl.gov.in",
    "priority": 5
  }'
```

---

#### GET /api/tasks

List tasks with optional filtering.

**Authentication:** Required (User/Admin)

**Query Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `document_id` | string (UUID) | Filter by document ID |
| `status` | string | Filter by status (todo/assigned/in_progress/submitted/approved/rejected) |
| `creator_email` | string | Filter by creator email |
| `assignee_email` | string | Filter by assignee email |
| `priority_min` | integer | Minimum priority (1-10) |
| `priority_max` | integer | Maximum priority (1-10) |
| `limit` | integer | Max results (default: 50, max: 100) |
| `offset` | integer | Pagination offset (default: 0) |

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "task-uuid-456",
      "document_id": "doc-uuid-123",
      "title": "Review Safety Report",
      "status": "in_progress",
      "creator_email": "admin@kmrl.gov.in",
      "assignee_email": "ops.staff@kmrl.gov.in",
      "priority": 5,
      "created_at": "2025-12-09T12:00:00Z",
      "updated_at": "2025-12-09T14:30:00Z"
    }
  ],
  "total": 1,
  "message": "Tasks retrieved successfully"
}
```

**cURL Example:**
```bash
curl -X GET "http://localhost:8001/api/tasks?status=in_progress&assignee_email=ops.staff@kmrl.gov.in" \
  -H "Authorization: Bearer demo:staff-001:user"
```

---

#### GET /api/tasks/{task_id}

Get task details by ID.

**Authentication:** Required (User/Admin)

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "task-uuid-456",
    "document_id": "doc-uuid-123",
    "title": "Review Safety Report",
    "description": "Review and approve the monthly safety inspection report",
    "status": "submitted",
    "creator_email": "admin@kmrl.gov.in",
    "assignee_email": "ops.staff@kmrl.gov.in",
    "priority": 5,
    "category": "SAFETY",
    "due_date": "2025-12-15T23:59:59Z",
    "completed_at": "2025-12-09T16:45:00Z",
    "created_at": "2025-12-09T12:00:00Z",
    "updated_at": "2025-12-09T16:45:00Z",
    "metadata": {}
  },
  "message": "Task retrieved successfully"
}
```

---

#### PATCH /api/tasks/{task_id}/status

Update task status (state transition).

**Authentication:** Required (User/Admin)

**Role Requirements:**
- `todo` → `assigned`: Manager only (`md@kmrl.gov.in`)
- `assigned` → `in_progress`: Assignee only
- `in_progress` → `submitted`: Assignee only
- `submitted` → `approved`/`rejected`: Department head only
- `rejected` → `in_progress`: Assignee only

**Request Body:**
```json
{
  "status": "in_progress",
  "notes": "Started working on this task"
}
```

**Parameters:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `status` | string | Yes | New status (must be valid transition) |
| `notes` | string | No | Optional transition notes |

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "task-uuid-456",
    "status": "in_progress",
    "updated_at": "2025-12-09T14:30:00Z"
  },
  "message": "Task status updated successfully"
}
```

**Error Codes:**
- `400`: Invalid status transition (e.g., `todo` → `approved` not allowed)
- `403`: User lacks permission for this transition (e.g., non-manager trying to assign)
- `404`: Task not found

**cURL Example:**
```bash
curl -X PATCH http://localhost:8001/api/tasks/task-uuid-456/status \
  -H "Authorization: Bearer demo:staff-001:user" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "in_progress",
    "notes": "Started working on this task"
  }'
```

---

#### PATCH /api/tasks/{task_id}/assign

Assign task to a user.

**Authentication:** Required (Manager only)

**Role Requirements:** Only managers (`md@kmrl.gov.in`) can assign tasks

**Request Body:**
```json
{
  "assignee_email": "ops.staff@kmrl.gov.in"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "task-uuid-456",
    "assignee_email": "ops.staff@kmrl.gov.in",
    "status": "assigned",
    "updated_at": "2025-12-09T13:00:00Z"
  },
  "message": "Task assigned successfully"
}
```

**cURL Example:**
```bash
curl -X PATCH http://localhost:8001/api/tasks/task-uuid-456/assign \
  -H "Authorization: Bearer demo:manager-001:admin" \
  -H "Content-Type: application/json" \
  -d '{"assignee_email": "ops.staff@kmrl.gov.in"}'
```

---

#### DELETE /api/tasks/{task_id}

Delete a task.

**Authentication:** Required (Admin only)

**Role Requirements:** Only admins can delete tasks

**Response:**
```json
{
  "success": true,
  "message": "Task deleted successfully"
}
```

**cURL Example:**
```bash
curl -X DELETE http://localhost:8001/api/tasks/task-uuid-456 \
  -H "Authorization: Bearer demo:admin-001:admin"
```

---

#### GET /api/tasks/{task_id}/events

Get task event timeline (audit log).

**Authentication:** Required (User/Admin)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "event-uuid-789",
      "task_id": "task-uuid-456",
      "event_type": "created",
      "actor_email": "admin@kmrl.gov.in",
      "old_status": null,
      "new_status": "todo",
      "notes": "Task created",
      "created_at": "2025-12-09T12:00:00Z"
    },
    {
      "id": "event-uuid-790",
      "task_id": "task-uuid-456",
      "event_type": "assigned",
      "actor_email": "md@kmrl.gov.in",
      "old_status": "todo",
      "new_status": "assigned",
      "metadata": {
        "assignee_email": "ops.staff@kmrl.gov.in"
      },
      "created_at": "2025-12-09T13:00:00Z"
    },
    {
      "id": "event-uuid-791",
      "task_id": "task-uuid-456",
      "event_type": "status_changed",
      "actor_email": "ops.staff@kmrl.gov.in",
      "old_status": "assigned",
      "new_status": "in_progress",
      "notes": "Started working on this task",
      "created_at": "2025-12-09T14:30:00Z"
    }
  ],
  "message": "Task events retrieved successfully"
}
```

**Event Types:**
- `created`: Task created
- `assigned`: Task assigned to user
- `status_changed`: Status transition
- `updated`: Task details updated
- `deleted`: Task deleted

**cURL Example:**
```bash
curl -X GET http://localhost:8001/api/tasks/task-uuid-456/events \
  -H "Authorization: Bearer demo:admin-001:admin"
```

---
