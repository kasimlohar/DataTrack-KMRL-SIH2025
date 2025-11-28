"""
Supabase client for server-side operations.

This module provides server-side Supabase client using the service role key.
The service role key bypasses Row Level Security (RLS) and should only be used
in backend server code for administrative operations.

For client-side operations (frontend), use the public anon key with RLS.
"""

import logging
from typing import Optional, Dict, Any, List
from supabase import create_client, Client
from ..config.settings import get_settings

logger = logging.getLogger(__name__)

# Global client instances (singletons)
_supabase_admin: Optional[Client] = None
_supabase_anon: Optional[Client] = None


def get_supabase_admin() -> Client:
    """
    Get Supabase admin client using service role key.

    WARNING: This client bypasses Row Level Security (RLS).
    Use only in server-side code for administrative operations.

    Returns:
        Client: Supabase client with service role privileges

    Raises:
        ValueError: If Supabase configuration is missing
        Exception: If client initialization fails
    """
    global _supabase_admin

    if _supabase_admin is None:
        settings = get_settings()

        # Validate configuration
        if not settings.SUPABASE_URL:
            raise ValueError("SUPABASE_URL environment variable is required")
        if not settings.SUPABASE_SERVICE_ROLE_KEY:
            raise ValueError("SUPABASE_SERVICE_ROLE_KEY environment variable is required")

        try:
            _supabase_admin = create_client(
                settings.SUPABASE_URL,
                settings.SUPABASE_SERVICE_ROLE_KEY
            )

            # Test the connection with a simple query
            _test_connection(_supabase_admin)

            logger.info("✅ Supabase admin client initialized successfully")

        except Exception as e:
            logger.error(f"❌ Failed to initialize Supabase admin client: {e}")
            raise Exception(f"Supabase initialization failed: {e}")

    return _supabase_admin


def get_supabase_anon() -> Client:
    """
    Get Supabase anonymous client using public anon key.

    This client respects Row Level Security (RLS) policies.
    Use for operations that should be limited by RLS.

    Returns:
        Client: Supabase client with anonymous privileges
    """
    global _supabase_anon

    if _supabase_anon is None:
        settings = get_settings()

        # For this demo, we'll create the anon client with a dummy anon key
        # In production, you'd have the actual anon key in settings
        anon_key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNoeXNyYWJ1YmFocnJvc3pucXJ2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg0ODE5NzEsImV4cCI6MjA3NDA1Nzk3MX0.TMri2aOLvIG5FqBWttgCxggx6gYxaJFcH3zyfxgKev8"

        try:
            _supabase_anon = create_client(
                settings.SUPABASE_URL,
                anon_key
            )
            logger.info("✅ Supabase anonymous client initialized successfully")
        except Exception as e:
            logger.error(f"❌ Failed to initialize Supabase anonymous client: {e}")
            raise Exception(f"Supabase anonymous client initialization failed: {e}")

    return _supabase_anon


def _test_connection(client: Client) -> bool:
    """
    Test Supabase connection with a simple query.

    Args:
        client: Supabase client to test

    Returns:
        bool: True if connection successful

    Raises:
        Exception: If connection test fails
    """
    try:
        # Simple query to test connection
        # This should work even if the table doesn't exist - it will just return an error we can catch
        result = client.table('documents').select('id').limit(1).execute()
        logger.info("✅ Supabase connection test successful")
        return True
    except Exception as e:
        # Log the error but don't fail - the table might not exist yet during initial setup
        logger.warning(f"⚠️ Supabase connection test warning (may be normal during setup): {e}")
        return False


def check_supabase_health() -> Dict[str, Any]:
    """
    Check Supabase service health and configuration.

    Returns:
        Dict with health status information
    """
    try:
        settings = get_settings()

        # Check configuration
        config_status = {
            "url_configured": bool(settings.SUPABASE_URL),
            "service_key_configured": bool(settings.SUPABASE_SERVICE_ROLE_KEY)
        }

        if not all(config_status.values()):
            return {
                "status": "unhealthy",
                "config": config_status,
                "error": "Missing Supabase configuration"
            }

        # Test client initialization
        try:
            client = get_supabase_admin()
            connection_ok = _test_connection(client)

            return {
                "status": "healthy" if connection_ok else "degraded",
                "config": config_status,
                "connection": connection_ok,
                "url": settings.SUPABASE_URL.split('@')[1] if '@' in settings.SUPABASE_URL else "configured"
            }

        except Exception as e:
            return {
                "status": "unhealthy",
                "config": config_status,
                "connection": False,
                "error": str(e)
            }

    except Exception as e:
        return {
            "status": "unhealthy",
            "error": f"Health check failed: {e}"
        }
