"""
Priority Scoring Service for KMRL Alert System
Calculates priority score based on document classification and sender department
"""

from typing import Dict, Optional

# Classification scores (40 points max)
CLASSIFICATION_SCORES = {
    "Safety circulars": 40,
    "Incident reports": 35,
    "Regulatory directives": 30,
    "Legal opinions": 25,
    "Environmental-impact studies": 20,
    "Board meeting minutes": 20,
    "HR policies": 15,
    "Vendor invoices": 15,
    "Purchase-order correspondence": 10,
    "Maintenance job cards": 10,
    "Engineering Drawings": 10,
}

# Sender department scores (30 points max)
DEPARTMENT_SCORES = {
    "safety": 30,
    "legal": 25,
    "administration": 25,
    "environment": 20,
    "finance": 15,
    "hr": 15,
    "operations": 10,
    "engineering": 10,
    "rolling_stock": 10,
    "procurement": 10,
}

# Priority thresholds
PRIORITY_HIGH = 50  # 50-100: High priority
PRIORITY_MEDIUM = 30  # 30-49: Medium priority
# 0-29: Low priority


def calculate_priority(
    classification: str,
    sender_department: Optional[str] = None
) -> Dict:
    """
    Calculate priority score for a document
    
    Args:
        classification: Document classification category
        sender_department: Department of the person who uploaded the document
        
    Returns:
        Dictionary with priority_score, priority_level, and breakdown
    """
    print(f"[PRIORITY] Calculating priority for classification='{classification}', dept='{sender_department}'")
    
    # Get classification score
    classification_score = CLASSIFICATION_SCORES.get(classification, 5)  # Default 5 for unknown
    
    # Get department score
    department_score = DEPARTMENT_SCORES.get(sender_department, 5) if sender_department else 5
    
    # Calculate total score
    total_score = classification_score + department_score
    
    # Determine priority level
    if total_score >= PRIORITY_HIGH:
        priority_level = "HIGH"
    elif total_score >= PRIORITY_MEDIUM:
        priority_level = "MEDIUM"
    else:
        priority_level = "LOW"
    
    result = {
        "priority_score": total_score,
        "priority_level": priority_level,
        "breakdown": {
            "classification_score": classification_score,
            "department_score": department_score,
            "classification": classification,
            "sender_department": sender_department or "unknown"
        }
    }
    
    print(f"[PRIORITY] ✅ Score={total_score}, Level={priority_level}")
    
    return result
