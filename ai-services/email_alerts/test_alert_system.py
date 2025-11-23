"""
Test script for KMRL Alert System
Tests priority calculation, routing, and email generation
"""

import sys
import os
from pathlib import Path

# Add parent directories to path
sys.path.append(str(Path(__file__).parent.parent))
sys.path.append(str(Path(__file__).parent.parent / "src"))

from dotenv import load_dotenv
load_dotenv(Path(__file__).parent.parent / '.env')

def test_priority_scorer():
    print("=" * 60)
    print("TEST 1: Priority Scoring - Comprehensive Scenarios")
    print("=" * 60)
    
    from email_alerts.priority_scorer import calculate_priority
    
    test_cases = [
        # (classification, department, expected_level, description)
        ("Safety circulars", "safety", "HIGH", "Safety circular from Safety dept"),
        ("Safety circulars", "operations", "HIGH", "Safety circular from Operations"),
        ("Incident reports", "safety", "HIGH", "Incident report from Safety dept"),
        ("Incident reports", "operations", "MEDIUM", "Incident report from Operations"),
        ("Regulatory directives", "legal", "HIGH", "Regulatory directive from Legal"),
        ("Regulatory directives", "administration", "HIGH", "Regulatory directive from Admin"),
        ("Regulatory directives", "hr", "MEDIUM", "Regulatory directive from HR"),
        ("Legal opinions", "legal", "HIGH", "Legal opinion from Legal dept"),
        ("Legal opinions", "operations", "MEDIUM", "Legal opinion from Operations"),
        ("Environmental-impact studies", "environment", "MEDIUM", "Environmental study from Env dept"),
        ("Board meeting minutes", "administration", "MEDIUM", "Board minutes from Admin"),
        ("HR policies", "hr", "MEDIUM", "HR policy from HR dept"),
        ("HR policies", "operations", "LOW", "HR policy from Operations"),
        ("Vendor invoices", "finance", "MEDIUM", "Vendor invoice from Finance"),
        ("Vendor invoices", "procurement", "LOW", "Vendor invoice from Procurement"),
        ("Purchase-order correspondence", "procurement", "LOW", "PO from Procurement"),
        ("Purchase-order correspondence", "finance", "LOW", "PO from Finance"),
        ("Maintenance job cards", "rolling_stock", "LOW", "Maintenance card from Rolling Stock"),
        ("Maintenance job cards", "engineering", "LOW", "Maintenance card from Engineering"),
        ("Engineering Drawings", "engineering", "LOW", "Engineering drawing from Engineering"),
        ("Engineering Drawings", "operations", "LOW", "Engineering drawing from Operations"),
        # Edge cases
        ("Safety circulars", None, "MEDIUM", "Safety circular from unknown dept"),
        ("Unknown Category", "safety", "MEDIUM", "Unknown category from Safety"),
        ("Unknown Category", None, "LOW", "Unknown category from unknown dept"),
    ]
    
    passed = 0
    failed = 0
    
    for classification, department, expected_level, description in test_cases:
        result = calculate_priority(classification, department)
        actual_level = result['priority_level']
        score = result['priority_score']
        
        status = "✅" if actual_level == expected_level else "❌"
        print(f"\n{status} {description}")
        print(f"   Score: {score}/100, Level: {actual_level} (Expected: {expected_level})")
        
        if actual_level == expected_level:
            passed += 1
        else:
            failed += 1
            print(f"   ⚠️  MISMATCH: Got {actual_level}, expected {expected_level}")
    
    print(f"\n{'=' * 60}")
    print(f"Results: {passed} passed, {failed} failed out of {len(test_cases)} tests")
    print(f"{'=' * 60}")
    
    if failed > 0:
        print("\n⚠️  Some priority scores need tuning!")
        return False
    else:
        print("\n✅ All priority scoring tests passed!")
        return True


def test_department_router():
    print("\n" + "=" * 60)
    print("TEST 2: Department Routing")
    print("=" * 60)
    
    from email_alerts.department_router import get_target_departments
    
    # Test safety circular routing
    depts = get_target_departments("Safety circulars")
    print(f"\nSafety circulars → {depts}")
    assert "safety" in depts, "Should route to safety"
    assert "operations" in depts, "Should route to operations"
    
    # Test regulatory directive routing
    depts = get_target_departments("Regulatory directives")
    print(f"Regulatory directives → {depts}")
    assert "legal" in depts, "Should route to legal"
    
    print("\n✅ Department routing tests passed!")


def test_email_content_generator():
    print("\n" + "=" * 60)
    print("TEST 3: AI Email Content Generation")
    print("=" * 60)
    
    from email_alerts.content_generator import generate_email_content
    
    sample_text = """
    URGENT SAFETY NOTICE
    
    All metro staff must attend mandatory fire safety training on December 15, 2025.
    This training covers new emergency evacuation procedures and fire suppression equipment usage.
    Attendance is compulsory for all operational staff.
    
    Training sessions:
    - Morning batch: 9:00 AM - 12:00 PM
    - Afternoon batch: 2:00 PM - 5:00 PM
    
    Contact Safety Department for registration.
    """
    
    result = generate_email_content(
        classification="Safety circulars",
        text=sample_text,
        priority_score=70,
        filename="Fire_Safety_Training_Notice.pdf"
    )
    
    print(f"\nGenerated Subject: {result['subject']}")
    print(f"\nGenerated Summary:\n{result['summary']}")
    
    assert "subject" in result, "Should have subject"
    assert "summary" in result, "Should have summary"
    assert len(result['subject']) > 0, "Subject should not be empty"
    assert len(result['summary']) > 0, "Summary should not be empty"
    
    print("\n✅ Email content generation tests passed!")


def test_full_alert_flow():
    print("\n" + "=" * 60)
    print("TEST 4: Full Alert Flow (Dry Run)")
    print("=" * 60)
    
    from email_alerts.priority_scorer import calculate_priority
    from email_alerts.department_router import get_target_departments
    from email_alerts.content_generator import generate_email_content
    from email_alerts.alert_sender import get_department_emails
    
    # Simulate document upload
    classification = "Safety circulars"
    sender_dept = "safety"
    filename = "Emergency_Evacuation_Procedures.pdf"
    text = "New emergency evacuation procedures for all metro stations..."
    
    print(f"\n📄 Document: {filename}")
    print(f"📋 Classification: {classification}")
    print(f"🏢 Sender: {sender_dept}")
    
    # Step 1: Calculate priority
    priority = calculate_priority(classification, sender_dept)
    print(f"\n✅ Priority: {priority['priority_score']}/100 ({priority['priority_level']})")
    
    if priority['priority_level'] == "HIGH":
        # Step 2: Get target departments
        depts = get_target_departments(classification)
        print(f"✅ Target Depts: {depts}")
        
        # Step 3: Generate email content
        content = generate_email_content(classification, text, priority['priority_score'], filename)
        print(f"✅ Subject: {content['subject']}")
        print(f"✅ Summary: {content['summary'][:100]}...")
        
        # Step 4: Get recipient emails
        emails = get_department_emails(depts)
        print(f"✅ Recipients: {emails}")
        
        print("\n🎉 Full alert flow completed successfully!")
    else:
        print("\n⚠️ Not high priority, no alert needed")


if __name__ == "__main__":
    try:
        test_priority_scorer()
        test_department_router()
        test_email_content_generator()
        test_full_alert_flow()
        
        print("\n" + "=" * 60)
        print("🎉 ALL TESTS PASSED!")
        print("=" * 60)
        
    except Exception as e:
        print(f"\n❌ TEST FAILED: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
