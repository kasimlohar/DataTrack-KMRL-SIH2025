# Document Deadline Reminder System

## Overview

The Document Deadline Reminder System automatically monitors document deadlines and sends proactive email notifications to users before deadlines expire. This helps ensure timely action on important documents.

## Features

- ✅ Set deadlines for any document
- ✅ Configurable reminder period (1-30 days before deadline)
- ✅ Automatic email notifications to document owner and relevant departments
- ✅ Beautiful HTML email templates with urgency indicators
- ✅ Background task scheduler (runs every hour)
- ✅ Dashboard view of upcoming deadlines
- ✅ Priority-based recipient routing
- ✅ Prevents duplicate reminders

## Architecture

### Components

1. **Schema Extensions** (`schemas/documents.py`)
   - Added `deadline`, `reminder_sent`, `reminder_days_before` fields to DocumentMetadata
   - New request/response schemas for deadline management

2. **Deadline Reminder Service** (`services/deadline_reminder_service.py`)
   - Queries documents with upcoming deadlines
   - Calculates when to send reminders
   - Manages recipient selection based on document category and priority
   - Marks reminders as sent to prevent duplicates

3. **Email Templates** (`services/notification_service.py`)
   - Beautiful HTML email with urgency indicators
   - Color-coded based on days until deadline (Red: ≤1 day, Orange: ≤3 days, Blue: >3 days)
   - Includes document details, summary, and direct link

4. **Background Task Manager** (`utils/background_tasks.py`)
   - Runs periodic checks (every 1 hour)
   - Uses asyncio for non-blocking execution
   - Graceful startup/shutdown with FastAPI lifespan

5. **API Endpoints** (`routers/documents.py`)
   - Set/update deadline: `PUT /api/documents/{id}/deadline`
   - Get deadline info: `GET /api/documents/{id}/deadline`
   - Remove deadline: `DELETE /api/documents/{id}/deadline`
   - View upcoming deadlines: `GET /api/documents/deadlines/upcoming`
   - Manual trigger (admin): `POST /api/documents/deadlines/check-reminders`

## Database Schema

```sql
ALTER TABLE documents ADD COLUMN deadline TIMESTAMPTZ;
ALTER TABLE documents ADD COLUMN reminder_sent BOOLEAN DEFAULT FALSE;
ALTER TABLE documents ADD COLUMN reminder_days_before INTEGER DEFAULT 3;

CREATE INDEX idx_documents_deadline ON documents(deadline)
WHERE deadline IS NOT NULL;

CREATE INDEX idx_documents_deadline_reminder
ON documents(deadline, reminder_sent)
WHERE deadline IS NOT NULL AND reminder_sent = FALSE;
```

## API Usage

### Set a Deadline

```bash
PUT /api/documents/{document_id}/deadline
Content-Type: application/json
Authorization: Bearer demo:alice:user

{
  "deadline": "2025-12-15T17:00:00Z",
  "reminder_days_before": 3
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "document_id": "abc123",
    "deadline": "2025-12-15T17:00:00Z",
    "reminder_days_before": 3,
    "reminder_date": "2025-12-12T17:00:00Z"
  },
  "message": "Deadline set successfully. Reminder will be sent on 2025-12-12"
}
```

### Get Deadline Information

```bash
GET /api/documents/{document_id}/deadline
Authorization: Bearer demo:alice:user
```

**Response:**
```json
{
  "success": true,
  "data": {
    "document_id": "abc123",
    "has_deadline": true,
    "deadline": "2025-12-15T17:00:00Z",
    "reminder_days_before": 3,
    "reminder_date": "2025-12-12T17:00:00Z",
    "reminder_sent": false,
    "days_until_deadline": 6,
    "is_overdue": false
  }
}
```

### View Upcoming Deadlines

```bash
GET /api/documents/deadlines/upcoming?days_ahead=7
Authorization: Bearer demo:alice:user
```

**Response:**
```json
{
  "success": true,
  "data": {
    "upcoming_deadlines": [
      {
        "document_id": "abc123",
        "title": "Budget Approval Document",
        "category": "FINANCIAL",
        "priority": 8,
        "deadline": "2025-12-15T17:00:00Z",
        "days_until_deadline": 6,
        "is_overdue": false,
        "summary": "Annual budget approval required..."
      }
    ],
    "total": 1,
    "days_ahead": 7
  }
}
```

### Remove Deadline

```bash
DELETE /api/documents/{document_id}/deadline
Authorization: Bearer demo:alice:user
```

### Manual Trigger (Admin Only)

```bash
POST /api/documents/deadlines/check-reminders
Authorization: Bearer demo:admin:admin
```

## Reminder Logic

