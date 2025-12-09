# Deadline Reminder System - Quick Start Guide

## Setup

### 1. Run Database Migration

```bash
# Connect to your Supabase database or PostgreSQL
psql -h your-db-host -U your-user -d your-database -f backend/migrations/add_deadline_columns.sql
```

Or use Supabase SQL Editor and run:
```sql
-- Copy contents from backend/migrations/add_deadline_columns.sql
```

### 2. Verify Email Configuration

Ensure these environment variables are set in your `.env`:

```env
RESEND_API_KEY=re_your_key_here
FROM_EMAIL=onboarding@resend.dev
FRONTEND_URL=http://localhost:3000
ENABLE_EMAIL_NOTIFICATIONS=true
```

### 3. Restart Backend Server

The background task will start automatically:

```bash
cd backend
python -m uvicorn src.main:app --reload --host 0.0.0.0 --port 8001
```

Look for these startup logs:
```
✅ Resend API initialized
🚀 Starting background tasks...
📋 Starting periodic task: deadline_reminders (interval: 3600s)
✅ Started 1 background task(s)
```

## Usage Examples

### Set a Deadline (3 days reminder)

```bash
curl -X PUT http://localhost:8001/api/documents/doc-123/deadline \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer demo:alice:user" \
  -d '{
    "deadline": "2025-12-20T17:00:00Z",
    "reminder_days_before": 3
  }'
```

### Set a Deadline (1 day reminder - urgent)

```bash
curl -X PUT http://localhost:8001/api/documents/doc-456/deadline \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer demo:bob:manager" \
  -d '{
    "deadline": "2025-12-11T12:00:00Z",
    "reminder_days_before": 1
  }'
```

### Check Document Deadline

```bash
curl http://localhost:8001/api/documents/doc-123/deadline \
  -H "Authorization: Bearer demo:alice:user"
```

### View All Upcoming Deadlines

```bash
curl "http://localhost:8001/api/documents/deadlines/upcoming?days_ahead=7" \
  -H "Authorization: Bearer demo:alice:user"
```

### Remove Deadline

```bash
curl -X DELETE http://localhost:8001/api/documents/doc-123/deadline \
  -H "Authorization: Bearer demo:alice:user"
```

### Manual Trigger (Admin/Manager Only)

```bash
curl -X POST http://localhost:8001/api/documents/deadlines/check-reminders \
  -H "Authorization: Bearer demo:admin:admin"
```

## Testing the Full Flow

### Step 1: Create a Test Document with Deadline Tomorrow

```python
import requests
from datetime import datetime, timedelta

# Set deadline for tomorrow
tomorrow = datetime.utcnow() + timedelta(days=1)

response = requests.put(
    "http://localhost:8001/api/documents/test-doc-001/deadline",
    json={
        "deadline": tomorrow.isoformat() + "Z",
        "reminder_days_before": 1
    },
    headers={"Authorization": "Bearer demo:test:user"}
)
print("Deadline set:", response.json())
```

### Step 2: Manually Trigger Reminder Check

```python
response = requests.post(
    "http://localhost:8001/api/documents/deadlines/check-reminders",
    headers={"Authorization": "Bearer demo:admin:admin"}
)
print("Check triggered:", response.json())
```

### Step 3: Check Your Email

You should receive an email with:
- **Subject:** `[KMRL DataTrack] HIGH PRIORITY: Document Deadline Approaching - test-doc-001`
- **Urgency:** Orange banner (≤3 days)
- **Content:** Document details, deadline date, action button

## Monitoring

### Check Background Task Logs

```bash
# In your backend terminal, you'll see every hour:
⏰ Running task: deadline_reminders
🔔 Starting deadline reminder check...
📋 Found 2 documents with upcoming deadlines
📧 Sending deadline reminder for document: doc-123
✅ Deadline reminder sent for document doc-123 to 3 recipients
📧 Deadline reminders: 2 sent, 0 failed, 2 checked
✅ Task deadline_reminders completed in 2.34s
```

