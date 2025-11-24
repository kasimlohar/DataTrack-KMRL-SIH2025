# KMRL Alert System Overview

## Problem Statement
KMRL handles hundreds of documents daily across multiple departments. Critical documents like safety notices or regulatory directives often get lost in the system, causing delays in response time. Managers spend hours manually reviewing documents to identify what needs immediate attention.

## Solution: Intelligent Alert System

Our system automatically identifies high-priority documents and instantly notifies relevant stakeholders via email, ensuring critical information reaches the right people immediately.

---

## How It Works

### 1. Priority Scoring (0-100 Points)

When a document is uploaded, we calculate its priority score based on two factors:

#### **Document Classification Score (40 points max)**
Different document types have different urgency levels:

| Document Type | Points | Rationale |
|--------------|--------|-----------|
| Safety Circulars | 40 | Directly impacts passenger & staff safety |
| Incident Reports | 35 | Requires immediate investigation |
| Regulatory Directives | 30 | Legal compliance deadlines |
| Legal Opinions | 25 | Important for decision-making |
| Environmental Studies | 20 | Moderate importance |
| Board Meeting Minutes | 20 | Leadership needs awareness |
| HR Policies | 15 | Affects employees, not urgent |
| Vendor Invoices | 15 | Financial processing |
| Purchase Orders | 10 | Routine operational documents |
| Maintenance Job Cards | 10 | Standard maintenance workflow |
| Engineering Drawings | 10 | Reference documents |

#### **Sender Department Score (30 points max)**
Who uploaded the document also matters:

| Department | Points | Rationale |
|------------|--------|-----------|
| Safety & Security | 30 | Critical safety responsibilities |
| Legal & Compliance | 25 | Regulatory authority |
| Administration | 25 | Executive decisions |
| Environment & Sustainability | 20 | Environmental compliance |
| Finance & Accounts | 15 | Financial oversight |
| Human Resources | 15 | Policy implementation |
| Operations/Engineering/Rolling Stock/Procurement | 10 | Operational departments |

#### **Priority Levels**
- **HIGH (50-100 points)**: Immediate email alert sent
- **MEDIUM (30-49 points)**: In-app notification only (future feature)
- **LOW (0-29 points)**: No alert, stored normally

### Example Scenarios

**Scenario 1: Safety Circular from Safety Department**
- Classification: Safety Circular = 40 points
- Department: Safety = 30 points
- **Total: 70 points → HIGH Priority ✅ Email Alert Sent**

**Scenario 2: Engineering Drawing from Engineering**
- Classification: Engineering Drawing = 10 points
- Department: Engineering = 10 points
- **Total: 20 points → LOW Priority ❌ No Alert**

**Scenario 3: Incident Report from Operations**
- Classification: Incident Report = 35 points
- Department: Operations = 10 points
- **Total: 45 points → MEDIUM Priority (In-app notification in future)**

---

### 2. Smart Department Routing

Not all departments need to know about every document. Our system routes alerts only to relevant stakeholders:

| Document Type | Who Gets Alerted |
|--------------|------------------|
| Safety Circulars | Operations, Engineering, Rolling Stock, Safety |
| Incident Reports | Safety, Operations, Administration |
| Regulatory Directives | Legal, Administration, Safety, Operations, Engineering |
| Legal Opinions | Legal, Administration |
| Environmental Studies | Environment, Engineering, Administration |
| Board Meeting Minutes | Administration (Directors/Executives) |
| HR Policies | All Departments |
| Vendor Invoices | Finance, Procurement |
| Purchase Orders | Procurement, Finance |
| Maintenance Job Cards | Rolling Stock, Engineering |
| Engineering Drawings | Engineering, Operations |

This ensures:
- ✅ Relevant teams get notified immediately
- ✅ No information overload for unrelated departments
- ✅ Faster response times to critical documents

---

### 3. AI-Powered Email Generation

When a HIGH priority document is detected, our AI assistant (powered by Google Gemini) automatically generates:

#### **Smart Subject Lines**
- Includes urgency level (URGENT, HIGH PRIORITY)
- Mentions document type and key details
- Under 60 characters for mobile readability

Examples:
- `URGENT: New Safety Protocol - Action Required by Dec 5`
- `HIGH PRIORITY: Legal Opinion on Contract Dispute`
- `Regulatory Update - Compliance Deadline Nov 30`

#### **Intelligent Summaries**
AI reads the document and creates a 3-4 sentence summary covering:
- **What**: What is this document about?
- **Why**: Why does it matter?
- **When**: Any deadlines or dates mentioned?
- **Action**: What needs to be done?

Example:
> "New emergency evacuation procedures have been issued for all metro stations effective immediately. All station managers must conduct mandatory staff training by December 5, 2025. This update includes revised assembly points and communication protocols during emergencies. Contact Safety Department for training materials."

---

### 4. User Confirmation (10-Second Countdown)

Before sending any email, the system shows a **full-screen confirmation dialog** with:

#### **Alert Dialog Features**
- **10-second countdown timer** with real-time updates
- **Priority badge** with color coding (RED for HIGH, ORANGE for MEDIUM)
- **Email preview**: Subject, summary, recipients, departments
- **Document details**: Filename, classification, uploader
- **Large cancel button** - user can stop the email at any time
- **Auto-dismiss** - dialog closes after sending or cancellation

