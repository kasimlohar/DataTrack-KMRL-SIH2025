"""
AI Services Configuration for DataTrack-KMRL
Enhanced with Pydantic BaseSettings and comprehensive config management
"""

import os
import json
from pathlib import Path
from typing import Dict, List, Optional
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field, field_validator
from dotenv import load_dotenv
from google.oauth2 import service_account
from google.cloud import vision, translate_v2 as translate

# Get the directory where this settings.py file is located
CONFIG_DIR = Path(__file__).resolve().parent
# Navigate up to ai-services directory
AI_SERVICE_DIR = CONFIG_DIR.parent.parent
# Path to .env file
DOTENV_PATH = AI_SERVICE_DIR / ".env"

# Explicitly load .env file
if DOTENV_PATH.exists():
    load_dotenv(dotenv_path=DOTENV_PATH, override=True)
    print(f"✅ Loaded .env from: {DOTENV_PATH}")
else:
    print(f"⚠️ .env file not found at: {DOTENV_PATH}")


class Settings(BaseSettings):
    """Application settings with environment variable support."""

    model_config = SettingsConfigDict(
        env_file=str(DOTENV_PATH),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore"
    )

    # ==============================================
    # APPLICATION
    # ==============================================
    APP_NAME: str = Field(default="DataTrack AI Service", description="Application name")
    APP_VERSION: str = Field(default="1.0.0", description="Application version")
    DEBUG: bool = Field(default=False, description="Debug mode")
    ENVIRONMENT: str = Field(default="development", description="Environment (development/production)")

    # ==============================================
    # SERVER
    # ==============================================
    HOST: str = Field(default="0.0.0.0", description="Server host")
    PORT: int = Field(default=8001, description="Server port")
    # WORKERS: int = Field(default=4, description="Number of worker processes")

    # ==============================================
    # GEMINI AI
    # ==============================================
    GEMINI_API_KEY: str = Field(default="", description="Google Gemini API Key")
    GEMINI_MODEL: str = Field(default="gemini-2.5-flash", description="Gemini model for text processing")
    GEMINI_VISION_MODEL: str = Field(default="gemini-2.5-flash", description="Gemini model for vision/OCR")
    GEMINI_EMBEDDING_MODEL: str = Field(default="text-embedding-004", description="Gemini embedding model")
    GEMINI_MAX_RETRIES: int = Field(default=3, description="Maximum retry attempts for Gemini API")
    GEMINI_TIMEOUT: float = Field(default=30.0, description="Timeout for Gemini API calls (seconds)")
    GEMINI_RPM_LIMIT: int = Field(default=60, description="Requests per minute limit")
    GEMINI_TPM_LIMIT: int = Field(default=100000, description="Tokens per minute limit")

    @field_validator("GEMINI_API_KEY", mode="before")
    @classmethod
    def validate_gemini_api_key(cls, v: str) -> str:
        """Validate Gemini API key is provided."""
        if not v or v == "":
            v = os.environ.get("GEMINI_API_KEY", "")
        if not v or v.strip() == "":
            raise ValueError(
                "\n" + "="*60 + "\n"
                "ERROR: GEMINI_API_KEY is not configured!\n"
                "="*60 + "\n"
                "1. Create a .env file in ai-services/ directory\n"
                "2. Add: GEMINI_API_KEY=your_api_key_here\n"
                "3. Get key from: https://aistudio.google.com/app/apikey\n"
                "="*60
            )
        return v.strip()

    # ==============================================
    # GOOGLE CLOUD
    # ==============================================
    GOOGLE_APPLICATION_CREDENTIALS_JSON: Optional[str] = Field(
        default=None, 
        description="Google Cloud service account JSON credentials"
    )
    GOOGLE_CLOUD_PROJECT_ID: str = Field(
        default="gen-lang-client-0570901245", 
        description="Google Cloud Project ID"
    )
    GOOGLE_CLOUD_PROJECT: Optional[str] = Field(
        default=None, 
        description="Alternative Google Cloud Project ID"
    )
    GOOGLE_APPLICATION_CREDENTIALS: Optional[str] = Field(
        default=None, 
        description="Path to Google Cloud credentials file"
    )
    VISION_API_ENABLED: bool = Field(default=True, description="Enable Google Vision API for OCR")

    @field_validator("GOOGLE_APPLICATION_CREDENTIALS", mode="before")
    @classmethod
    def set_google_credentials_env(cls, v: Optional[str]) -> Optional[str]:
        """Set GOOGLE_APPLICATION_CREDENTIALS as OS environment variable."""
        if v and v.strip():
            v = v.strip()
            os.environ["GOOGLE_APPLICATION_CREDENTIALS"] = v
            print(f"✅ Set GOOGLE_APPLICATION_CREDENTIALS: {v}")
        return v

    # ==============================================
    # SUPABASE
    # ==============================================
    SUPABASE_URL: str = Field(
        default="https://extfyifanxhdjhwnehep.supabase.co",
        description="Supabase project URL"
    )
    SUPABASE_KEY: Optional[str] = Field(default=None, description="Supabase anon/public key")
    SUPABASE_SERVICE_ROLE_KEY: Optional[str] = Field(
        default=None, 
        description="Supabase service role key (backend only)"
    )
    DATABASE_URL: Optional[str] = Field(default=None, description="PostgreSQL connection string")

    # ==============================================
    # AWS S3
    # ==============================================
    AWS_ACCESS_KEY_ID: Optional[str] = Field(default=None, description="AWS access key")
    AWS_SECRET_ACCESS_KEY: Optional[str] = Field(default=None, description="AWS secret key")
    AWS_REGION: str = Field(default="us-east-1", description="AWS region")
    AWS_BUCKET_NAME: str = Field(default="kmrl-datatrack-docs", description="S3 bucket name")
    
    # Aliases for compatibility
    S3_ACCESS_KEY: Optional[str] = Field(default=None, description="S3 access key (alias)")
    S3_SECRET_KEY: Optional[str] = Field(default=None, description="S3 secret key (alias)")
    S3_BUCKET: Optional[str] = Field(default=None, description="S3 bucket (alias)")
    S3_REGION: Optional[str] = Field(default=None, description="S3 region (alias)")

    @field_validator("AWS_ACCESS_KEY_ID", mode="before")
    @classmethod
    def set_aws_access_key(cls, v: Optional[str]) -> Optional[str]:
        """Fallback to S3_ACCESS_KEY if AWS_ACCESS_KEY_ID not set."""
        return v or os.getenv("S3_ACCESS_KEY")

    @field_validator("AWS_SECRET_ACCESS_KEY", mode="before")
    @classmethod
    def set_aws_secret_key(cls, v: Optional[str]) -> Optional[str]:
        """Fallback to S3_SECRET_KEY if AWS_SECRET_ACCESS_KEY not set."""
        return v or os.getenv("S3_SECRET_KEY")

    # ==============================================
    # PINECONE VECTOR DATABASE
    # ==============================================
    PINECONE_API_KEY: Optional[str] = Field(default=None, description="Pinecone API key")
    PINECONE_ENVIRONMENT: str = Field(default="us-east-1-aws", description="Pinecone environment")
    PINECONE_INDEX_NAME: str = Field(default="kmrl-documents", description="Pinecone index name")

    # ==============================================
    # REDIS CACHE
    # ==============================================
    # REDIS_URL: str = Field(default="redis://localhost:6379/0", description="Redis connection URL")
    # CACHE_TTL: int = Field(default=3600, description="Cache TTL in seconds")
    # CACHE_ENABLED: bool = Field(default=False, description="Enable Redis caching")
    # CELERY_BROKER_URL: Optional[str] = Field(
    #     default=None, 
    #     description="Celery broker URL (defaults to Redis)"
    # )

    # @field_validator("CELERY_BROKER_URL", mode="before")
    # @classmethod
    # def set_celery_broker(cls, v: Optional[str]) -> Optional[str]:
    #     """Default Celery broker to Redis URL."""
    #     return v or os.getenv("REDIS_URL", "redis://localhost:6379/0")

    # ==============================================
    # PROCESSING SETTINGS
    # ==============================================
    MAX_DOCUMENT_SIZE_MB: int = Field(default=50, description="Maximum document size in MB")
    MAX_TEXT_LENGTH: int = Field(default=100000, description="Maximum text length for processing")
    BATCH_SIZE: int = Field(default=10, description="Batch processing size")
    BATCH_SIZE_LIMIT: int = Field(default=10, description="Maximum batch size limit")
    MAX_CONCURRENT_REQUESTS: int = Field(default=10, description="Maximum concurrent requests")
    
    # OCR Settings
    OCR_CONFIDENCE_THRESHOLD: float = Field(
        default=0.7, 
        description="Minimum OCR confidence threshold (0.0-1.0)"
    )
    
    # Classification Settings
    CLASSIFICATION_CONFIDENCE_THRESHOLD: float = Field(
        default=0.85,
        description="Minimum classification confidence threshold"
    )
    AUTO_APPROVAL_THRESHOLD: float = Field(
        default=0.95,
        description="Auto-approval threshold for high-confidence classifications"
    )
    USE_NATURAL_LANGUAGE_PRIMARY: bool = Field(
        default=True,
        description="Use natural language classification as primary method"
    )
    ENABLE_GEMINI_FALLBACK: bool = Field(
        default=True,
        description="Enable Gemini fallback for classification"
    )
    ENABLE_KEYWORD_FALLBACK: bool = Field(
        default=True,
        description="Enable keyword-based fallback for classification"
    )

    # ==============================================
    # EMAIL/NOTIFICATIONS
    # ==============================================
    RESEND_API_KEY: Optional[str] = Field(default=None, description="Resend email API key")
    FROM_EMAIL: str = Field(default="onboarding@resend.dev", description="From email address")
    ADMIN_EMAIL: Optional[str] = Field(default=None, description="Admin notification email")
    TEST_EMAIL: Optional[str] = Field(default=None, description="Test email address")
    ENABLE_EMAIL_NOTIFICATIONS: bool = Field(
        default=False,
        description="Enable email notifications"
    )
    CRITICAL_PRIORITY_THRESHOLD: int = Field(
        default=8,
        description="Priority score threshold for critical notifications"
    )
    HIGH_PRIORITY_THRESHOLD: int = Field(
        default=6,
        description="Priority score threshold for high priority notifications"
    )
    FRONTEND_URL: str = Field(
        default="http://localhost:3000",
        description="Frontend application URL"
    )
    EMAIL_RATE_LIMIT: int = Field(default=1, description="Email rate limit (per second)")
    EMAIL_BATCH_DELAY: float = Field(default=1.5, description="Email batch delay (seconds)")

    # ==============================================
    # WORKER SETTINGS
    # ==============================================
    # WORKER_DEMO_MODE: bool = Field(
    #     default=False,
    #     description="Enable demo mode (bypass S3 uploads)"
    # )
    # DEV_SYNC_PROCESSING: bool = Field(
    #     default=False,
    #     description="Enable synchronous processing in development"
    # )

    # ==============================================
    # RATE LIMITING & CORS
    # ==============================================
    RATE_LIMIT_REQUESTS: int = Field(default=100, description="Rate limit requests per window")
    RATE_LIMIT_WINDOW: int = Field(default=60, description="Rate limit window in seconds")
    ALLOWED_ORIGINS: List[str] = Field(
        default=["http://localhost:3000", "http://localhost:8001", "http://localhost:8080"],
        description="CORS allowed origins"
    )

    # ==============================================
    # LOGGING
    # ==============================================
    LOG_LEVEL: str = Field(default="INFO", description="Logging level")
    LOG_FORMAT: str = Field(default="json", description="Log output format")


