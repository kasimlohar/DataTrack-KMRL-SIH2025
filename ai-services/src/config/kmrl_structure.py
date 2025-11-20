"""
KMRL Organization Structure
Based on problem statement - actual departments and roles
"""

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
