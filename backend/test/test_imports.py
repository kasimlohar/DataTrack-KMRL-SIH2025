"""
Test script to check imports and Google Cloud Natural Language API.
"""

import sys
import os

# Add src to Python path
backend_dir = os.path.dirname(os.path.abspath(__file__))
src_dir = os.path.join(backend_dir, 'src')
sys.path.insert(0, src_dir)

print("🔍 Testing imports...")

try:
    # Test basic imports
    print("✅ Testing fastapi...")
    import fastapi
    print(f"   FastAPI version: {fastapi.__version__}")

    print("✅ Testing pydantic...")
    import pydantic
    print(f"   Pydantic version: {pydantic.__version__}")

    print("✅ Testing Google Cloud Language...")
    from google.cloud import language_v1
    print("   Google Cloud Language API imported successfully")

    print("✅ Testing Google Generative AI...")
    import google.generativeai as genai
    print(f"   Google Generative AI imported successfully")

    print("✅ Testing settings...")
    from config.settings import get_settings
    settings = get_settings()
    print(f"   Settings loaded: {settings.APP_NAME}")

    print("✅ Testing language classifier...")
    from models.language_classifier import get_language_classifier
    classifier = get_language_classifier()
    print("   Language classifier initialized successfully")

    print("✅ Testing classifier service...")
    from services.classifier import ClassifierService
    service = ClassifierService()
    print("   Classifier service initialized successfully")

    print("\\n🎉 All imports successful!")
    print("\\n📊 Configuration Summary:")
    print(f"   - Gemini API Key: {'✅ Configured' if settings.GEMINI_API_KEY else '❌ Missing'}")
    print(f"   - Google Cloud Credentials: {'✅ Configured' if settings.GOOGLE_APPLICATION_CREDENTIALS else '❌ Missing'}")
    print(f"   - Natural Language Primary: {'✅ Enabled' if settings.USE_NATURAL_LANGUAGE_PRIMARY else '❌ Disabled'}")
    print(f"   - Debug Mode: {'✅ Enabled' if settings.DEBUG else '❌ Disabled'}")

except Exception as e:
    print(f"❌ Import failed: {e}")
    import traceback
    traceback.print_exc()