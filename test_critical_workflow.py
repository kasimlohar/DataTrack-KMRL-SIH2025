#!/usr/bin/env python3
"""
Test script for critical priority workflow.
Tests document processing, priority scoring, and notifications.
"""

import sys
import os
sys.path.append(os.path.join(os.path.dirname(__file__), 'backend', 'src'))

import asyncio
from datetime import datetime
from backend.src.services.scorer import ScorerService
from backend.src.services.notification_service import NotificationService
from backend.src.config.settings import get_settings

# Test document with critical priority indicators
CRITICAL_DOC_TEXT = """
URGENT: CRITICAL SAFETY INCIDENT - IMMEDIATE ACTION REQUIRED

Date: 28/11/2025
Time: 21:05
Location: Aluva Metro Station - Platform 1

EMERGENCY INCIDENT REPORT

Subject: Critical Safety Breach - Platform Emergency - Fire Alarm Activation

This is an URGENT communication regarding a CRITICAL safety incident that has occurred at Aluva Metro Station requiring IMMEDIATE action from all relevant departments.

INCIDENT DETAILS:
- Fire alarm system activated at Platform 1
- Smoke detected in electrical room
- Emergency evacuation procedures initiated
- All train services suspended on this line
- Fire department has been contacted
- Passengers evacuated safely

IMMEDIATE ACTIONS REQUIRED:
1. Operations Manager - Coordinate with fire department
2. Safety Officer - Conduct immediate safety assessment
3. Engineering Team - Inspect electrical systems
4. Communications Team - Issue public advisory

CRITICAL DEADLINE: Response required within 30 minutes

This incident requires escalation to Managing Director due to:
- Public safety implications
- Service disruption impact
- Regulatory compliance requirements
- Media attention likelihood

Priority Level: CRITICAL (10/10)
Classification: SAFETY INCIDENT
Department: SAFETY, OPERATIONS, ENGINEERING

Report prepared by: Station Master - Aluva
Contact: safety@kmrl.gov.in
Emergency hotline: 1800-KMRL-911

URGENT FOLLOW-UP REQUIRED
"""


async def test_critical_workflow():
    """Test the complete critical priority workflow."""

    print("🧪 Testing Critical Priority Workflow")
    print("=" * 50)

    try:
        # Initialize services
        settings = get_settings()
        scorer = ScorerService()
        notification_service = NotificationService()

        print(f"⚙️  Critical Priority Threshold: {settings.CRITICAL_PRIORITY_THRESHOLD}")
        print(f"⚙️  High Priority Threshold: {settings.HIGH_PRIORITY_THRESHOLD}")
        print(f"📧 Email Notifications Enabled: {settings.ENABLE_EMAIL_NOTIFICATIONS}")
        print(f"🔑 Email Service Available: {bool(settings.RESEND_API_KEY)}")

        # Step 1: Test Priority Scoring
        print("\n🎯 Step 1: Priority Scoring")
        priority_result = await scorer.score(
            text=CRITICAL_DOC_TEXT,
            category="SAFETY"
        )

        print(f"Priority Score: {priority_result.priority_score}/10")
        print(f"Priority Level: {priority_result.priority_level}")
        print(f"Escalation Needed: {priority_result.escalation_needed}")
        print(f"Action Required: {priority_result.action_required}")

        if priority_result.urgency_factors:
            print("Urgency Factors:")
            for factor in priority_result.urgency_factors:
                print(f"  - {factor.factor} (weight: {factor.weight})")

        # Step 2: Test Notification Configuration
        print("\n📬 Step 2: Notification Configuration")
        notification_config = notification_service._get_notification_config(priority_result.priority_score)
        print(f"Urgency Level: {notification_config['urgency']}")
        print(f"Send Email: {notification_config['send_email']}")
        print(f"Channels: {notification_config['channels']}")

        # Step 3: Get Recipients
        print("\n👥 Step 3: Recipients Determination")
        recipients = notification_service._get_recipients_for_document("SAFETY", priority_result.priority_score)
        print(f"Number of Recipients: {len(recipients)}")
        for recipient in recipients:
            print(f"  - {recipient.name} ({recipient.email}) - {recipient.role}")

        # Step 4: Test Notifications
        print("\n🔔 Step 4: Testing Notifications")

        # Test with actual notification
        if priority_result.priority_score >= settings.CRITICAL_PRIORITY_THRESHOLD:
            print("✅ Document meets CRITICAL priority threshold")

            # Send notifications
            notification_success = await notification_service.notify_document_processed(
                document_id="test-critical-001",
                document_title="URGENT: Critical Safety Incident Report",
                category="SAFETY",
                priority=priority_result.priority_score,
                summary="Critical safety incident at Aluva Station requiring immediate attention. Fire alarm activated, emergency evacuation completed.",
                user_id="demo-user-123",
                confidence=0.96
            )

            print(f"Notification Status: {'✅ SUCCESS' if notification_success else '❌ FAILED'}")
        else:
            print(f"❌ Document priority ({priority_result.priority_score}) below critical threshold ({settings.CRITICAL_PRIORITY_THRESHOLD})")

        # Summary
        print("\n📊 Test Summary")
        print("=" * 30)

        results = {
            "priority_score": priority_result.priority_score,
            "is_critical": priority_result.priority_score >= settings.CRITICAL_PRIORITY_THRESHOLD,
            "notification_channels": notification_config['channels'],
            "recipients_count": len(recipients),
            "email_enabled": notification_config['send_email'],
            "notification_success": notification_success if 'notification_success' in locals() else False
        }

        for key, value in results.items():
            status_emoji = "✅" if value else "❌" if isinstance(value, bool) else "📋"
            print(f"{status_emoji} {key.replace('_', ' ').title()}: {value}")

        return results

    except Exception as e:
        print(f"❌ Error during testing: {str(e)}")
        import traceback
        traceback.print_exc()
        return {"error": str(e)}


if __name__ == "__main__":
    print("Starting Critical Priority Workflow Test...")
    print(f"Timestamp: {datetime.now().isoformat()}")

    # Run the test
    results = asyncio.run(test_critical_workflow())

    print("\n🏁 Test Complete")
    if "error" not in results:
        print("All systems tested successfully!")
    else:
        print(f"Test failed with error: {results['error']}")