The system sends reminders when:
1. Document has a deadline set
2. Current time ≥ (deadline - reminder_days_before)
3. Current time < deadline
4. Reminder has not been sent yet (`reminder_sent = false`)

After sending, the system marks `reminder_sent = true` to prevent duplicates.

## Email Recipients

Recipients are determined by:

1. **Document Owner** - Always receives reminder
2. **Department Users** - Based on document category:
   - SAFETY → Safety & Operations departments
   - ENGINEERING → Engineering department
   - FINANCIAL → Finance department
   - MAINTENANCE → Maintenance department
   - HR → HR department
   - LEGAL → Legal department
   - OPERATIONAL → Operations department

3. **Managers/Supervisors** - In relevant departments
4. **Executives** - For high-priority documents (priority ≥ 8)

## Background Task Schedule

- **Check Interval:** Every 1 hour (3600 seconds)
- **Startup:** Automatically starts with FastAPI application
- **Shutdown:** Gracefully stops when application shuts down

To modify the interval, edit `backend/src/utils/background_tasks.py`:

```python
deadline_task = asyncio.create_task(
    self._run_periodic_task(
        self._deadline_reminder_task,
        interval_seconds=3600,  # Change this value
        task_name="deadline_reminders"
    )
)
```

## Email Template

The reminder email includes:
- **Urgency banner** (color-coded by days remaining)
- **Document details** (title, category, priority, deadline)
- **Summary** (if available)
- **Action required notice**
- **Direct link** to view document
- **Professional KMRL branding**

### Urgency Levels

- **URGENT** (Red) - ≤1 day until deadline
- **HIGH PRIORITY** (Orange) - ≤3 days until deadline
- **REMINDER** (Blue) - >3 days until deadline

## Configuration

Environment variables in `.env`:

```env
# Email settings (required for reminders)
RESEND_API_KEY=re_xxx
FROM_EMAIL=onboarding@resend.dev
FRONTEND_URL=http://localhost:3000

# Email notification settings
ENABLE_EMAIL_NOTIFICATIONS=true
EMAIL_BATCH_DELAY=1.0

# Priority thresholds
HIGH_PRIORITY_THRESHOLD=7
CRITICAL_PRIORITY_THRESHOLD=9
```

## Testing

### Test Deadline Creation

```python
import requests

response = requests.put(
    "http://localhost:8001/api/documents/test-doc-123/deadline",
    json={
        "deadline": "2025-12-20T12:00:00Z",
        "reminder_days_before": 1
    },
    headers={"Authorization": "Bearer demo:test:user"}
)
print(response.json())
```

### Manual Trigger Test

```python
response = requests.post(
    "http://localhost:8001/api/documents/deadlines/check-reminders",
    headers={"Authorization": "Bearer demo:admin:admin"}
)
print(response.json())
```

### Check Logs

```bash
# Backend logs will show:
# 🔔 Starting deadline reminder check...
# 📋 Found X documents with upcoming deadlines
# 📧 Sending deadline reminder for document: xxx
# ✅ Deadline reminder sent for document xxx to Y recipients
# 📧 Deadline reminders: X sent, Y failed, Z checked
```

## Migration

Run the database migration:

```bash
# Using psql
psql -h your-db-host -U your-user -d your-database -f backend/migrations/add_deadline_columns.sql

# Or using Supabase SQL Editor
# Copy and paste the contents of add_deadline_columns.sql
```

## Troubleshooting

### Reminders Not Sending

1. **Check email configuration:**
   ```bash
   # Verify RESEND_API_KEY is set
   echo $RESEND_API_KEY
   ```

2. **Check background task is running:**
   - Look for "Starting background tasks..." in startup logs
   - Look for "⏰ Running task: deadline_reminders" every hour

3. **Check deadline is set correctly:**
   ```bash
   GET /api/documents/{document_id}/deadline
   ```

4. **Check reminder_sent flag:**
   - If `reminder_sent = true`, the reminder was already sent
   - Delete and re-create the deadline to reset

### No Documents Found

Ensure:
- Document has `deadline` set (not null)
- `deadline` is in the future
- Current time is past the reminder date
- `reminder_sent = false`

### Email Delivery Issues

Check Resend dashboard:
- Verify domain is configured
- Check email delivery status
- Review bounce/complaint reports

## Future Enhancements

- [ ] Multiple reminder levels (e.g., 7 days, 3 days, 1 day)
- [ ] Custom reminder schedules per document
- [ ] SMS notifications for critical deadlines
- [ ] Escalation to higher management if no action taken
- [ ] Recurring deadlines (monthly reports, etc.)
- [ ] Deadline extension requests workflow
- [ ] Analytics dashboard for deadline compliance
- [ ] Webhook notifications for external systems

## Support

For issues or questions:
- Check application logs
- Review API documentation at `/docs`
- Contact: your-team@kmrl.com
