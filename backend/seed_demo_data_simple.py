#!/usr/bin/env python3
"""
Demo Data Seeding Script for DataTrack KMRL - Simplified Version
Seeds realistic documents directly through the API for demo purposes
"""

import os
import asyncio
import json
import logging
from pathlib import Path
from datetime import datetime, timedelta
from typing import Dict, List, Any
from dataclasses import dataclass
import uuid

import httpx

# Setup logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

@dataclass
class DocumentMetadata:
    """Metadata for demo documents"""
    filename: str
    category: str
    subcategory: str
    priority: int
    department: str
    language: str
    created_by: str
    description: str
    tags: List[str]

class DemoDataSeeder:
    """Seeds demo data directly through DataTrack API"""

    def __init__(self):
        self.base_url = "http://localhost:8001"
        self.demo_documents = self._get_demo_document_metadata()

    def _get_demo_document_metadata(self) -> List[DocumentMetadata]:
        """Define metadata for demo documents"""
        return [
            # Safety Documents (High Priority)
            DocumentMetadata(
                filename="KMRL-Safety-Incident-Report-001.pdf",
                category="SAFETY",
                subcategory="Incident Report",
                priority=9,
                department="SAFETY",
                language="en",
                created_by="safety.officer@kmrl.gov.in",
                description="URGENT: Critical safety incident at Aluva station - immediate investigation required",
                tags=["incident", "aluva", "safety", "critical", "urgent", "investigation"]
            ),
            DocumentMetadata(
                filename="Signal-Fault-Report-Ernakulam-South.pdf",
                category="MAINTENANCE",
                subcategory="Signal Fault Report",
                priority=8,
                department="ENGINEERING",
                language="ml",
                created_by="signal.engineer@kmrl.gov.in",
                description="സിഗ്നൽ ഫാൾട്ട് റിപ്പോർട്ട് - എറണാകുളം സൗത്ത് സെക്ഷൻ - അടിയന്തിര ശ്രദ്ധ ആവശ്യം",
                tags=["signal", "fault", "ernakulam", "malayalam", "maintenance", "urgent"]
            ),
            DocumentMetadata(
                filename="Emergency-Response-Protocol-Update.pdf",
                category="SAFETY",
                subcategory="Emergency Protocol",
                priority=10,
                department="SAFETY",
                language="en",
                created_by="emergency.coordinator@kmrl.gov.in",
                description="CRITICAL: Updated emergency response protocols - immediate implementation required for all stations",
                tags=["emergency", "protocol", "critical", "immediate", "stations", "implementation"]
            ),

            # Engineering Documents
            DocumentMetadata(
                filename="Track-Maintenance-Report-Aluva-Muttom.pdf",
                category="MAINTENANCE",
                subcategory="Track Maintenance",
                priority=7,
                department="ENGINEERING",
                language="en",
                created_by="track.engineer@kmrl.gov.in",
                description="Quarterly track maintenance report for Aluva-Muttom section with recommendations",
                tags=["track", "maintenance", "aluva", "muttom", "quarterly", "recommendations"]
            ),
            DocumentMetadata(
                filename="Electrical-System-Upgrade-Specifications.pdf",
                category="ENGINEERING",
                subcategory="Technical Specification",
                priority=6,
                department="ENGINEERING",
                language="en",
                created_by="electrical.engineer@kmrl.gov.in",
                description="Technical specifications for metro electrical system upgrades - Phase 2 expansion",
                tags=["electrical", "upgrade", "specifications", "phase2", "expansion", "technical"]
            ),

            # Financial Documents
            DocumentMetadata(
                filename="Infrastructure-Services-RFP-2024.pdf",
                category="FINANCIAL",
                subcategory="Request for Proposal",
                priority=6,
                department="FINANCE",
                language="en",
                created_by="procurement.officer@kmrl.gov.in",
                description="Request for Proposal - Infrastructure as a Service for KMRL IT modernization",
                tags=["rfp", "procurement", "infrastructure", "IT", "modernization", "services"]
            ),
            DocumentMetadata(
                filename="Annual-Budget-Allocation-Report.pdf",
                category="FINANCIAL",
                subcategory="Budget Report",
                priority=5,
                department="FINANCE",
                language="en",
                created_by="finance.manager@kmrl.gov.in",
                description="Annual budget allocation and expenditure report for fiscal year 2024-25",
                tags=["budget", "allocation", "annual", "expenditure", "fiscal", "2024-25"]
            ),

            # HR Documents
            DocumentMetadata(
                filename="Employee-Safety-Training-Policy.pdf",
                category="HR",
                subcategory="Policy Document",
                priority=4,
                department="HR",
                language="en",
                created_by="hr.manager@kmrl.gov.in",
                description="Updated employee safety training policy - mandatory for all operational staff",
                tags=["policy", "safety", "training", "employees", "mandatory", "operational"]
            ),
            DocumentMetadata(
                filename="Shift-Schedule-Optimization-Study.pdf",
                category="HR",
                subcategory="Study Report",
                priority=3,
                department="HR",
                language="en",
                created_by="hr.analyst@kmrl.gov.in",
                description="Staff shift schedule optimization study for improved work-life balance",
                tags=["shift", "schedule", "optimization", "work-life", "balance", "staff"]
            ),

            # Operational Documents
            DocumentMetadata(
                filename="Daily-Operations-Report-Nov-2024.pdf",
                category="OPERATIONAL",
                subcategory="Operations Report",
                priority=5,
                department="OPERATIONS",
                language="en",
                created_by="operations.manager@kmrl.gov.in",
                description="Daily operations report with passenger count and service performance metrics",
                tags=["daily", "operations", "passengers", "performance", "metrics", "service"]
            ),
            DocumentMetadata(
                filename="Station-Cleanliness-Inspection-Report.pdf",
                category="OPERATIONAL",
                subcategory="Inspection Report",
                priority=4,
                department="OPERATIONS",
                language="en",
                created_by="facility.manager@kmrl.gov.in",
                description="Monthly station cleanliness and facility inspection report - all stations",
                tags=["cleanliness", "inspection", "facility", "monthly", "stations", "maintenance"]
            ),

            # Regulatory Documents
            DocumentMetadata(
                filename="Environmental-Compliance-Assessment.pdf",
                category="REGULATORY",
                subcategory="Compliance Report",
                priority=7,
                department="LEGAL",
                language="en",
                created_by="compliance.officer@kmrl.gov.in",
                description="Environmental compliance assessment for metro operations - quarterly review",
                tags=["environmental", "compliance", "assessment", "quarterly", "operations", "review"]
            ),
            DocumentMetadata(
                filename="Fire-Safety-Audit-Report.pdf",
                category="REGULATORY",
                subcategory="Audit Report",
                priority=8,
                department="SAFETY",
                language="en",
                created_by="fire.safety.auditor@kmrl.gov.in",
                description="Annual fire safety audit report - critical recommendations for immediate action",
                tags=["fire", "safety", "audit", "annual", "critical", "recommendations", "immediate"]
            ),

            # Legal Documents
            DocumentMetadata(
                filename="Contract-Amendment-Civil-Works.pdf",
                category="LEGAL",
                subcategory="Contract Amendment",
                priority=6,
                department="LEGAL",
                language="en",
                created_by="legal.advisor@kmrl.gov.in",
                description="Contract amendment for Phase 2 civil works - revised timeline and specifications",
                tags=["contract", "amendment", "civil", "phase2", "timeline", "specifications"]
            ),

            # Mixed Language Documents
            DocumentMetadata(
                filename="Bilingual-Passenger-Information-System.pdf",
                category="OPERATIONAL",
                subcategory="System Documentation",
                priority=5,
                department="IT",
                language="ml",
                created_by="it.manager@kmrl.gov.in",
                description="Passenger information system documentation - English and Malayalam interface guidelines",
                tags=["bilingual", "passenger", "information", "system", "interface", "guidelines"]
            )
        ]

    async def check_backend_health(self) -> bool:
        """Check if backend is running"""
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(f"{self.base_url}/health")
                if response.status_code == 200:
                    health_data = response.json()
                    logger.info(f"✅ Backend is healthy: {health_data.get('data', {}).get('status', 'unknown')}")
                    return True
                else:
                    logger.error(f"❌ Backend health check failed: {response.status_code}")
                    return False
        except Exception as e:
            logger.error(f"❌ Backend not accessible: {e}")
            return False

    def _generate_sample_content(self, metadata: DocumentMetadata) -> str:
        """Generate realistic sample content based on document metadata"""

        current_date = datetime.now().strftime('%d/%m/%Y')

        # Malayalam content for multilingual documents
        if metadata.language == "ml":
            return f"""
കൊച്ചി മെട്രോ റെയിൽ ലിമിറ്റഡ്
{metadata.department} വിഭാഗം

പ്രമാണ തരം: {metadata.subcategory}
തീയതി: {current_date}
ഉദ്യോഗസ്ഥൻ: {metadata.created_by}
പ്രാധാന്യം: {metadata.priority}/10

വിഷയം: {metadata.description}

വിശദാംശങ്ങൾ:
ഈ രേഖ {metadata.subcategory} സംബന്ധിച്ച പ്രധാനപ്പെട്ട വിവരങ്ങൾ ഉൾക്കൊള്ളുന്നു. KMRL യുടെ പ്രവർത്തന മാനദണ്ഡങ്ങൾക്കനുസൃതമായി തയ്യാറാക്കിയിരിക്കുന്ന ഈ റിപ്പോർട്ടിൽ താഴെപ്പറയുന്ന കാര്യങ്ങൾ ഉൾപ്പെടുത്തിയിട്ടുണ്ട്:

• സുരക്ഷാ നിർദ്ദേശങ്ങളും മാനദണ്ഡങ്ങളും
• സാങ്കേതിക പ്രശ്നങ്ങളും പരിഹാര മാർഗ്ഗങ്ങളും
• ജീവനക്കാരുടെ പരിശീലന ആവശ്യകതകൾ
• പൊതു സുരക്ഷയും യാത്രക്കാരുടെ സൗകര്യവും

{"അടിയന്തിര നടപടി ആവശ്യം" if metadata.priority >= 8 else "പതിവ് നടപടിക്രമം"}

കീവേഡുകൾ: {', '.join(metadata.tags)}

അംഗീകാര നിലവാരം: {"ഉയർന്ന മുൻഗണന" if metadata.priority >= 7 else "സാധാരണ പ്രോസസിംഗ്"}
            """.strip()

        # English content for other documents
        content_templates = {
            "SAFETY": f"""
KOCHI METRO RAIL LIMITED
SAFETY & SECURITY DEPARTMENT

Document Type: {metadata.subcategory}
Date: {current_date}
Reference: KMRL/SAFETY/{datetime.now().year}/{uuid.uuid4().hex[:8].upper()}
Priority: {metadata.priority}/10 {"- URGENT ACTION REQUIRED" if metadata.priority >= 8 else ""}

SAFETY INCIDENT/REPORT DETAILS:

Location: {"Aluva Station Platform 2" if "aluva" in metadata.tags else "Ernakulam South Junction"}
Time: {datetime.now().strftime('%H:%M')} hrs
Reported By: {metadata.created_by}
Department: {metadata.department}

INCIDENT DESCRIPTION:
{metadata.description}

IMMEDIATE ACTIONS TAKEN:
1. {"Emergency protocols activated" if metadata.priority >= 9 else "Standard safety procedures followed"}
2. {"Station evacuation procedures initiated" if metadata.priority >= 9 else "Area secured and isolated"}
3. {"Emergency services notified" if metadata.priority >= 8 else "Maintenance team alerted"}
4. {"Senior management briefed" if metadata.priority >= 8 else "Department head informed"}

RECOMMENDATIONS:
- Enhanced safety training for operational staff
- Regular equipment inspection and maintenance
- Updated emergency response procedures
- Passenger safety awareness campaigns

COMPLIANCE STATUS:
Metro Railway Safety Rules: {"Non-Compliant - Immediate Action Required" if metadata.priority >= 8 else "Compliant"}
Fire Safety Regulations: {"Under Review" if metadata.priority >= 7 else "Compliant"}
Environmental Guidelines: Compliant

{"CRITICAL - REQUIRES IMMEDIATE BOARD ATTENTION" if metadata.priority >= 9 else "STATUS: UNDER REVIEW"}

Tags: {', '.join(metadata.tags)}
            """,

            "ENGINEERING": f"""
KOCHI METRO RAIL LIMITED
ENGINEERING DEPARTMENT

Technical Document: {metadata.subcategory}
Project Reference: KMRL/ENG/{datetime.now().year}/{uuid.uuid4().hex[:6].upper()}
Date: {current_date}
Engineer: {metadata.created_by}
Priority: {metadata.priority}/10

PROJECT OVERVIEW:
{metadata.description}

TECHNICAL SPECIFICATIONS:
- Design Standard: IS 456:2000, IRC:6-2017
- Safety Factor: 2.0 (As per Metro Railway Safety Standards)
- Environmental Conditions: Tropical coastal climate
- Seismic Zone: Zone III (As per IS 1893)

SCOPE OF WORK:
{"1. Immediate intervention and repair work" if metadata.priority >= 8 else "1. Planned maintenance and upgrades"}
2. Quality assurance and testing protocols
3. Safety compliance verification
4. Performance optimization analysis

RESOURCE REQUIREMENTS:
Estimated Budget: Rs. {5000000 + (metadata.priority * 2500000):,}/-
Timeline: {"Emergency - 24-48 hours" if metadata.priority >= 9 else f"{15 + (10 - metadata.priority)} working days"}
Manpower: {5 + metadata.priority} engineers, {10 + (metadata.priority * 2)} technicians

RISK ASSESSMENT:
Safety Risk: {"High - Service disruption possible" if metadata.priority >= 8 else "Low - Normal operations"}
Financial Risk: {"Moderate" if metadata.priority >= 6 else "Low"}
Schedule Risk: {"Critical path impact" if metadata.priority >= 8 else "Manageable"}

APPROVAL STATUS:
{"URGENT - Awaiting Emergency Approval" if metadata.priority >= 9 else "Under Review"}

Technical Keywords: {', '.join(metadata.tags)}
            """,

            "FINANCIAL": f"""
KOCHI METRO RAIL LIMITED
FINANCE & ACCOUNTS DEPARTMENT

Financial Document: {metadata.subcategory}
Reference: KMRL/FIN/{datetime.now().year}/{uuid.uuid4().hex[:8].upper()}
Date: {current_date}
Prepared By: {metadata.created_by}
Financial Impact: {metadata.priority}/10

FINANCIAL SUMMARY:
{metadata.description}

BUDGET ALLOCATION:
Total Project Cost: Rs. {25000000 + (metadata.priority * 15000000):,}/-
Current FY Allocation: Rs. {15000000 + (metadata.priority * 8000000):,}/-
Utilized Amount: Rs. {8000000 + (metadata.priority * 4000000):,}/-
Available Balance: Rs. {7000000 + (metadata.priority * 4000000):,}/-

PROCUREMENT DETAILS:
Tender Type: {"Emergency Procurement" if metadata.priority >= 8 else "Open Tender"}
Vendor Category: {"Pre-qualified suppliers only" if metadata.priority >= 8 else "All eligible vendors"}
Payment Terms: {"Advance payment authorized" if metadata.priority >= 8 else "Standard 30-day terms"}

APPROVALS REQUIRED:
{"Board of Directors (Emergency Session)" if metadata.priority >= 9 else "Finance Committee" if metadata.priority >= 7 else "Department Head"}

COMPLIANCE:
GST Registration: Verified
PAN Status: Valid
Bank Guarantee: {"Waived for emergency" if metadata.priority >= 9 else "Required"}
Performance Security: {"Reduced to 2%" if metadata.priority >= 8 else "Standard 5%"}

{"URGENT FINANCIAL APPROVAL REQUIRED" if metadata.priority >= 8 else "ROUTINE PROCESSING"}

Financial Tags: {', '.join(metadata.tags)}
            """,

            "OPERATIONAL": f"""
KOCHI METRO RAIL LIMITED
OPERATIONS DEPARTMENT

Operations Report: {metadata.subcategory}
Date: {current_date}
Shift: {"Emergency Response" if metadata.priority >= 8 else "Regular Operations"}
Controller: {metadata.created_by}
Operational Priority: {metadata.priority}/10

OPERATIONAL SUMMARY:
{metadata.description}

SERVICE PERFORMANCE METRICS:
Trains Operated: {85 + (metadata.priority * 5)}
Total Passengers: {45000 + (metadata.priority * 8000):,}
On-Time Performance: {98 - (metadata.priority if metadata.priority > 5 else 0)}%
Service Availability: {99.2 - (metadata.priority * 0.3 if metadata.priority > 6 else 0)}%

INCIDENT REPORTS:
{"Major operational disruption - emergency protocols activated" if metadata.priority >= 9 else
 "Minor service delays reported" if metadata.priority >= 6 else "Smooth operations throughout"}

PASSENGER FEEDBACK:
Satisfaction Score: {4.2 + (0.1 * (10 - metadata.priority))}/5.0
Complaints Received: {max(0, metadata.priority - 3)}
Compliments: {15 - metadata.priority}

MAINTENANCE STATUS:
Scheduled Maintenance: {"Deferred due to emergency" if metadata.priority >= 9 else "Completed"}
Emergency Repairs: {"Multiple systems affected" if metadata.priority >= 8 else "None required"}
Equipment Status: {"Critical attention needed" if metadata.priority >= 8 else "All systems normal"}

{"IMMEDIATE OPERATIONS MANAGER ATTENTION REQUIRED" if metadata.priority >= 8 else "STATUS: NORMAL OPERATIONS"}

Operational Tags: {', '.join(metadata.tags)}
            """
        }

        # Default template for other categories
        default_template = f"""
KOCHI METRO RAIL LIMITED
{metadata.department} DEPARTMENT

Document: {metadata.subcategory}
Reference: KMRL/{metadata.department[:3]}/{datetime.now().year}/{uuid.uuid4().hex[:6].upper()}
Date: {current_date}
Created By: {metadata.created_by}
Priority Level: {metadata.priority}/10

DOCUMENT DETAILS:
{metadata.description}

DEPARTMENT ANALYSIS:
This document contains important information related to {metadata.category.lower()} operations of KMRL.
The content has been prepared in accordance with organizational standards and regulatory requirements.

KEY HIGHLIGHTS:
• Compliance with metro railway operational guidelines
• Safety and security protocol adherence
• Quality assurance and performance standards
• Stakeholder communication and coordination

ACTIONS REQUIRED:
{"Immediate executive attention and decision required" if metadata.priority >= 9 else
 "Senior management review recommended" if metadata.priority >= 7 else
 "Departmental review and approval"}

TIMELINE:
{"Emergency processing - 24 hours" if metadata.priority >= 9 else
 "Priority processing - 3-5 days" if metadata.priority >= 7 else
 "Standard processing - 7-14 days"}

Tags: {', '.join(metadata.tags)}

Status: {"URGENT - ESCALATE IMMEDIATELY" if metadata.priority >= 8 else "UNDER REVIEW"}
        """

        return content_templates.get(metadata.category, default_template)

    async def process_document_through_api(self, metadata: DocumentMetadata) -> Dict[str, Any]:
        """Process document through the DataTrack API"""
        try:
            # Generate content
            text_content = self._generate_sample_content(metadata)

            # Create document processing request
            request_data = {
                "document_id": str(uuid.uuid4()),
                "text": text_content,
                "metadata": {
                    "filename": metadata.filename,
                    "category": metadata.category,
                    "subcategory": metadata.subcategory,
                    "priority": metadata.priority,
                    "department": metadata.department,
                    "language": metadata.language,
                    "created_by": metadata.created_by,
                    "description": metadata.description,
                    "tags": metadata.tags,
                    "uploaded_at": datetime.now().isoformat(),
                    "demo_document": True,
                    "file_size": len(text_content.encode('utf-8')),
                    "content_type": "application/pdf"
                }
            }

            # Call processing API
            async with httpx.AsyncClient(timeout=120.0) as client:
                logger.info(f"📤 Processing: {metadata.filename}")

                response = await client.post(
                    f"{self.base_url}/api/v1/process",
                    json=request_data,
                    headers={"Content-Type": "application/json"}
                )

                if response.status_code == 200:
                    result = response.json()
                    logger.info(f"✅ Success: {metadata.filename} - Category: {result.get('data', {}).get('classification', {}).get('category', 'Unknown')}")
                    return result
                else:
                    logger.error(f"❌ Failed: {metadata.filename} - {response.status_code}: {response.text[:200]}")
                    return {"success": False, "error": f"{response.status_code}: {response.text}"}

        except Exception as e:
            logger.error(f"❌ Exception processing {metadata.filename}: {e}")
            return {"success": False, "error": str(e)}

    async def seed_all_documents(self) -> Dict[str, Any]:
        """Seed all demo documents"""
        logger.info("🌱 Starting demo data seeding...")
        logger.info(f"📊 Total documents to process: {len(self.demo_documents)}")

        results = {
            "total_documents": len(self.demo_documents),
            "successful": 0,
            "failed": 0,
            "results": [],
            "started_at": datetime.now().isoformat()
        }

        # Process documents with some concurrency but not too much
        semaphore = asyncio.Semaphore(3)  # Max 3 concurrent requests

        async def process_with_semaphore(metadata):
            async with semaphore:
                return await self.process_document_through_api(metadata)

        # Process in batches
        batch_size = 5
        for i in range(0, len(self.demo_documents), batch_size):
            batch = self.demo_documents[i:i + batch_size]
            logger.info(f"📦 Processing batch {i//batch_size + 1} ({len(batch)} documents)")

            # Process batch concurrently
            tasks = [process_with_semaphore(doc) for doc in batch]
            batch_results = await asyncio.gather(*tasks, return_exceptions=True)

            # Process results
            for j, result in enumerate(batch_results):
                doc_index = i + j + 1
                if isinstance(result, Exception):
                    logger.error(f"❌ {doc_index}/{len(self.demo_documents)}: Exception - {result}")
                    results["results"].append({
                        "success": False,
                        "error": str(result),
                        "metadata": batch[j].__dict__
                    })
                    results["failed"] += 1
                else:
                    results["results"].append(result)
                    if result.get("success", False):
                        results["successful"] += 1
                        logger.info(f"✅ {doc_index}/{len(self.demo_documents)}: {batch[j].filename}")
                    else:
                        results["failed"] += 1
                        logger.error(f"❌ {doc_index}/{len(self.demo_documents)}: {batch[j].filename}")

            # Small delay between batches
            if i + batch_size < len(self.demo_documents):
                await asyncio.sleep(2)

        results["completed_at"] = datetime.now().isoformat()

        # Summary
        logger.info("="*60)
        logger.info("📊 SEEDING SUMMARY")
        logger.info("="*60)
        logger.info(f"Total Documents: {results['total_documents']}")
        logger.info(f"✅ Successful: {results['successful']}")
        logger.info(f"❌ Failed: {results['failed']}")
        logger.info(f"Success Rate: {(results['successful']/results['total_documents']*100):.1f}%")

        return results

    async def run_smoke_test(self) -> Dict[str, Any]:
        """Run comprehensive end-to-end smoke test"""
        logger.info("🧪 Running end-to-end smoke test...")

        smoke_test_results = {
            "started_at": datetime.now().isoformat(),
            "tests": {}
        }

        try:
            # Test 1: Backend Health
            logger.info("🏥 Test 1: Backend Health Check")
            health_ok = await self.check_backend_health()
            smoke_test_results["tests"]["backend_health"] = health_ok

            if not health_ok:
                smoke_test_results["tests"]["overall"] = False
                return smoke_test_results

            # Test 2: Document Processing
            logger.info("📄 Test 2: Document Processing Pipeline")
            test_doc = DocumentMetadata(
                filename="smoke-test-document.pdf",
                category="SAFETY",
                subcategory="Smoke Test",
                priority=8,
                department="SAFETY",
                language="en",
                created_by="smoke.test@kmrl.gov.in",
                description="URGENT: End-to-end smoke test document for pipeline verification",
                tags=["smoke", "test", "urgent", "pipeline", "verification", "e2e"]
            )

            process_result = await self.process_document_through_api(test_doc)
            process_ok = process_result.get("success", False)
            smoke_test_results["tests"]["document_processing"] = process_ok

            if process_ok:
                # Check if we got expected results
                data = process_result.get("data", {})
                classification = data.get("classification", {})
                extraction = data.get("extraction", {})
                priority = data.get("priority", {})

                logger.info(f"  📋 Classified as: {classification.get('category', 'Unknown')}")
                logger.info(f"  🎯 Priority Score: {priority.get('priority_score', 'Unknown')}/10")
                logger.info(f"  🏷️ Entities Found: {len(extraction.get('entities', []))}")

            # Test 3: Search Functionality
            logger.info("🔍 Test 3: Search Functionality")
            try:
                async with httpx.AsyncClient(timeout=15.0) as client:
                    # Search for safety documents
                    search_response = await client.get(f"{self.base_url}/api/v1/search?q=safety urgent&limit=10")
                    search_ok = search_response.status_code == 200

                    if search_ok:
                        search_data = search_response.json()
                        doc_count = len(search_data.get('data', {}).get('documents', []))
                        logger.info(f"  📊 Search returned {doc_count} safety documents")

                    smoke_test_results["tests"]["search"] = search_ok
            except Exception as e:
                logger.error(f"❌ Search test failed: {e}")
                smoke_test_results["tests"]["search"] = False

            # Test 4: Notifications
            logger.info("📬 Test 4: Notification System")
            try:
                async with httpx.AsyncClient(timeout=15.0) as client:
                    notification_data = {
                        "user_id": "smoke-test-user-123",
                        "recipient_email": "smoketest@kmrl.gov.in"
                    }
                    notif_response = await client.post(
                        f"{self.base_url}/api/v1/notifications/test/",
                        json=notification_data
                    )
                    notif_ok = notif_response.status_code in [200, 201]

                    if notif_ok:
                        logger.info("  📧 Notification system working")

                    smoke_test_results["tests"]["notifications"] = notif_ok
            except Exception as e:
                logger.error(f"❌ Notification test failed: {e}")
                smoke_test_results["tests"]["notifications"] = False

            # Test 5: Classification Accuracy
            logger.info("🎯 Test 5: Classification Accuracy")
            try:
                async with httpx.AsyncClient(timeout=15.0) as client:
                    classify_data = {
                        "text": "URGENT SAFETY ALERT: Critical incident at metro station requires immediate evacuation and emergency response",
                        "include_reasoning": True
                    }
                    classify_response = await client.post(
                        f"{self.base_url}/api/v1/classify",
                        json=classify_data
                    )
                    classify_ok = classify_response.status_code == 200

                    if classify_ok:
                        classify_result = classify_response.json()
                        category = classify_result.get('data', {}).get('category', 'Unknown')
                        confidence = classify_result.get('data', {}).get('confidence', 0)
                        logger.info(f"  🏷️ Classified as: {category} (confidence: {confidence:.2f})")

                        # Check if it correctly identified as SAFETY
                        classify_accurate = category == "SAFETY" and confidence > 0.8
                        smoke_test_results["tests"]["classification_accuracy"] = classify_accurate
                    else:
                        smoke_test_results["tests"]["classification_accuracy"] = False
            except Exception as e:
                logger.error(f"❌ Classification test failed: {e}")
                smoke_test_results["tests"]["classification_accuracy"] = False

            # Overall result
            all_tests_passed = all(smoke_test_results["tests"].values())
            smoke_test_results["tests"]["overall"] = all_tests_passed

            smoke_test_results["completed_at"] = datetime.now().isoformat()

            # Summary
            logger.info("="*60)
            logger.info("🧪 SMOKE TEST SUMMARY")
            logger.info("="*60)
            for test_name, result in smoke_test_results["tests"].items():
                status = "✅ PASS" if result else "❌ FAIL"
                logger.info(f"{test_name.replace('_', ' ').title()}: {status}")

            if all_tests_passed:
                logger.info("🎉 ALL SMOKE TESTS PASSED - SYSTEM READY FOR DEMO!")
            else:
                failed_tests = [name for name, result in smoke_test_results["tests"].items() if not result and name != "overall"]
                logger.error(f"💥 Failed tests: {', '.join(failed_tests)}")

            return smoke_test_results

        except Exception as e:
            logger.error(f"💥 Smoke test failed with exception: {e}")
            smoke_test_results["tests"]["overall"] = False
            smoke_test_results["error"] = str(e)
            return smoke_test_results