### Verify Database Updates

```sql
-- Check documents with deadlines
SELECT id, filename, deadline, reminder_days_before, reminder_sent
FROM documents
WHERE deadline IS NOT NULL
ORDER BY deadline ASC;

-- Check upcoming reminders (should be sent soon)
SELECT id, filename, deadline,
       deadline - (reminder_days_before || ' days')::INTERVAL as reminder_date,
       reminder_sent
FROM documents
WHERE deadline IS NOT NULL
  AND reminder_sent = FALSE
  AND deadline > NOW();
```

## Frontend Integration (React Example)

```typescript
// Set deadline for a document
const setDeadline = async (documentId: string, deadline: Date, reminderDays: number = 3) => {
  const response = await fetch(`/api/documents/${documentId}/deadline`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      deadline: deadline.toISOString(),
      reminder_days_before: reminderDays
    })
  });
  return response.json();
};

// Get upcoming deadlines for dashboard
const getUpcomingDeadlines = async (daysAhead: number = 7) => {
  const response = await fetch(
    `/api/documents/deadlines/upcoming?days_ahead=${daysAhead}`,
    {
      headers: { 'Authorization': `Bearer ${token}` }
    }
  );
  return response.json();
};

// Display in component
function DeadlinesDashboard() {
  const [deadlines, setDeadlines] = useState([]);

  useEffect(() => {
    getUpcomingDeadlines(7).then(data => {
      setDeadlines(data.data.upcoming_deadlines);
    });
  }, []);

  return (
    <div>
      <h2>Upcoming Deadlines</h2>
      {deadlines.map(doc => (
        <div key={doc.document_id} className={doc.is_overdue ? 'overdue' : ''}>
          <h3>{doc.title}</h3>
          <p>Deadline: {new Date(doc.deadline).toLocaleDateString()}</p>
          <p>Days remaining: {doc.days_until_deadline}</p>
          <span className={`badge priority-${doc.priority}`}>
            Priority: {doc.priority}
          </span>
        </div>
      ))}
    </div>
  );
}
```

## Troubleshooting

### Problem: Reminders not being sent

**Solution:**
1. Check backend is running and background task started
2. Verify email configuration (RESEND_API_KEY)
3. Check document has deadline set and reminder_sent = false
4. Manual trigger: `POST /api/documents/deadlines/check-reminders`

### Problem: Background task not running

**Solution:**
1. Check startup logs for "Starting background tasks..."
2. Verify no errors in lifespan function
3. Restart backend server

### Problem: Emails going to spam

**Solution:**
1. Configure Resend domain verification
2. Add SPF/DKIM records
3. Test with personal email first

### Problem: Duplicate reminders

**Solution:**
- System automatically prevents duplicates with `reminder_sent` flag
- To reset: Delete and recreate the deadline

## Advanced Configuration

### Change Check Interval

Edit `backend/src/utils/background_tasks.py`:

```python
# Check every 30 minutes instead of 1 hour
deadline_task = asyncio.create_task(
    self._run_periodic_task(
        self._deadline_reminder_task,
        interval_seconds=1800,  # 30 minutes
        task_name="deadline_reminders"
    )
)
```

### Customize Email Template

Edit `backend/src/services/notification_service.py` in the `_generate_deadline_email_template` method to modify:
- Colors
- Content
- Branding
- Layout

### Add More Recipient Rules

Edit `backend/src/services/deadline_reminder_service.py` in the `_get_recipients_for_deadline` method to add custom routing logic.

## Success!

You now have a fully functional deadline reminder system that:
- ✅ Automatically monitors deadlines
- ✅ Sends beautiful email notifications
- ✅ Runs in the background
- ✅ Integrates with your existing document system
- ✅ Prevents duplicate notifications
- ✅ Provides comprehensive API endpoints

For detailed documentation, see `DEADLINE_REMINDER_SYSTEM.md`.