**User Experience:**
- Alert triggers → Dialog appears immediately
- User reviews details for 10 seconds
- Click "Cancel Alert" → Email blocked, dialog closes
- Let timer reach 0 → Email sends automatically
- **Fully non-blocking** - document upload completes regardless

### 5. Email Delivery

#### **Professional Email Template**
- KMRL-branded header
- Priority indicator with visual warning
- AI-generated summary
- Document details (filename, classification, uploader)
- Attachment (if file < 10MB) or download link

#### **Smart Attachment Handling**
- Files under 10MB: Attached directly to email
- Files over 10MB: Secure download link provided
- Maximum file size: 50MB

#### **Recipient Management**

**Test Mode (Default):**
- Uses hardcoded test email: `lohokanehimanshu@gmail.com`
- Safe for demos and testing

**Production Mode:**
- Automatically queries Supabase: `SELECT email FROM users WHERE department IN ('target_departments')`
- Sends to all users in relevant departments
- Removes duplicate emails
- Example: Safety circular → queries all users where `department IN ('operations', 'engineering', 'rolling_stock', 'safety')`

To switch modes, set `use_test_mode=False` in the function call.

---

## System Performance

### Non-Blocking Design
The alert system runs in the background and **never slows down document uploads**:

| Operation | Time | Impact on Upload |
|-----------|------|------------------|
| Priority Calculation | ~0.1 seconds | ✅ Synchronous (negligible) |
| Department Routing | ~0.05 seconds | ✅ Synchronous (negligible) |
| AI Email Generation | ~1-2 seconds | ❌ Background task (no delay) |
| User Confirmation Dialog | 10 seconds | ❌ User choice (no delay) |
| Email Sending | ~1-3 seconds | ❌ Background task (no delay) |

**Total delay to user: ~0.15 seconds** (essentially zero)

**Countdown Feature:**
- User sees full-screen dialog with 10-second timer
- Can cancel at any time during countdown
- Upload completes immediately regardless of alert status
- Multiple uploads work simultaneously without interference

Even if 15 documents are uploaded simultaneously:
- Document 1-15 all process normally
- Document 3 (if HIGH priority) triggers background alert
- Other documents continue unaffected
- Alert email sent while documents 4-15 still processing

---

## Benefits for KMRL

### For Stakeholders
- ✅ **No more missed critical documents**
- ✅ **Instant awareness of safety issues**
- ✅ **Never miss compliance deadlines**
- ✅ **Zero manual document monitoring**

### For Organization
- ✅ **Faster incident response time**
- ✅ **Improved regulatory compliance**
- ✅ **Reduced information latency**
- ✅ **Better cross-department coordination**

### For System
- ✅ **Fully automated - zero human intervention**
- ✅ **Scalable - handles any document volume**
- ✅ **Non-blocking - zero performance impact**
- ✅ **Intelligent - learns from document content**

---

## Future Enhancements

1. **In-App Notifications**: Real-time browser notifications for MEDIUM priority documents
2. **SMS Alerts**: Emergency SMS for CRITICAL safety incidents (score > 80)
3. **Read Receipts**: Track which stakeholders have acknowledged the alert
4. **False Positive Learning**: System learns from user feedback to improve accuracy
5. **Custom Alert Rules**: Departments can set custom triggers and keywords

---

## Database Integration

### Priority Score Storage
Every document's priority score is automatically saved to the database:

```sql
ALTER TABLE documents ADD COLUMN priority_score INTEGER;
```

**Benefits:**
- ✅ **Analytics Dashboard**: Track high-priority document trends over time
- ✅ **Department Insights**: See which departments handle critical documents
- ✅ **Performance Metrics**: Measure average priority scores by category
- ✅ **Historical Analysis**: Query past priority distributions

**Example Queries:**
```sql
-- Find all high-priority documents from last week
SELECT filename, priority_score, classification, uploaded_by_department
FROM documents
WHERE priority_score >= 50
  AND created_at >= NOW() - INTERVAL '7 days'
ORDER BY priority_score DESC;

-- Average priority by department
SELECT uploaded_by_department, 
       AVG(priority_score) as avg_priority,
       COUNT(*) as doc_count
FROM documents
GROUP BY uploaded_by_department
ORDER BY avg_priority DESC;
```

### Upload Source Tracking
The `sent_by_method` field tracks how documents enter the system:

**Current Values:**
- `user portal` - Uploaded via web interface (current implementation)
- `sharepoint` - Synced from SharePoint (future)
- `email cc` - Forwarded to documents@kmrl.in (future)
- `api integration` - Third-party API uploads (future)

**Use Cases:**
- ✅ **Audit Trail**: Know the origin of every document
- ✅ **Integration Analytics**: Track which channels are most used
- ✅ **Source-Based Routing**: Different workflows for different sources

---

## Technical Stack
- **Priority Scoring**: Python rules engine (calculate_priority)
- **AI Content Generation**: Google Gemini 2.0 Flash
- **Email Service**: Resend API (alerts@lohokane.in)
- **Background Processing**: FastAPI BackgroundTasks (non-blocking)
- **Database**: Supabase PostgreSQL (priority_score + sent_by_method storage)
- **Frontend**: React Dialog with 10-second countdown timer

---

*Built for SIH 2025 - Smart India Hackathon*