# Singleton settings instance
_settings_instance: Optional[Settings] = None


def get_settings() -> Settings:
    """Get settings instance (singleton pattern)."""
    global _settings_instance
    if _settings_instance is None:
        _settings_instance = Settings()
        # Log loaded API key (masked)
        api_key = _settings_instance.GEMINI_API_KEY
        masked_key = f"{api_key[:10]}...{api_key[-4:]}" if len(api_key) > 14 else "***"
        print(f"✅ Settings loaded. GEMINI_API_KEY: {masked_key}")
        print(f"   Model: {_settings_instance.GEMINI_MODEL}")
    return _settings_instance


# ==============================================
# LEGACY CONFIG CLASS (for backward compatibility)
# ==============================================
class Config:
    """Legacy configuration class for Google Cloud services - maintained for compatibility"""
    
    PROJECT_ID = "gen-lang-client-0570901245"
    
    # KMRL Specific Language Mappings
    LANGUAGE_NAMES = {
        'en': 'English', 'ml': 'Malayalam',
        'hi': 'Hindi', 'ta': 'Tamil', 'te': 'Telugu', 'kn': 'Kannada',
        'gu': 'Gujarati', 'bn': 'Bengali', 'pa': 'Punjabi', 'mr': 'Marathi',
        'or': 'Odia', 'as': 'Assamese', 'ur': 'Urdu', 'sa': 'Sanskrit',
        'es': 'Spanish', 'fr': 'French', 'de': 'German', 'zh': 'Chinese',
        'ja': 'Japanese', 'ko': 'Korean', 'ar': 'Arabic', 'ru': 'Russian',
        'it': 'Italian', 'pt': 'Portuguese'
    }
    
    # KMRL Document Categories
    KMRL_DOCUMENT_CATEGORIES = {
        'engineering': 'Engineering & Technical',
        'safety': 'Safety & Security',
        'financial': 'Financial & Procurement', 
        'hr': 'Human Resources',
        'operations': 'Operations & Maintenance',
        'regulatory': 'Regulatory & Compliance',
        'environment': 'Environmental Impact',
        'legal': 'Legal & Contracts',
        'training': 'Training & Development',
        'general': 'General Administration'
    }
    
    @classmethod
    def get_credentials(cls) -> service_account.Credentials:
        """Get Google Cloud credentials from environment variable"""
        print("[CONFIG] Loading Google Cloud credentials for DataTrack-KMRL...")
        
        credentials_json = os.getenv('GOOGLE_APPLICATION_CREDENTIALS_JSON')
        if not credentials_json:
            raise ValueError("GOOGLE_APPLICATION_CREDENTIALS_JSON environment variable is required")
        
        try:
            print("[CONFIG] Using credentials from environment variable")
            credentials_dict = json.loads(credentials_json)
            return service_account.Credentials.from_service_account_info(credentials_dict)
        except (json.JSONDecodeError, ValueError) as e:
            raise ValueError(f"Failed to parse credentials from environment: {e}")
    
    @classmethod
    def get_vision_client(cls) -> vision.ImageAnnotatorClient:
        """Get configured Vision API client for OCR processing"""
        try:
            credentials = cls.get_credentials()
            print("[CONFIG] Initializing Google Vision client...")
            print(f"[CONFIG] Service account email: {credentials.service_account_email}")
            print(f"[CONFIG] Project ID: {cls.PROJECT_ID}")
            client = vision.ImageAnnotatorClient(credentials=credentials)
            print("[CONFIG] ✅ Vision client created successfully")
            return client
        except Exception as e:
            print(f"[CONFIG] ❌ Failed to create Vision client: {e}")
            raise
    
    @classmethod
    def get_translate_client(cls) -> translate.Client:
        """Get configured Translation API client"""
        credentials = cls.get_credentials()
        print("[CONFIG] Initializing Google Translation client...")
        return translate.Client(credentials=credentials)
    
    @classmethod
    def get_language_name(cls, language_code: str) -> str:
        """Convert language code to full name"""
        return cls.LANGUAGE_NAMES.get(language_code, language_code.upper())
    
    @classmethod
    def get_kmrl_category_name(cls, category_code: str) -> str:
        """Get KMRL document category full name"""
        return cls.KMRL_DOCUMENT_CATEGORIES.get(category_code, 'Unknown Category')