async def main():
    """Main function"""

    if len(os.sys.argv) < 2:
        print("Usage:")
        print("  python seed_demo_data_simple.py seed           # Seed demo documents")
        print("  python seed_demo_data_simple.py smoke-test     # Run smoke test")
        print("  python seed_demo_data_simple.py full           # Seed + smoke test")
        print("  python seed_demo_data_simple.py demo-flow      # Run 5-minute demo flow")
        os.sys.exit(1)

    command = os.sys.argv[1]
    seeder = DemoDataSeeder()

    try:
        if command == "seed":
            # Check backend first
            if not await seeder.check_backend_health():
                logger.error("❌ Backend not available. Please start the backend first.")
                logger.info("💡 Run: python -m uvicorn src.main:app --host 0.0.0.0 --port 8001 --reload")
                os.sys.exit(1)

            result = await seeder.seed_all_documents()

            # Save results to file
            with open("seed_results.json", "w") as f:
                json.dump(result, f, indent=2)
            logger.info("📄 Results saved to seed_results.json")

        elif command == "smoke-test":
            result = await seeder.run_smoke_test()

            # Save results to file
            with open("smoke_test_results.json", "w") as f:
                json.dump(result, f, indent=2)
            logger.info("📄 Smoke test results saved to smoke_test_results.json")

        elif command == "full":
            # Check backend first
            if not await seeder.check_backend_health():
                logger.error("❌ Backend not available. Please start the backend first.")
                logger.info("💡 Run: python -m uvicorn src.main:app --host 0.0.0.0 --port 8001 --reload")
                os.sys.exit(1)

            logger.info("🚀 Running full demo preparation...")

            # Seed documents
            logger.info("🌱 Phase 1: Seeding Documents")
            seed_result = await seeder.seed_all_documents()

            # Wait for processing
            logger.info("⏳ Waiting for background processing...")
            await asyncio.sleep(10)

            # Run smoke test
            logger.info("🧪 Phase 2: Running Smoke Tests")
            smoke_result = await seeder.run_smoke_test()

            # Combined results
            full_result = {
                "seeding": seed_result,
                "smoke_test": smoke_result,
                "overall_success": seed_result["successful"] > 0 and smoke_result["tests"]["overall"],
                "demo_ready": seed_result["successful"] >= 10 and smoke_result["tests"]["overall"]
            }

            # Save results
            with open("demo_preparation_results.json", "w") as f:
                json.dump(full_result, f, indent=2)
            logger.info("📄 Full results saved to demo_preparation_results.json")

            # Final status
            if full_result["demo_ready"]:
                logger.info("="*60)
                logger.info("🎉 DEMO PREPARATION COMPLETE!")
                logger.info("="*60)
                logger.info(f"✅ {seed_result['successful']}/{seed_result['total_documents']} documents seeded successfully")
                logger.info("✅ All smoke tests passed")
                logger.info("✅ System is ready for 5-minute demo flow")
                logger.info("")
                logger.info("🎬 Next step: Run the demo flow:")
                logger.info("   python seed_demo_data_simple.py demo-flow")
            else:
                logger.error("❌ Demo preparation incomplete. Check the results file.")

        elif command == "demo-flow":
            logger.info("🎬 Running 5-minute demo flow simulation...")

            # This simulates the demo flow mentioned in PRD
            demo_steps = [
                "1. 📤 Upload mixed-language PDF",
                "2. 👁️ Show OCR results",
                "3. 🏷️ Display classification",
                "4. 🔍 Show extracted entities",
                "5. 🔎 Demonstrate search results",
                "6. 📬 Show notification generated"
            ]

            logger.info("Demo Flow Steps:")
            for step in demo_steps:
                logger.info(f"  {step}")

            # Run a comprehensive test that covers all demo steps
            demo_result = await seeder.run_smoke_test()

            if demo_result["tests"]["overall"]:
                logger.info("🎉 Demo flow verification SUCCESSFUL!")
                logger.info("💡 All systems ready for live demonstration")
            else:
                logger.error("❌ Demo flow verification FAILED")
                logger.error("🔧 Fix issues before demo")

        else:
            logger.error(f"❌ Unknown command: {command}")
            os.sys.exit(1)

    except Exception as e:
        logger.error(f"💥 Script failed: {e}")
        os.sys.exit(1)

if __name__ == "__main__":
    asyncio.run(main())
