# KMRL Domain Knowledge & Business Rules

## Organization Overview

### About KMRL
- **Full Name**: Kochi Metro Rail Limited
- **Operations Start**: June 2017
- **Location**: Kochi, Kerala, India
- **Length**: ~25.6 km with 22 stations
- **Type**: Elevated rapid transit system
- **Jurisdiction**: Government of Kerala

### Key Stakeholders
- Commissioner of Metro Rail Safety (CMRS)
- Ministry of Housing & Urban Affairs (MoHUA)
- Government of Kerala
- Delhi Metro Rail Corporation (DMRC) - Technical partner
- Various contractors and vendors

## Document Categories

### 1. ENGINEERING Documents
**What**: Technical drawings, specifications, design documents, system documentation

**Examples**:
- Station architectural drawings
- Track alignment plans
- Power system specifications
- Rolling stock technical manuals
- Infrastructure design documents

**Keywords to detect**:
- "drawing", "specification", "design", "DWG", "technical manual"
- "CAD", "blueprint", "schematic", "layout"
- "system design", "electrical", "mechanical"

**Priority Rules**:
- Critical infrastructure changes: Priority 9-10
- Safety-related designs: Priority 8-9
- Routine specifications: Priority 5-7
- Reference documents: Priority 3-5

**Routing**:
- Primary: Engineering Department
- CC: Operations (for operational impact)
- CC: Safety (if safety-related)

### 2. MAINTENANCE Documents
**What**: Job cards, maintenance schedules, repair reports, equipment logs

**Examples**:
- Rolling stock maintenance schedules
- Station equipment servicing logs
- Track inspection reports
- Preventive maintenance plans
- Breakdown reports

**Keywords**:
- "maintenance", "repair", "servicing", "inspection"
- "job card", "work order", "checklist"
- "preventive", "corrective", "breakdown"
- "Maximo" (maintenance management system)

**Priority Rules**:
- Emergency repairs: Priority 9-10
- Critical equipment failure: Priority 8-9
- Scheduled maintenance: Priority 5-6
- Routine inspections: Priority 3-5

**Routing**:
- Primary: Maintenance Department
- CC: Operations
- Escalate to MD if: Service disruption expected

### 3. SAFETY Documents
**What**: Incident reports, safety bulletins, protocols, audit reports

**Examples**:
- Accident/incident reports
- Safety audit findings
- Emergency response protocols
- Safety training materials
- Fire safety documents
- CMRS directives

**Keywords**:
- "safety", "incident", "accident", "hazard"
- "emergency", "evacuation", "fire"
- "CMRS", "safety audit", "risk assessment"
- "injury", "near miss"

**Priority Rules**:
- Fatal/serious injury: Priority 10
- Service-affecting incidents: Priority 9
- Safety violations: Priority 8
- Near misses: Priority 6-7
- Training materials: Priority 4-5

**Routing**:
- Primary: Safety Department
- CC: Managing Director
- CC: Operations, Engineering (depending on nature)
- External: CMRS (for reportable incidents)

### 4. FINANCIAL Documents
**What**: Invoices, purchase orders, budget documents, payment records

**Examples**:
- Vendor invoices
- Purchase orders (PO)
- Budget allocations
- Payment vouchers
- Tender documents
- Financial statements

**Keywords**:
- "invoice", "payment", "PO", "purchase order"
- "budget", "expenditure", "cost"
- "tender", "quotation", "bid"
- "₹", "INR", "amount", "GST"

**Priority Rules**:
- Payment deadlines < 3 days: Priority 9
- Large amounts (>₹10 lakhs): Priority 8
- Routine invoices: Priority 5-6
- Budget documents: Priority 6-7

**Routing**:
- Primary: Finance Department
- CC: Procurement (for POs)
- Approval: CFO (for amounts >₹50 lakhs)

### 5. REGULATORY Documents
**What**: Government directives, compliance requirements, legal notices

**Examples**:
- MoHUA circulars
- CMRS safety directives
- State government notifications
- Environmental compliance documents
- Audit observations

**Keywords**:
- "MoHUA", "Ministry", "Government of Kerala"
- "CMRS", "Commissioner"
- "directive", "circular", "notification"
- "compliance", "regulatory", "statutory"

**Priority Rules**:
- Legal deadlines < 7 days: Priority 10
- Safety-related regulations: Priority 9
- Compliance requirements: Priority 7-8
- Information circulars: Priority 5-6

**Routing**:
- Primary: Legal & Compliance
- CC: Managing Director
- CC: Concerned department based on subject

### 6. HR Documents
**What**: Policies, announcements, personnel documents, training materials

**Examples**:
- Employee policies
- Leave approvals
- Recruitment notifications
- Training schedules
- Performance reviews
- HR circulars

**Keywords**:
- "employee", "HR", "personnel", "staff"
- "leave", "attendance", "payroll"
- "recruitment", "hiring", "training"
- "policy", "circular", "announcement"

**Priority Rules**:
- Urgent HR issues: Priority 8-9
- Policy updates: Priority 6-7
- Training schedules: Priority 5-6
- Routine announcements: Priority 3-4

