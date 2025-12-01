"""
Configuration settings for DataTrack AI Service.
Updated with Google Cloud Natural Language API settings.

TEMP_SYNC CHANGES:
- Added QUEUE_ENABLED and FORCE_SYNC_PROCESSING flags for demo mode
- To disable queue system: set QUEUE_ENABLED=false or FORCE_SYNC_PROCESSING=true
- Revert: Remove TEMP_SYNC sections and restore original enqueue_job behavior
"""

import os
from pathlib import Path
from functools import lru_cache
from typing import Dict, List, Optional
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field, field_validator
from dotenv import load_dotenv

# Get the directory where this settings.py file is located
CONFIG_DIR = Path(__file__).resolve().parent
# Navigate up to ai-service directory (src/config -> src -> ai-service)
AI_SERVICE_DIR = CONFIG_DIR.parent.parent
# Path to .env file
DOTENV_PATH = AI_SERVICE_DIR / ".env"

# Explicitly load .env file BEFORE Settings class is instantiated
if DOTENV_PATH.exists():
    load_dotenv(dotenv_path=DOTENV_PATH, override=True)
    print(f"✅ Loaded .env from: {DOTENV_PATH}")
else:
    print(f"⚠️ .env file not found at: {DOTENV_PATH}")

# Debug: Print environment variable status
_gemini_key = os.environ.get("GEMINI_API_KEY", "")
if _gemini_key:
    _masked = f"{_gemini_key[:10]}...{_gemini_key[-4:]}" if len(_gemini_key) > 14 else "***"
    print(f"✅ GEMINI_API_KEY found in environment: {_masked}")
else:
    print("⚠️ GEMINI_API_KEY not found in environment variables")


class Settings(BaseSettings):
    """Application settings with environment variable support."""

    model_config = SettingsConfigDict(
        env_file=str(DOTENV_PATH),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore"
    )

    # Application
    APP_NAME: str = "DataTrack AI Service"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False
    ENVIRONMENT: str = "development"

    # Server
    HOST: str = "0.0.0.0"
    PORT: int = 8001
    # WORKERS: int = 4

    # Gemini AI
    GEMINI_API_KEY: str = Field(default="", description="Google Gemini API Key")
    GEMINI_MODEL: str = "gemini-2.0-flash"
    GEMINI_VISION_MODEL: str = "gemini-2.0-flash"
    GEMINI_EMBEDDING_MODEL: str = "text-embedding-004"
    GEMINI_MAX_RETRIES: int = 3
    GEMINI_TIMEOUT: float = 30.0
    GEMINI_RPM_LIMIT: int = 60  # Requests per minute
    GEMINI_TPM_LIMIT: int = 100000  # Tokens per minute

    # Google Cloud Vision (OCR)
    GOOGLE_CLOUD_PROJECT: Optional[str] = None
    GOOGLE_APPLICATION_CREDENTIALS: Optional[str] = None
    VISION_API_ENABLED: bool = False

    @field_validator("GOOGLE_APPLICATION_CREDENTIALS", mode="before")
    @classmethod
    def set_google_credentials_env(cls, v: Optional[str]) -> Optional[str]:
        """Set GOOGLE_APPLICATION_CREDENTIALS as OS environment variable."""
        if v and v.strip():
            v = v.strip()
            os.environ["GOOGLE_APPLICATION_CREDENTIALS"] = v
            print(f"✅ Set GOOGLE_APPLICATION_CREDENTIALS: {v}")
        return v

    # Redis Cache - Enabled for job queue
    REDIS_URL: str = "redis://localhost:6379/0"
    CACHE_TTL: int = 3600  # 1 hour default
    CACHE_ENABLED: bool = True  # Enabled for job queue functionality

    # Vector Store (Pinecone)
    PINECONE_API_KEY: Optional[str] = None
    PINECONE_ENVIRONMENT: str = "us-east-1"
    PINECONE_INDEX_NAME: str = "datatrack-documents"

    # Processing
    MAX_DOCUMENT_SIZE_MB: int = 50
    OCR_CONFIDENCE_THRESHOLD: float = 0.7
    CLASSIFICATION_CONFIDENCE_THRESHOLD: float = 0.85
    AUTO_APPROVAL_THRESHOLD: float = 0.95
    MAX_CONCURRENT_REQUESTS: int = 10
    BATCH_SIZE: int = 10

    # Rate Limiting
    RATE_LIMIT_REQUESTS: int = 100
    RATE_LIMIT_WINDOW: int = 60  # seconds

    # CORS
    ALLOWED_ORIGINS: List[str] = ["http://localhost:8080", "http://localhost:8080", "http://localhost:8001"]

    # Logging
    LOG_LEVEL: str = "INFO"
    LOG_FORMAT: str = "json"

    # Supabase (server-only)
    SUPABASE_URL: Optional[str] = None
    SUPABASE_SERVICE_ROLE_KEY: Optional[str] = None

    # Email Notifications (Resend)
    RESEND_API_KEY: Optional[str] = Field(default=None, env="RESEND_API_KEY")
    FROM_EMAIL: str = Field(default="noreply@datatrack.onrender.com", env="FROM_EMAIL")  # Use verified domain
    ADMIN_EMAIL: str = Field(default="admin@kmrl.gov.in", env="ADMIN_EMAIL")

    # Email Rate Limiting
    EMAIL_RATE_LIMIT: int = Field(default=1, env="EMAIL_RATE_LIMIT")  # 1 email per second
    EMAIL_BATCH_DELAY: float = Field(default=1.5, env="EMAIL_BATCH_DELAY")  # 1.5 second delay between batches

    # Notification Settings
    ENABLE_EMAIL_NOTIFICATIONS: bool = Field(default=True, env="ENABLE_EMAIL_NOTIFICATIONS")
    CRITICAL_PRIORITY_THRESHOLD: int = 8
    HIGH_PRIORITY_THRESHOLD: int = 6
    FRONTEND_URL: Optional[str] = Field(default="http://localhost:8080", env="FRONTEND_URL")

    # S3 Storage
    S3_BUCKET: str = Field(default="datatrack-dev", env="S3_BUCKET")
    S3_REGION: str = Field(default="us-east-1", env="S3_REGION")
    S3_ACCESS_KEY: str = Field(default="minioadmin", env="S3_ACCESS_KEY")
    S3_SECRET_KEY: str = Field(default="minioadmin", env="S3_SECRET_KEY")
    S3_ENDPOINT_URL: Optional[str] = Field(default=None, env="S3_ENDPOINT_URL")
    S3_FORCE_PATH_STYLE: bool = Field(default=True, env="S3_FORCE_PATH_STYLE")

    # TEMP_SYNC: Feature flags for queue system
    QUEUE_ENABLED: bool = Field(default=True, env="QUEUE_ENABLED")
    FORCE_SYNC_PROCESSING: bool = Field(default=False, env="FORCE_SYNC_PROCESSING")

    # Google Cloud Natural Language API
    GOOGLE_APPLICATION_CREDENTIALS: str = os.getenv("GOOGLE_APPLICATION_CREDENTIALS", "")
    GOOGLE_CLOUD_PROJECT: str = os.getenv("GOOGLE_CLOUD_PROJECT", "")

    # Classification settings
    USE_NATURAL_LANGUAGE_PRIMARY: bool = os.getenv("USE_NATURAL_LANGUAGE_PRIMARY", "true").lower() == "true"
    CLASSIFICATION_CONFIDENCE_THRESHOLD: float = float(os.getenv("CLASSIFICATION_CONFIDENCE_THRESHOLD", "0.6"))

    # Fallback settings
    ENABLE_GEMINI_FALLBACK: bool = os.getenv("ENABLE_GEMINI_FALLBACK", "true").lower() == "true"
    ENABLE_KEYWORD_FALLBACK: bool = os.getenv("ENABLE_KEYWORD_FALLBACK", "true").lower() == "true"

    @property
    def is_queue_enabled(self) -> bool:
        """TEMP_SYNC: Check if queue system should be used."""
        if self.FORCE_SYNC_PROCESSING:
            return False
        return self.QUEUE_ENABLED

    @field_validator("GEMINI_API_KEY", mode="before")
    @classmethod
    def validate_gemini_api_key(cls, v: str) -> str:
        """Validate Gemini API key is provided."""
        # Also try to get from environment directly as fallback
        if not v or v == "":
            v = os.environ.get("GEMINI_API_KEY", "")

        if not v or v.strip() == "":
            raise ValueError(
                "\n" + "="*60 + "\n"
                "ERROR: GEMINI_API_KEY is not configured!\n"
                "="*60 + "\n"
                "1. Create a .env file in ai-service/ directory\n"
                "2. Add: GEMINI_API_KEY=your_api_key_here\n"
                "3. Get key from: https://aistudio.google.com/app/apikey\n"
                "="*60
            )
        return v.strip()


