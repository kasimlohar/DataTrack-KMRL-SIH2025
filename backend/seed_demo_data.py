#!/usr/bin/env python3
"""
Demo Data Seeding Script for DataTrack KMRL
Seeds 10-20 realistic documents into Supabase and S3 for demo purposes
"""

import os
import sys
import asyncio
import json
import base64
import hashlib
import logging
from pathlib import Path
from datetime import datetime, timedelta
from typing import Dict, List, Any, Optional
from dataclasses import dataclass
import uuid

# Add the src directory to the path to import our modules
sys.path.insert(0, str(Path(__file__).parent / "src"))

try:
    from config.settings import get_settings
    from clients.supabase_client import SupabaseClient
    from clients.s3_client import S3Client
except ImportError as e:
    logger.error(f"Failed to import DataTrack modules: {e}")
    logger.error("Please ensure the backend is properly set up and all dependencies are installed")
    sys.exit(1)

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
    """Seeds demo data into DataTrack system"""

    def __init__(self):
        self.settings = get_settings()
        self.supabase = SupabaseClient()
        self.s3_client = S3Client()
        self.base_url = f"http://localhost:{self.settings.PORT}"
        self.demo_documents = self._get_demo_document_metadata()

    def _get_demo_document_metadata(self) -> List[DocumentMetadata]:
        """Define metadata for demo documents"""
        return [
            # Safety Documents
            DocumentMetadata(
                filename="safety/KMRL-DBR.pdf",
                category="SAFETY",
                subcategory="Incident Report",
                priority=9,
                department="SAFETY",
                language="en",
                created_by="safety.officer@kmrl.gov.in",
                description="Detailed incident report for track safety analysis",
                tags=["incident", "track", "safety", "analysis"]
            ),
            DocumentMetadata(
                filename="safety/saction_order.pdf",
                category="SAFETY",
                subcategory="Safety Order",
                priority=8,
                department="SAFETY",
                language="en",
                created_by="safety.manager@kmrl.gov.in",
                description="Safety compliance order for station operations",
                tags=["compliance", "order", "station", "operations"]
            ),
            DocumentMetadata(
                filename="multilingual/സിഗ്നൽ ഫാൾട്ട് റിപ്പോർട്ട് – എറണാകുളം സൗത്ത് സെക്ഷൻ.pdf",
                category="MAINTENANCE",
                subcategory="Signal Fault Report",
                priority=8,
                department="ENGINEERING",
                language="ml",
                created_by="signal.engineer@kmrl.gov.in",
                description="Signal fault report for Ernakulam South section (Malayalam)",
                tags=["signal", "fault", "ernakulam", "malayalam", "maintenance"]
            ),
            DocumentMetadata(
                filename="multilingual/Track Fault Report_ Aluva–Muttom Section.pdf",
                category="MAINTENANCE",
                subcategory="Track Maintenance",
                priority=7,
                department="ENGINEERING",
                language="en",
                created_by="track.engineer@kmrl.gov.in",
                description="Track fault analysis and maintenance report for Aluva-Muttom section",
                tags=["track", "maintenance", "aluva", "muttom", "fault"]
            ),

            # Engineering Documents
            DocumentMetadata(
                filename="engineering/Civil-Works-Contract.pdf",
                category="ENGINEERING",
                subcategory="Contract Document",
                priority=6,
                department="ENGINEERING",
                language="en",
                created_by="civil.engineer@kmrl.gov.in",
                description="Civil works contract specifications and requirements",
                tags=["civil", "contract", "construction", "specifications"]
            ),
            DocumentMetadata(
                filename="engineering/Electrical-System-Specification.pdf",
                category="ENGINEERING",
                subcategory="Technical Specification",
                priority=7,
                department="ENGINEERING",
                language="en",
                created_by="electrical.engineer@kmrl.gov.in",
                description="Electrical system specifications for metro infrastructure",
                tags=["electrical", "specification", "infrastructure", "technical"]
            ),

            # Financial Documents
            DocumentMetadata(
                filename="financial/RFP_for_IaaS__KMRL.pdf",
                category="FINANCIAL",
                subcategory="Request for Proposal",
                priority=6,
                department="FINANCE",
                language="en",
                created_by="procurement.officer@kmrl.gov.in",
                description="RFP for Infrastructure as a Service procurement",
                tags=["rfp", "procurement", "iaas", "infrastructure", "tender"]
            ),
            DocumentMetadata(
                filename="financial/Muttom-Road-_Tender-Document.pdf",
                category="FINANCIAL",
                subcategory="Tender Document",
                priority=5,
                department="FINANCE",
                language="en",
                created_by="tender.manager@kmrl.gov.in",
                description="Tender document for Muttom Road infrastructure project",
                tags=["tender", "muttom", "road", "infrastructure", "project"]
            ),

            # HR Documents
            DocumentMetadata(
                filename="hr/Feeder-vehicle-policy_KMRL.docx.pdf",
                category="HR",
                subcategory="Policy Document",
                priority=4,
                department="HR",
                language="en",
                created_by="hr.manager@kmrl.gov.in",
                description="Feeder vehicle policy guidelines for employees",
                tags=["policy", "vehicle", "feeder", "guidelines", "employees"]
            ),
            DocumentMetadata(
                filename="hr/185.pdf",
                category="HR",
                subcategory="Employee Circular",
                priority=3,
                department="HR",
                language="en",
                created_by="hr.admin@kmrl.gov.in",
                description="Employee circular regarding operational procedures",
                tags=["circular", "employee", "procedures", "operations"]
            ),

            # Operational Documents
            DocumentMetadata(
                filename="operations/Station-Operations-Manual.pdf",
                category="OPERATIONAL",
                subcategory="Operations Manual",
                priority=6,
                department="OPERATIONS",
                language="en",
                created_by="operations.manager@kmrl.gov.in",
                description="Comprehensive station operations and safety manual",
                tags=["operations", "manual", "station", "procedures", "safety"]
            ),
            DocumentMetadata(
                filename="operations/Daily-Service-Report.pdf",
                category="OPERATIONAL",
                subcategory="Service Report",
                priority=5,
                department="OPERATIONS",
                language="en",
                created_by="service.coordinator@kmrl.gov.in",
                description="Daily metro service performance and incident report",
                tags=["daily", "service", "performance", "report", "metro"]
            ),

            # Regulatory Documents
            DocumentMetadata(
                filename="regulatory/Environmental-Compliance-Report.pdf",
                category="REGULATORY",
                subcategory="Compliance Report",
                priority=7,
                department="LEGAL",
                language="en",
                created_by="compliance.officer@kmrl.gov.in",
                description="Environmental compliance assessment and regulatory report",
                tags=["environmental", "compliance", "regulatory", "assessment"]
            ),

            # Legal Documents
            DocumentMetadata(
                filename="legal/Land-Acquisition-Agreement.pdf",
                category="LEGAL",
                subcategory="Legal Agreement",
                priority=6,
                department="LEGAL",
                language="en",
                created_by="legal.advisor@kmrl.gov.in",
                description="Land acquisition agreement for metro expansion",
                tags=["land", "acquisition", "agreement", "legal", "expansion"]
            ),

            # High Priority Critical Documents
            DocumentMetadata(
                filename="critical/Emergency-Response-Protocol.pdf",
                category="SAFETY",
                subcategory="Emergency Protocol",
                priority=10,
                department="SAFETY",
                language="en",
                created_by="emergency.coordinator@kmrl.gov.in",
                description="URGENT: Updated emergency response protocols - immediate implementation required",
                tags=["emergency", "protocol", "critical", "urgent", "immediate"]
            ),
            DocumentMetadata(
                filename="critical/System-Security-Alert.pdf",
                category="REGULATORY",
                subcategory="Security Alert",
                priority=9,
                department="IT",
                language="en",
                created_by="security.admin@kmrl.gov.in",
                description="CRITICAL: System security vulnerability assessment and immediate action required",
                tags=["security", "critical", "vulnerability", "immediate", "alert"]
            )
        ]

    async def check_backend_health(self) -> bool:
        """Check if backend is running"""
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(f"{self.base_url}/health")
                if response.status_code == 200:
                    logger.info("✅ Backend is running and healthy")
                    return True
                else:
                    logger.error(f"❌ Backend health check failed: {response.status_code}")
                    return False
        except Exception as e:
            logger.error(f"❌ Backend not accessible: {e}")
            return False

    def _generate_sample_content(self, metadata: DocumentMetadata) -> str:
        """Generate sample text content based on document metadata"""

        base_content = {
            "SAFETY": f"""
KOCHI METRO RAIL LIMITED - SAFETY DEPARTMENT
Document Type: {metadata.subcategory}
Priority Level: {metadata.priority}/10

SAFETY INCIDENT REPORT

Date: {datetime.now().strftime('%d/%m/%Y')}
Location: {metadata.tags[1].upper() if len(metadata.tags) > 1 else 'ALUVA'} Station
Department: {metadata.department}
Reported By: {metadata.created_by}

INCIDENT SUMMARY:
{metadata.description}

IMMEDIATE ACTIONS REQUIRED:
1. Safety protocol review and implementation
2. Staff training on updated procedures
3. Equipment inspection and maintenance
4. Compliance verification with safety standards

PRIORITY KEYWORDS: {"URGENT CRITICAL IMMEDIATE" if metadata.priority >= 8 else "ROUTINE STANDARD"}

Tags: {', '.join(metadata.tags)}
""",

            "ENGINEERING": f"""
KOCHI METRO RAIL LIMITED - ENGINEERING DIVISION
Technical Document: {metadata.subcategory}
Project Priority: {metadata.priority}/10

ENGINEERING SPECIFICATION

Project: Metro Infrastructure Development
Section: {metadata.tags[0].upper() if metadata.tags else 'GENERAL'}
Engineer: {metadata.created_by}
Date: {datetime.now().strftime('%d/%m/%Y')}

TECHNICAL DETAILS:
{metadata.description}

SPECIFICATIONS:
- Design standards: IS 456:2000, IRC specifications
- Quality control: As per KMRL standards
- Safety compliance: Metro safety regulations
- Environmental clearance: Required

CONTRACTOR DETAILS:
Name: ABC Engineering Pvt Ltd
Contact: contractor@example.com
Project Value: Rs. 2,50,00,000/-

APPROVAL STATUS: {"APPROVED" if metadata.priority <= 6 else "PENDING APPROVAL"}
""",

            "FINANCIAL": f"""
KOCHI METRO RAIL LIMITED - FINANCE DEPARTMENT
Financial Document: {metadata.subcategory}
Budget Impact: {metadata.priority}/10

PROCUREMENT & FINANCIAL DOCUMENT

Reference No: KMRL/FIN/{datetime.now().year}/{uuid.uuid4().hex[:8].upper()}
Date: {datetime.now().strftime('%d/%m/%Y')}
Department: {metadata.department}
Prepared By: {metadata.created_by}

PROJECT DESCRIPTION:
{metadata.description}

FINANCIAL DETAILS:
Estimated Cost: Rs. {10000000 + (metadata.priority * 5000000):,}/-
Budget Allocation: FY {datetime.now().year}-{datetime.now().year + 1}
Payment Terms: As per KMRL financial regulations
Approval Required: {"Board Approval" if metadata.priority >= 7 else "Departmental Approval"}

VENDOR INFORMATION:
Registration: MSME/Large Enterprise
GST Status: Compliant
Performance History: Satisfactory

Status: {"URGENT PROCESSING" if metadata.priority >= 8 else "REGULAR PROCESSING"}
""",

            "HR": f"""
KOCHI METRO RAIL LIMITED - HUMAN RESOURCES
HR Document: {metadata.subcategory}
Employee Impact: {metadata.priority}/10

HUMAN RESOURCE CIRCULAR

Circular No: KMRL/HR/{datetime.now().year}/{uuid.uuid4().hex[:6].upper()}
Date: {datetime.now().strftime('%d/%m/%Y')}
From: {metadata.created_by}
To: All Employees / Specific Department

SUBJECT: {metadata.description}

POLICY DETAILS:
This circular outlines the updated guidelines for {metadata.tags[0]} policy implementation.

KEY POINTS:
1. Effective date: {(datetime.now() + timedelta(days=7)).strftime('%d/%m/%Y')}
2. Applicable to: All KMRL employees
3. Compliance mandatory: Yes
4. Training required: As per schedule

IMPLEMENTATION:
- Phase 1: Department heads briefing
- Phase 2: Employee orientation
- Phase 3: Full implementation

For queries contact: hr@kmrl.gov.in

Priority: {"HIGH PRIORITY - IMMEDIATE IMPLEMENTATION" if metadata.priority >= 7 else "STANDARD IMPLEMENTATION"}
""",

            "OPERATIONAL": f"""
KOCHI METRO RAIL LIMITED - OPERATIONS DEPARTMENT
Operations Document: {metadata.subcategory}
Service Impact: {metadata.priority}/10

DAILY OPERATIONS REPORT

Report Date: {datetime.now().strftime('%d/%m/%Y')}
Shift: {['Morning', 'Afternoon', 'Evening'][metadata.priority % 3]}
Controller: {metadata.created_by}

SERVICE SUMMARY:
{metadata.description}

OPERATIONAL METRICS:
- Total Trains Operated: {45 + (metadata.priority * 2)}
- Passenger Count: {12000 + (metadata.priority * 3000):,}
- On-Time Performance: {95 - (10 - metadata.priority)}%
- Service Disruptions: {max(0, 5 - metadata.priority)}

INCIDENTS:
{"Major incident reported - immediate attention required" if metadata.priority >= 8 else "No major incidents"}

MAINTENANCE STATUS:
- Scheduled maintenance: Completed
- Emergency repairs: {"Required" if metadata.priority >= 7 else "None"}
- Equipment status: {"Critical attention needed" if metadata.priority >= 9 else "Operational"}

Next Day Planning: {"Special arrangements required" if metadata.priority >= 8 else "Normal operations"}
""",

            "REGULATORY": f"""
KOCHI METRO RAIL LIMITED - REGULATORY COMPLIANCE
Regulatory Document: {metadata.subcategory}
Compliance Priority: {metadata.priority}/10

REGULATORY COMPLIANCE REPORT

Document Ref: KMRL/REG/{datetime.now().year}/{uuid.uuid4().hex[:8].upper()}
Date: {datetime.now().strftime('%d/%m/%Y')}
Compliance Officer: {metadata.created_by}

REGULATORY FRAMEWORK:
{metadata.description}

COMPLIANCE STATUS:
- Metro Railway Safety Act: Compliant
- Environmental Regulations: {"Non-compliant - immediate action" if metadata.priority >= 8 else "Compliant"}
- Labor Laws: Compliant
- Fire Safety: {"Requires update" if metadata.priority >= 7 else "Compliant"}

AUDIT FINDINGS:
{"Critical violations identified - urgent remediation required" if metadata.priority >= 9 else "Minor observations noted"}

DEADLINE: {(datetime.now() + timedelta(days=30)).strftime('%d/%m/%Y')}

AUTHORITY: Commissioner of Metro Railway Safety
Contact: safety.audit@indianrailways.gov.in

ACTION REQUIRED: {"IMMEDIATE" if metadata.priority >= 8 else "ROUTINE"}
""",

            "LEGAL": f"""
KOCHI METRO RAIL LIMITED - LEGAL DEPARTMENT
Legal Document: {metadata.subcategory}
Legal Priority: {metadata.priority}/10

LEGAL DOCUMENT

Case/Agreement Ref: KMRL/LEG/{datetime.now().year}/{uuid.uuid4().hex[:6].upper()}
Date: {datetime.now().strftime('%d/%m/%Y')}
Legal Advisor: {metadata.created_by}

MATTER DESCRIPTION:
{metadata.description}

LEGAL ANALYSIS:
This document pertains to {metadata.tags[0]} matters related to KMRL operations.

KEY LEGAL POINTS:
1. Statutory compliance requirements
2. Contractual obligations and liabilities
3. Risk assessment and mitigation
4. Regulatory approvals and clearances

TIMELINE:
Filing deadline: {(datetime.now() + timedelta(days=15)).strftime('%d/%m/%Y')}
Court hearing: {(datetime.now() + timedelta(days=45)).strftime('%d/%m/%Y') if metadata.priority >= 7 else "TBD"}

FINANCIAL IMPLICATIONS:
Estimated cost: Rs. {5000000 + (metadata.priority * 2000000):,}/-

RECOMMENDATION: {"Urgent legal intervention required" if metadata.priority >= 8 else "Proceed as per standard procedure"}

COUNSEL: Sr. Advocate - Metro Legal Services
"""
        }

        # Handle Malayalam content for multilingual documents
        if metadata.language == "ml":
            return f"""
കൊച്ചി മെട്രോ റെയിൽ ലിമിറ്റഡ് - എഞ്ചിനീയറിംഗ് വിഭാഗം
{metadata.subcategory} - സിഗ്നൽ ഫാൾട്ട് റിപ്പോർട്ട്

തീയതി: {datetime.now().strftime('%d/%m/%Y')}
സ്ഥലം: എറണാകുളം സൗത്ത് സെക്ഷൻ
എഞ്ചിനീയർ: {metadata.created_by}

പ്രശ്ന വിവരണം:
{metadata.description}

സാങ്കേതിക വിശദാംശങ്ങൾ:
- സിഗ്നൽ ടൈപ്പ്: LED അധിഷ്ഠിത സിഗ്നലിംഗ് സിസ്റ്റം
- ഫാൾട്ട് കോഡ്: SF-{metadata.priority:03d}
- പ്രാധാന്യം: {metadata.priority}/10

ഉടനടി ആവശ്യമായ നടപടികൾ:
1. സിസ്റ്റം പരിശോധന
2. സിഗ്നൽ കാലിബ്രേഷൻ
3. സുരക്ഷാ പ്രോട്ടോക്കോൾ പാലനം
4. ബാക്കപ്പ് സിസ്റ്റം സജീവമാക്കൽ

സ്റ്റാറ്റസ്: {"അടിയന്തര ശ്രദ്ധ ആവശ്യം" if metadata.priority >= 8 else "പതിവ് അറ്റകുറ്റപ്പണി"}

ടാഗുകൾ: {', '.join(metadata.tags)}
            """.strip()

        return base_content.get(metadata.category, base_content["OPERATIONAL"])

    def _create_sample_pdf_content(self, metadata: DocumentMetadata) -> bytes:
        """Create sample PDF-like content (base64 encoded text for demo)"""

        # Generate text content
        text_content = self._generate_sample_content(metadata)

        # For demo purposes, we'll create a simple text-based PDF
        # In a real scenario, you'd use a PDF library like reportlab
        pdf_like_content = f"""
%PDF-1.4
1 0 obj
<<
/Type /Catalog
/Pages 2 0 R
>>
endobj

2 0 obj
<<
/Type /Pages
/Kids [3 0 R]
/Count 1
>>
endobj

3 0 obj
<<
/Type /Page
/Parent 2 0 R
/MediaBox [0 0 612 792]
/Contents 4 0 R
>>
endobj

4 0 obj
<<
/Length {len(text_content) + 100}
>>
stream
BT
/F1 12 Tf
50 750 Td
({text_content})
ET
endstream
endobj

xref
0 5
trailer
<<
/Size 5
/Root 1 0 R
>>
startxref
%%EOF
        """.strip()

        return pdf_like_content.encode('utf-8')

    async def upload_document_to_s3(self, metadata: DocumentMetadata, content: bytes) -> str:
        """Upload document to S3 and return URL"""
        try:
            file_key = f"demo-docs/{metadata.category.lower()}/{metadata.filename.split('/')[-1]}"

            # Upload to S3
            await self.s3_client.upload_file(
                file_key=file_key,
                file_content=content,
                content_type="application/pdf"
            )

            # Generate URL
            file_url = f"{self.s3_client.endpoint_url}/{self.settings.S3_BUCKET}/{file_key}"
            logger.info(f"✅ Uploaded {metadata.filename} to S3: {file_url}")
            return file_url

        except Exception as e:
            logger.error(f"❌ Failed to upload {metadata.filename} to S3: {e}")
            raise

    async def process_document_through_api(self, metadata: DocumentMetadata, file_url: str, text_content: str) -> Dict[str, Any]:
        """Process document through the DataTrack API"""
        try:
            # Create document processing request
            request_data = {
                "document_id": str(uuid.uuid4()),
                "text": text_content,
                "file_url": file_url,
                "metadata": {
                    "filename": metadata.filename.split('/')[-1],
                    "category": metadata.category,
                    "subcategory": metadata.subcategory,
                    "priority": metadata.priority,
                    "department": metadata.department,
                    "language": metadata.language,
                    "created_by": metadata.created_by,
                    "description": metadata.description,
                    "tags": metadata.tags,
                    "uploaded_at": datetime.now().isoformat(),
                    "demo_document": True
                }
            }

            # Call processing API
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(
                    f"{self.base_url}/api/v1/process",
                    json=request_data,
                    headers={"Content-Type": "application/json"}
                )

                if response.status_code == 200:
                    result = response.json()
                    logger.info(f"✅ Successfully processed {metadata.filename}")
                    return result
                else:
                    logger.error(f"❌ Processing failed for {metadata.filename}: {response.status_code} - {response.text}")
                    return {"success": False, "error": response.text}

        except Exception as e:
            logger.error(f"❌ Failed to process {metadata.filename}: {e}")
            return {"success": False, "error": str(e)}

    async def seed_single_document(self, metadata: DocumentMetadata) -> Dict[str, Any]:
        """Seed a single demo document"""
        try:
            logger.info(f"📄 Seeding document: {metadata.filename}")

            # Generate content
            text_content = self._generate_sample_content(metadata)
            pdf_content = self._create_sample_pdf_content(metadata)

            # Upload to S3
            file_url = await self.upload_document_to_s3(metadata, pdf_content)

            # Process through API
            result = await self.process_document_through_api(metadata, file_url, text_content)

            # Add timing info
            result["seeded_at"] = datetime.now().isoformat()
            result["metadata"] = metadata.__dict__

            return result

        except Exception as e:
            logger.error(f"❌ Failed to seed {metadata.filename}: {e}")
            return {
                "success": False,
                "error": str(e),
                "metadata": metadata.__dict__,
                "seeded_at": datetime.now().isoformat()
            }

    async def seed_all_documents(self) -> Dict[str, Any]:
        """Seed all demo documents"""
        logger.info("🌱 Starting demo data seeding...")

        results = {
            "total_documents": len(self.demo_documents),
            "successful": 0,
            "failed": 0,
            "results": [],
            "started_at": datetime.now().isoformat()
        }

        # Process documents sequentially to avoid overwhelming the API
        for i, metadata in enumerate(self.demo_documents, 1):
            logger.info(f"📋 Processing document {i}/{len(self.demo_documents)}: {metadata.filename}")

            result = await self.seed_single_document(metadata)
            results["results"].append(result)

            if result.get("success", False):
                results["successful"] += 1
                logger.info(f"✅ {i}/{len(self.demo_documents)} completed successfully")
            else:
                results["failed"] += 1
                logger.error(f"❌ {i}/{len(self.demo_documents)} failed")

            # Small delay between documents to be gentle on the API
            await asyncio.sleep(1)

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
        """Run end-to-end smoke test"""
        logger.info("🧪 Running end-to-end smoke test...")

        smoke_test_results = {
            "started_at": datetime.now().isoformat(),
            "tests": {}
        }

        try:
            # Test 1: Health check
            logger.info("🏥 Testing backend health...")
            health_ok = await self.check_backend_health()
            smoke_test_results["tests"]["backend_health"] = health_ok

            if not health_ok:
                smoke_test_results["tests"]["overall"] = False
                return smoke_test_results

            # Test 2: Search functionality
            logger.info("🔍 Testing search functionality...")
            try:
                async with httpx.AsyncClient(timeout=10.0) as client:
                    search_response = await client.get(f"{self.base_url}/api/v1/search?q=safety&limit=5")
                    search_ok = search_response.status_code == 200
                    smoke_test_results["tests"]["search"] = search_ok
                    if search_ok:
                        search_data = search_response.json()
                        logger.info(f"✅ Search returned {len(search_data.get('data', {}).get('documents', []))} results")
            except Exception as e:
                logger.error(f"❌ Search test failed: {e}")
                smoke_test_results["tests"]["search"] = False

            # Test 3: Upload and process a test document
            logger.info("📤 Testing document upload and processing...")
            test_doc = DocumentMetadata(
                filename="test/smoke_test_document.pdf",
                category="SAFETY",
                subcategory="Test Report",
                priority=8,
                department="SAFETY",
                language="en",
                created_by="test.user@kmrl.gov.in",
                description="URGENT: Smoke test document for end-to-end verification",
                tags=["test", "smoke", "urgent", "verification"]
            )

            process_result = await self.seed_single_document(test_doc)
            smoke_test_results["tests"]["document_processing"] = process_result.get("success", False)

            # Test 4: Check if notifications work
            logger.info("📬 Testing notification system...")
            try:
                async with httpx.AsyncClient(timeout=10.0) as client:
                    notification_data = {
                        "user_id": "smoke-test-user",
                        "recipient_email": "test@kmrl.gov.in"
                    }
                    notif_response = await client.post(
                        f"{self.base_url}/api/v1/notifications/test/",
                        json=notification_data
                    )
                    notif_ok = notif_response.status_code in [200, 201]
                    smoke_test_results["tests"]["notifications"] = notif_ok
            except Exception as e:
                logger.error(f"❌ Notification test failed: {e}")
                smoke_test_results["tests"]["notifications"] = False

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
                logger.info(f"{test_name}: {status}")

            if all_tests_passed:
                logger.info("🎉 ALL SMOKE TESTS PASSED!")
            else:
                logger.error("💥 Some smoke tests failed!")

            return smoke_test_results

        except Exception as e:
            logger.error(f"💥 Smoke test failed with exception: {e}")
            smoke_test_results["tests"]["overall"] = False
            smoke_test_results["error"] = str(e)
            return smoke_test_results