**Routing**:
- Primary: HR Department
- CC: Department heads (for training)

### 7. LEGAL Documents
**What**: Contracts, agreements, legal opinions, court documents

**Examples**:
- Vendor contracts
- Land acquisition documents
- Legal opinions
- Court notices
- MoUs (Memorandum of Understanding)

**Keywords**:
- "contract", "agreement", "MoU"
- "legal opinion", "advocate", "court"
- "arbitration", "dispute", "claim"
- "terms and conditions", "clause"

**Priority Rules**:
- Court deadlines: Priority 10
- Contract expirations < 30 days: Priority 8-9
- New contracts: Priority 7-8
- Legal opinions: Priority 6-7

**Routing**:
- Primary: Legal Department
- CC: Finance (for contracts)
- CC: Concerned department

### 8. OPERATIONAL Documents
**What**: Service schedules, passenger reports, operational updates

**Examples**:
- Train schedules
- Service disruption reports
- Passenger feedback
- Operational procedures
- Station operations logs

**Keywords**:
- "schedule", "timetable", "service"
- "passenger", "ridership", "footfall"
- "disruption", "delay", "cancellation"
- "operations", "running", "frequency"

**Priority Rules**:
- Service disruptions: Priority 9-10
- Schedule changes: Priority 7-8
- Passenger complaints (major): Priority 6-7
- Routine reports: Priority 4-5

**Routing**:
- Primary: Operations Department
- CC: MD (for major disruptions)
- CC: Customer Relations (for feedback)

## Departments & Roles

### Key Departments
```typescript
enum Department {
  OPERATIONS = 'OPERATIONS',
  ENGINEERING = 'ENGINEERING',
  MAINTENANCE = 'MAINTENANCE',
  SAFETY = 'SAFETY',
  FINANCE = 'FINANCE',
  HR = 'HR',
  LEGAL = 'LEGAL',
  IT = 'IT',
  PROCUREMENT = 'PROCUREMENT',
  CUSTOMER_RELATIONS = 'CUSTOMER_RELATIONS'
}
```

### User Roles
```typescript
enum UserRole {
  ADMIN = 'ADMIN',              // System administrators
  MD = 'MD',                    // Managing Director
  DIRECTOR = 'DIRECTOR',        // Department directors
  MANAGER = 'MANAGER',          // Department managers
  SUPERVISOR = 'SUPERVISOR',    // Team supervisors
  ENGINEER = 'ENGINEER',        // Engineers/specialists
  STAFF = 'STAFF',              // General staff
  CONTRACTOR = 'CONTRACTOR',    // External contractors
  VIEWER = 'VIEWER'             // Read-only access
}
```

### Role-Based Access
```typescript
const documentAccessRules = {
  SAFETY: {
    ADMIN: ['read', 'write', 'delete'],
    MD: ['read', 'write'],
    DIRECTOR: ['read', 'write'],
    SAFETY_MANAGER: ['read', 'write'],
    OTHERS: ['read']
  },
  FINANCIAL: {
    ADMIN: ['read', 'write', 'delete'],
    MD: ['read', 'write', 'approve'],
    CFO: ['read', 'write', 'approve'],
    FINANCE_MANAGER: ['read', 'write'],
    OTHERS: [] // No access unless specifically granted
  },
  ENGINEERING: {
    ENGINEERING_DEPT: ['read', 'write'],
    OPERATIONS_DEPT: ['read'],
    MAINTENANCE_DEPT: ['read'],
    OTHERS: []
  }
};
```

## Priority Scoring Logic

### Priority Calculation
```typescript
function calculateDocumentPriority(
  category: string,
  content: string,
  metadata: any
): number {
  let score = 5; // Base score

  // Urgency keywords
  const urgencyKeywords = [
    'urgent', 'immediate', 'emergency', 'critical', 'asap',
    'breakdown', 'failure', 'accident', 'fatal'
  ];

  const urgencyMatches = urgencyKeywords.filter(keyword =>
    content.toLowerCase().includes(keyword)
  ).length;

  score += Math.min(urgencyMatches * 2, 4);

  // Deadline proximity
  if (metadata.deadline) {
    const daysUntilDeadline = getDaysUntil(metadata.deadline);
    if (daysUntilDeadline <= 3) score += 3;
    else if (daysUntilDeadline <= 7) score += 2;
    else if (daysUntilDeadline <= 14) score += 1;
  }

  // Amount-based (for financial)
  if (category === 'FINANCIAL' && metadata.amount) {
    if (metadata.amount > 10000000) score += 2; // >1 crore
    else if (metadata.amount > 1000000) score += 1; // >10 lakhs
  }

  // Safety-related always high priority
  if (category === 'SAFETY') {
    score = Math.max(score, 8);
  }

  // Regulatory with deadlines
  if (category === 'REGULATORY' && metadata.deadline) {
    score = Math.max(score, 8);
  }

  return Math.min(Math.max(score, 1), 10);
}
```