# Singleton settings instance
_settings_instance: Optional[Settings] = None


def get_settings() -> Settings:
    """
    Get settings instance (singleton pattern).
    """
    global _settings_instance
    if _settings_instance is None:
        _settings_instance = Settings()
        # Log loaded API key (masked)
        api_key = _settings_instance.GEMINI_API_KEY
        masked_key = f"{api_key[:10]}...{api_key[-4:]}" if len(api_key) > 14 else "***"
        print(f"✅ Settings loaded. GEMINI_API_KEY: {masked_key}")
        print(f"   Model: {_settings_instance.GEMINI_MODEL}")
    return _settings_instance


# KMRL-specific constants
class KMRLConstants:
    """Domain-specific constants for KMRL document processing."""

    DEPARTMENTS = [
        "ENGINEERING",
        "OPERATIONS",
        "FINANCE",
        "SAFETY",
        "HR",
        "IT",
        "LEGAL",
        "ADMINISTRATION"
    ]

    DOCUMENT_CATEGORIES = [
        "ENGINEERING",
        "MAINTENANCE",
        "SAFETY",
        "FINANCIAL",
        "REGULATORY",
        "HR",
        "LEGAL",
        "OPERATIONAL"
    ]

    PRIORITY_LEVELS = {
        "CRITICAL": 10,
        "HIGH": 8,
        "MEDIUM": 5,
        "LOW": 3,
        "ROUTINE": 1
    }

    HIGH_URGENCY_KEYWORDS = [
        "urgent", "critical", "emergency", "immediate", "asap",
        "deadline", "priority", "important", "attention", "alert"
    ]

    SAFETY_KEYWORDS = [
        "safety", "incident", "accident", "hazard", "risk",
        "compliance", "violation", "inspection", "audit"
    ]

    SUPPORTED_LANGUAGES = ["en", "ml"]  # English and Malayalam

    MAX_TEXT_LENGTH = 100000  # Characters for processing