async def main():
    """Main function"""

    if len(sys.argv) < 2:
        print("Usage:")
        print("  python seed_demo_data.py seed           # Seed demo documents")
        print("  python seed_demo_data.py smoke-test     # Run smoke test")
        print("  python seed_demo_data.py full           # Seed + smoke test")
        sys.exit(1)

    command = sys.argv[1]
    seeder = DemoDataSeeder()

    try:
        if command == "seed":
            # Check backend first
            if not await seeder.check_backend_health():
                logger.error("❌ Backend not available. Please start the backend first.")
                sys.exit(1)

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
                sys.exit(1)

            logger.info("🚀 Running full demo preparation...")

            # Seed documents
            seed_result = await seeder.seed_all_documents()

            # Wait a moment for processing
            logger.info("⏳ Waiting for processing to complete...")
            await asyncio.sleep(5)

            # Run smoke test
            smoke_result = await seeder.run_smoke_test()

            # Combined results
            full_result = {
                "seeding": seed_result,
                "smoke_test": smoke_result,
                "overall_success": seed_result["successful"] > 0 and smoke_result["tests"]["overall"]
            }

            # Save results
            with open("demo_preparation_results.json", "w") as f:
                json.dump(full_result, f, indent=2)
            logger.info("📄 Full results saved to demo_preparation_results.json")

            if full_result["overall_success"]:
                logger.info("🎉 Demo preparation completed successfully!")
                logger.info("💡 Your DataTrack demo is ready!")
            else:
                logger.error("❌ Demo preparation had issues. Check the results file.")

        else:
            logger.error(f"❌ Unknown command: {command}")
            sys.exit(1)

    except Exception as e:
        logger.error(f"💥 Script failed: {e}")
        sys.exit(1)

if __name__ == "__main__":
    asyncio.run(main())