## Entity Extraction Rules

### Station Names (for Location Extraction)
```typescript
const kmrlStations = [
  'Aluva', 'Pulinchodu', 'Companypady', 'Ambattukavu',
  'Muttom', 'Kalamassery', 'Cochin University', 'Pathadipalam',
  'Edapally', 'Changampuzha Park', 'Palarivattom', 'JLN Stadium',
  'Kaloor', 'Town Hall', 'MG Road', 'Maharajas',
  'Ernakulam South', 'Kadavanthra', 'Elamkulam', 'Vyttila',
  'Thaikoodam', 'Petta'
];
```

### Common KMRL Systems & Equipment
```typescript
const kmrlSystems = [
  // Rolling Stock
  'DMU', 'Metro Train', 'Coach',

  // Signaling
  'CBTC', 'ATP', 'ATO', 'Signal',

  // Power Systems
  'OHE', 'Overhead Equipment', 'Traction Power', 'PSS', 'Rectifier',

  // Station Systems
  'AFC', 'Automatic Fare Collection', 'CCTV', 'PA System',
  'Fire Alarm', 'Escalator', 'Elevator', 'Platform Screen Door', 'PSD',

  // Track
  'Ballastless Track', 'Viaduct', 'Pier'
];
```

## Compliance Requirements

### CMRS (Commissioner of Metro Rail Safety)
- All safety-related incidents must be reported within 24 hours
- Major incidents require immediate notification
- Monthly safety reports mandatory
- Annual safety audit required

### MoHUA (Ministry of Housing & Urban Affairs)
- Quarterly operational reports
- Annual financial statements
- Major policy changes need approval

### Environmental
- Regular environmental impact monitoring
- Noise level compliance
- Waste management documentation

## Business Rules

### Document Retention
```typescript
const retentionPeriods = {
  SAFETY: '10 years',
  FINANCIAL: '7 years',
  REGULATORY: '5 years',
  ENGINEERING: '5 years',
  HR: '3 years',
  OPERATIONAL: '2 years',
  LEGAL: 'Indefinite'
};
```

### Escalation Rules
```typescript
function shouldEscalate(document: Document): boolean {
  // Escalate to MD if:
  return (
    document.priority_score >= 9 ||
    document.category === 'SAFETY' && document.priority_score >= 8 ||
    document.category === 'REGULATORY' && hasLegalDeadline(document) ||
    document.metadata?.amount > 50000000 || // >5 crore
    document.content.includes('service disruption') ||
    document.content.includes('fatal') ||
    document.content.includes('CMRS')
  );
}
```

### Notification Timing
```typescript
function getNotificationUrgency(priority: number): NotificationConfig {
  if (priority >= 9) {
    return {
      immediate: true,
      channels: ['SMS', 'Email', 'Push', 'WhatsApp'],
      retryInterval: 5 * 60 * 1000 // 5 minutes
    };
  } else if (priority >= 7) {
    return {
      immediate: true,
      channels: ['Email', 'Push'],
      retryInterval: 30 * 60 * 1000 // 30 minutes
    };
  } else {
    return {
      immediate: false,
      channels: ['Email'],
      retryInterval: null
    };
  }
}
```

## Language & Format Standards

### Bilingual Requirements
- All public-facing documents: English + Malayalam
- Internal technical documents: English preferred
- Safety protocols: Both languages mandatory
- Financial documents: English with Malayalam summary

### Common Malayalam Terms in Documents
```typescript
const malayalamTerms = {
  'സ്റ്റേഷൻ': 'Station',
  'ട്രെയിൻ': 'Train',
  'സുരക്ഷ': 'Safety',
  'അപകടം': 'Accident',
  'അറ്റകുറ്റപ്പണി': 'Maintenance',
  'യാത്രക്കാർ': 'Passengers',
  'സമയക്രമം': 'Schedule',
  'വൈകല്യം': 'Delay/Disruption'
};
```

## Demo-Specific Test Data

### Sample Documents for Demo
```typescript
const demoDocuments = [
  {
    title: 'Emergency Safety Protocol Update - Malayalam',
    category: 'SAFETY',
    priority: 9,
    language: 'ml',
    content: 'Contains Malayalam safety instructions...'
  },
  {
    title: 'Quarterly Financial Report Q4 FY24',
    category: 'FINANCIAL',
    priority: 7,
    contains: 'Large budget figures, invoice numbers'
  },
  {
    title: 'Vyttila Station Escalator Maintenance - Job Card #12345',
    category: 'MAINTENANCE',
    priority: 6,
    location: 'Vyttila Station'
  },
  {
    title: 'CMRS Safety Audit Compliance Report',
    category: 'REGULATORY',
    priority: 9,
    deadline: '3 days',
    authority: 'CMRS'
  }
];
```

---

**Remember:**
- Safety always comes first
- Regulatory compliance is non-negotiable
- Malayalam support is essential for Kerala context
- Priority scoring directly impacts response time
- Escalation paths must be clear
- KMRL operates in a highly regulated environment
- Documentation retention is legally required
