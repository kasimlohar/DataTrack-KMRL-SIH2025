"""
KMRL Organization Structure
Enhanced with constants from backend configuration
Based on problem statement - actual departments and roles
"""

# ==============================================
# DEPARTMENTS & ROLES
# ==============================================

# KMRL Departments (from problem statement document types)
DEPARTMENTS = [
    {"value": "operations", "label": "Operations & Train Services"},
    {"value": "engineering", "label": "Engineering & Infrastructure"},
    {"value": "rolling_stock", "label": "Rolling Stock & Maintenance"},
    {"value": "procurement", "label": "Procurement & Supply Chain"},
    {"value": "finance", "label": "Finance & Accounts"},
    {"value": "hr", "label": "Human Resources"},
    {"value": "safety", "label": "Safety & Security"},
    {"value": "legal", "label": "Legal & Compliance"},
    {"value": "environment", "label": "Environment & Sustainability"},
    {"value": "administration", "label": "Administration"},
]

# KMRL Roles (from problem statement hierarchy)
ROLES = [
    {"value": "staff", "label": "Front-line Staff"},
    {"value": "engineer", "label": "Engineer"},
    {"value": "manager", "label": "Manager"},
    {"value": "director", "label": "Director"},
    {"value": "executive", "label": "Executive"},
]

# Document type to department mapping
DOCUMENT_TO_DEPARTMENT = {
    "Engineering drawings": "engineering",
    "Maintenance job cards": "rolling_stock",
    "Incident reports": "safety",
    "Vendor invoices": "finance",
    "Purchase-order correspondence": "procurement",
    "Regulatory directives": "legal",
    "Environmental-impact studies": "environment",
    "Safety circulars": "safety",
    "HR policies": "hr",
    "Legal opinions": "legal",
    "Board meeting minutes": "administration",
}

# ==============================================
# DOCUMENT CATEGORIES
# ==============================================

DOCUMENT_CATEGORIES = [
    "ENGINEERING",
    "MAINTENANCE",
    "SAFETY",
    "FINANCIAL",
    "REGULATORY",
    "HR",
    "LEGAL",
    "OPERATIONAL"
]

# Category descriptions for classification
CATEGORY_DESCRIPTIONS = {
    "ENGINEERING": "Technical documents, drawings, specifications, project reports",
    "MAINTENANCE": "Maintenance schedules, repair logs, equipment manuals",
    "SAFETY": "Safety reports, incident reports, compliance documents, audits",
    "FINANCIAL": "Invoices, budgets, financial statements, purchase orders",
    "REGULATORY": "Government correspondence, permits, licenses, legal notices",
    "HR": "Employee documents, policies, announcements, training materials",
    "LEGAL": "Contracts, agreements, legal correspondence",
    "OPERATIONAL": "Operations manuals, procedures, schedules, daily reports"
}

# ==============================================
# PRIORITY LEVELS
# ==============================================

PRIORITY_LEVELS = {
    "CRITICAL": 10,
    "HIGH": 8,
    "MEDIUM": 5,
    "LOW": 3,
    "ROUTINE": 1
}

PRIORITY_DESCRIPTIONS = {
    "CRITICAL": "Emergency, safety incidents, legal deadlines, system failures",
    "HIGH": "Urgent requests, compliance deadlines within 7 days, executive communications",
    "MEDIUM": "Standard business requests, routine reports, general correspondence",
    "LOW": "Informational documents, archives, non-time-sensitive items",
    "ROUTINE": "General notices, newsletters, FYI documents"
}

# ==============================================
# KEYWORDS FOR CLASSIFICATION
# ==============================================

HIGH_URGENCY_KEYWORDS = [
    "urgent", "critical", "emergency", "immediate", "asap",
    "deadline", "priority", "important", "attention", "alert",
    "time-sensitive", "action required", "respond immediately"
]

SAFETY_KEYWORDS = [
    "safety", "incident", "accident", "hazard", "risk",
    "compliance", "violation", "inspection", "audit",
    "injury", "damage", "fire", "evacuation", "security breach"
]

FINANCIAL_KEYWORDS = [
    "invoice", "payment", "budget", "cost", "expense",
    "purchase", "order", "quotation", "tender", "procurement",
    "financial", "accounting", "revenue", "expenditure"
]

ENGINEERING_KEYWORDS = [
    "design", "drawing", "specification", "technical", "blueprint",
    "construction", "infrastructure", "civil", "electrical", "mechanical",
    "project", "engineering", "structure", "system"
]

MAINTENANCE_KEYWORDS = [
    "maintenance", "repair", "inspection", "service", "preventive",
    "corrective", "breakdown", "equipment", "machinery", "rolling stock",
    "overhaul", "replacement", "calibration"
]

HR_KEYWORDS = [
    "employee", "staff", "recruitment", "training", "payroll",
    "leave", "attendance", "performance", "appraisal", "personnel",
    "policy", "grievance", "promotion", "transfer"
]

LEGAL_KEYWORDS = [
    "contract", "agreement", "legal", "litigation", "dispute",
    "clause", "terms", "conditions", "liability", "compliance",
    "regulation", "law", "court", "attorney", "counsel"
]

REGULATORY_KEYWORDS = [
    "regulatory", "compliance", "license", "permit", "approval",
    "government", "directive", "mandate", "authority", "certification",
    "standard", "guideline", "policy", "regulation"
]

# Combined keyword mapping for classification
CATEGORY_KEYWORDS = {
    "ENGINEERING": ENGINEERING_KEYWORDS,
    "MAINTENANCE": MAINTENANCE_KEYWORDS,
    "SAFETY": SAFETY_KEYWORDS,
    "FINANCIAL": FINANCIAL_KEYWORDS,
    "REGULATORY": REGULATORY_KEYWORDS,
    "HR": HR_KEYWORDS,
    "LEGAL": LEGAL_KEYWORDS,
    "OPERATIONAL": ["operation", "procedure", "schedule", "report", "daily", "routine"]
}

# ==============================================
# LANGUAGE SUPPORT
# ==============================================

SUPPORTED_LANGUAGES = ["en", "ml"]  # English and Malayalam
LANGUAGE_NAMES = {
    "en": "English",
    "ml": "Malayalam"
}

# ==============================================
# PROCESSING LIMITS
# ==============================================

MAX_TEXT_LENGTH = 100000  # Characters for processing
MAX_KEYWORDS_PER_CATEGORY = 50
MIN_KEYWORD_MATCH_THRESHOLD = 2  # Minimum keyword matches for classification
