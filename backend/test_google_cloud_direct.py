#!/usr/bin/env python3
"""
Direct test of Google Cloud Natural Language API to identify the issue.
"""

import os
import sys
import logging
from google.cloud import language_v1
from google.oauth2 import service_account

# Configure logging
logging.basicConfig(level=logging.DEBUG)
logger = logging.getLogger(__name__)

def test_google_cloud_api():
    """Test Google Cloud Natural Language API directly."""

    # Set credentials path
    credentials_path = r"D:\SIH 2025\KMRL Project\DataTrack-KMRL-SIH2025\service-account.json"
    os.environ['GOOGLE_APPLICATION_CREDENTIALS'] = credentials_path

    print(f"🔧 Testing Google Cloud Natural Language API")
    print(f"📁 Credentials path: {credentials_path}")
    print(f"📁 File exists: {os.path.exists(credentials_path)}")

    try:
        # Initialize client
        print("\n1️⃣ Initializing client...")

        if os.path.exists(credentials_path):
            credentials = service_account.Credentials.from_service_account_file(credentials_path)
            client = language_v1.LanguageServiceClient(credentials=credentials)
            print("✅ Client initialized with service account")
        else:
            client = language_v1.LanguageServiceClient()
            print("✅ Client initialized with default credentials")

        # Test text classification
        print("\n2️⃣ Testing text classification...")

        # Use longer text that meets Google's minimum token requirement (typically 20+ words)
        text = """Safety incident report for KMRL operations on November 27, 2025. During routine
        morning operations at Aluva Metro Station, a minor technical issue was detected with the
        automatic door system on Train Set MS-001. The safety protocols were immediately activated
        and passengers were safely evacuated from the affected coach. Engineering team conducted
        thorough inspection and repair work. All safety checks passed and normal operations resumed
        within 30 minutes. Incident logged for future preventive maintenance scheduling."""

        document = language_v1.Document(
            content=text,
            type_=language_v1.Document.Type.PLAIN_TEXT,
            language="en"
        )

        print(f"📝 Test text: {text[:100]}... ({len(text.split())} words)")

        # Try classification
        print("\n3️⃣ Calling classify_text API...")
        classification_response = client.classify_text(request={"document": document})

        print(f"✅ Classification successful!")
        print(f"📊 Number of categories: {len(classification_response.categories)}")

        for category in classification_response.categories:
            print(f"   📂 Category: {category.name}")
            print(f"   📊 Confidence: {category.confidence:.2%}")

        # Try sentiment analysis
        print("\n4️⃣ Testing sentiment analysis...")
        sentiment_response = client.analyze_sentiment(request={"document": document})

        print(f"✅ Sentiment analysis successful!")
        print(f"😊 Sentiment score: {sentiment_response.document_sentiment.score}")
        print(f"📏 Magnitude: {sentiment_response.document_sentiment.magnitude}")

        return True

    except Exception as e:
        print(f"\n❌ ERROR: {str(e)}")
        print(f"❌ Error type: {type(e).__name__}")

        if hasattr(e, 'code'):
            print(f"❌ Error code: {e.code}")
        if hasattr(e, 'details'):
            print(f"❌ Error details: {e.details}")
        if hasattr(e, 'reason'):
            print(f"❌ Error reason: {e.reason}")

        # Check common issues
        if "PERMISSION_DENIED" in str(e):
            print("\n💡 SOLUTION: Enable Natural Language API in your Google Cloud project")
            print("   1. Go to https://console.cloud.google.com/")
            print("   2. Select your project: aiagent-465805")
            print("   3. Enable Cloud Natural Language API")
            print("   4. Make sure your service account has 'Cloud Natural Language API User' role")

        elif "UNAUTHENTICATED" in str(e):
            print("\n💡 SOLUTION: Check authentication")
            print("   1. Verify service account credentials file")
            print("   2. Check GOOGLE_APPLICATION_CREDENTIALS environment variable")

        elif "too few tokens" in str(e):
            print("\n💡 SOLUTION: Text is too short for classification")
            print("   1. Google Cloud Natural Language API requires ~20+ words minimum")
            print("   2. For shorter texts, use keyword-based fallback classification")
            print("   3. Consider combining short documents or using entity extraction instead")

        elif "QUOTA_EXCEEDED" in str(e):
            print("\n💡 SOLUTION: Check API quotas")
            print("   1. Enable billing for your project")
            print("   2. Check API quotas in Cloud Console")

        return False

if __name__ == "__main__":
    print("🧪 Direct Google Cloud Natural Language API Test")
    print("=" * 60)

    success = test_google_cloud_api()

    if success:
        print("\n🎉 Google Cloud Natural Language API is working correctly!")
    else:
        print("\n❌ Google Cloud Natural Language API test failed")
        print("Please check the error messages above for solutions.")
