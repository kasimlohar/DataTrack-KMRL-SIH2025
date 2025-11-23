"""
Department Routing Service for KMRL Alert System
Determines which departments should receive alerts based on document classification
"""

from typing import List

# Department routing map - which departments get alerted for each document type
ROUTING_MAP = {
    "Safety circulars": ["operations", "engineering", "rolling_stock", "safety"],
    "Incident reports": ["safety", "operations", "administration"],
    "Regulatory directives": ["legal", "administration", "safety", "operations", "engineering"],  # All managers
    "Legal opinions": ["legal", "administration"],
    "Environmental-impact studies": ["environment", "engineering", "administration"],
    "Board meeting minutes": ["administration"],  # Directors/executives
    "HR policies": ["hr", "operations", "engineering", "rolling_stock", "procurement", "finance", "safety", "legal", "environment", "administration"],  # All departments
    "Vendor invoices": ["finance", "procurement"],
    "Purchase-order correspondence": ["procurement", "finance"],
    "Maintenance job cards": ["rolling_stock", "engineering"],
    "Engineering Drawings": ["engineering", "operations"],
}


def get_target_departments(classification: str) -> List[str]:
    """
    Determine which departments should receive alerts based on document classification
    
    Args:
        classification: Document classification category
        
    Returns:
        List of department codes that should receive alerts
    """
    print(f"[ROUTING] Getting target departments for classification='{classification}'")
    
    # Get departments from routing map
    departments = ROUTING_MAP.get(classification, ["administration"])  # Default to admin
    
    print(f"[ROUTING] ✅ Target departments: {departments}")
    
    return departments
