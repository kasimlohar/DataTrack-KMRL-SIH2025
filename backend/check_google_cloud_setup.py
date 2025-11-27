#!/usr/bin/env python3
"""
Check Google Cloud project configuration and permissions.
"""

import os
import json
from google.oauth2 import service_account
from google.api_core import exceptions

def check_project_config():
    """Check project configuration and API status."""

    credentials_path = r"D:\SIH 2025\KMRL Project\DataTrack-KMRL-SIH2025\service-account.json"

    print("🔍 Checking Google Cloud Project Configuration")
    print("=" * 60)

    # Read service account info
    try:
        with open(credentials_path, 'r') as f:
            sa_info = json.load(f)

        print(f"📋 Project ID: {sa_info.get('project_id')}")
        print(f"📧 Service Account: {sa_info.get('client_email')}")
        print(f"🔑 Private Key ID: {sa_info.get('private_key_id')[:10]}...")

        # Load credentials
        credentials = service_account.Credentials.from_service_account_file(
            credentials_path,
            scopes=['https://www.googleapis.com/auth/cloud-platform']
        )

        print(f"✅ Credentials loaded successfully")

        # Test Natural Language API specifically
        print("\n🧪 Testing Natural Language API Access...")

        from google.cloud import language_v1

        try:
            client = language_v1.LanguageServiceClient(credentials=credentials)

            # Try a simple API call
            document = language_v1.Document(
                content="Hello world",
                type_=language_v1.Document.Type.PLAIN_TEXT
            )

            # This will fail if API isn't enabled or permissions are missing
            response = client.analyze_sentiment(request={"document": document})
            print("✅ Natural Language API is working!")
            return True

        except exceptions.PermissionDenied as e:
            print(f"❌ Permission denied: {e}")
            print("\n💡 Solutions:")
            print("1. Enable Cloud Natural Language API in your project:")
            print("   https://console.cloud.google.com/apis/api/language.googleapis.com/")
            print("2. Add 'Cloud Natural Language API Service Agent' role to service account")
            return False

        except exceptions.Unauthenticated as e:
            print(f"❌ Authentication failed: {e}")
            print("\n💡 Solutions:")
            print("1. Check service account key file")
            print("2. Verify project ID in credentials")
            return False

        except Exception as e:
            print(f"❌ Unexpected error: {e}")
            print(f"❌ Error type: {type(e).__name__}")
            return False

    except FileNotFoundError:
        print(f"❌ Service account file not found: {credentials_path}")
        return False
    except json.JSONDecodeError:
        print(f"❌ Invalid JSON in service account file")
        return False
    except Exception as e:
        print(f"❌ Unexpected error: {e}")
        return False

def print_setup_instructions():
    """Print setup instructions."""

    print("\n🔧 Setup Instructions for Google Cloud Natural Language API")
    print("=" * 60)

    print("\n1. Enable the API:")
    print("   • Go to: https://console.cloud.google.com/apis/library/language.googleapis.com")
    print("   • Select project: aiagent-465805")
    print("   • Click 'ENABLE' button")

    print("\n2. Grant Service Account Permissions:")
    print("   • Go to: https://console.cloud.google.com/iam-admin/iam")
    print("   • Find: datatrack-vision-service@aiagent-465805.iam.gserviceaccount.com")
    print("   • Edit permissions and add these roles:")
    print("     - Cloud Natural Language API Service Agent")
    print("     - Or use 'AI Platform Developer' for broader access")

    print("\n3. Alternative: Create new service account with proper permissions")
    print("   • Go to: https://console.cloud.google.com/iam-admin/serviceaccounts")
    print("   • Create new service account")
    print("   • Add roles: Vision API User + Natural Language API Service Agent")
    print("   • Generate new key file")

    print("\n4. Test the setup:")
    print("   python test_google_cloud_direct.py")

if __name__ == "__main__":
    success = check_project_config()

    if not success:
        print_setup_instructions()

    print(f"\n{'🎉 Setup complete!' if success else '❌ Setup required'}")
