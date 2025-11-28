"""
Demo user setup script for Supabase Auth.
Creates demo users for testing the authentication flow.
"""

import asyncio
import logging
import os
from dotenv import load_dotenv
from supabase import create_client

# Load environment variables
load_dotenv()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Supabase configuration from environment variables
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

if not SUPABASE_URL or not SUPABASE_SERVICE_ROLE_KEY:
    logger.error("Missing required environment variables: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY")
    exit(1)

logger.info(f"Using Supabase URL: {SUPABASE_URL}")
logger.info(f"Service key starts with: {SUPABASE_SERVICE_ROLE_KEY[:20]}...")

DEMO_USERS = [
    {
        "email": "test@kmrl.co.in",
        "password": "password123",
        "name": "Test User",
        "role": "user"
    },
    {
        "email": "admin@kmrl.gov.in",
        "password": "admin123",
        "name": "Admin User",
        "role": "admin"
    },
    {
        "email": "safety@kmrl.gov.in",
        "password": "safety123",
        "name": "Safety Officer",
        "role": "safety_officer"
    }
]

async def create_demo_users():
    """Create demo users in Supabase Auth."""

    # Initialize Supabase client with service role key
    supabase = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

    logger.info("Creating demo users...")

    for user_data in DEMO_USERS:
        try:
            # Create user with admin client
            response = supabase.auth.admin.create_user({
                "email": user_data["email"],
                "password": user_data["password"],
                "user_metadata": {
                    "name": user_data["name"],
                    "role": user_data["role"]
                },
                "email_confirm": True  # Auto-confirm email for demo
            })

            if response.user:
                logger.info(f"✅ Created user: {user_data['email']} ({user_data['name']})")
            else:
                logger.error(f"❌ Failed to create user: {user_data['email']}")

        except Exception as e:
            if "already registered" in str(e).lower():
                logger.info(f"ℹ️ User already exists: {user_data['email']}")
            else:
                logger.error(f"❌ Error creating user {user_data['email']}: {e}")

async def add_sample_documents():
    """Add some sample documents for demo users."""

    supabase = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

    # Get test user ID
    try:
        users = supabase.auth.admin.list_users()
        test_user = None

        for user in users:
            if user.email == "test@kmrl.co.in":
                test_user = user
                break

        if not test_user:
            logger.warning("Test user not found, skipping sample documents")
            return

        # Create documents with document_versions to match the schema
        documents_data = [
            {
                "title": "Safety Inspection Report - Aluva Station",
                "description": "Comprehensive safety inspection report for Aluva Metro Station",
                "category": "SAFETY",
                "status": "COMPLETED",
                "created_by": test_user.id,
                "priority": 8,
                "summary": "Safety inspection report for Aluva station. All systems operational.",
                "language": "en"
            },
            {
                "title": "Q3 Financial Report",
                "description": "Quarterly financial performance report",
                "category": "FINANCIAL", 
                "status": "COMPLETED",
                "created_by": test_user.id,
                "priority": 5,
                "summary": "Q3 financial report showing 12% revenue increase.",
                "language": "en"
            },
            {
                "title": "Engineering Maintenance Log",
                "description": "Daily maintenance log for engineering systems",
                "category": "ENGINEERING",
                "status": "PROCESSING", 
                "created_by": test_user.id,
                "priority": 6,
                "summary": "Routine maintenance activities and system checks.",
                "language": "en"
            }
        ]

        for doc_data in documents_data:
            try:
                # Insert document
                doc_result = supabase.table("documents").insert(doc_data).execute()
                if doc_result.data and len(doc_result.data) > 0:
                    doc_id = doc_result.data[0]['id']
                    logger.info(f"✅ Added sample document: {doc_data['title']}")
                    
                    # Add a document version for completeness
                    version_data = {
                        "document_id": doc_id,
                        "storage_path": f"documents/{doc_data['title'].lower().replace(' ', '_')}.pdf",
                        "storage_provider": "s3",
                        "mime_type": "application/pdf",
                        "size_bytes": 245760,
                        "uploader_id": test_user.id
                    }
                    
                    version_result = supabase.table("document_versions").insert(version_data).execute()
                    if version_result.data:
                        logger.info(f"✅ Added document version for: {doc_data['title']}")
                else:
                    logger.error(f"❌ Failed to insert document: {doc_data['title']}")
                    
            except Exception as e:
                if "already exists" in str(e).lower() or "duplicate" in str(e).lower():
                    logger.info(f"ℹ️ Document already exists: {doc_data['title']}")
                else:
                    logger.error(f"❌ Error adding document {doc_data['title']}: {e}")

    except Exception as e:
        logger.error(f"❌ Error adding sample documents: {e}")

async def main():
    """Main setup function."""
    logger.info("🚀 Starting DataTrack demo setup...")

    await create_demo_users()
    await add_sample_documents()

    logger.info("✅ Demo setup completed!")
    logger.info("\nDemo Users Created:")
    logger.info("• test@kmrl.co.in / password123")
    logger.info("• admin@kmrl.gov.in / admin123")
    logger.info("• safety@kmrl.gov.in / safety123")
    logger.info("\nYou can now test the authentication flow!")

if __name__ == "__main__":
    asyncio.run(main())
