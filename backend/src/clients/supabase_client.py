# backend/src/clients/supabase_client.py
from supabase import create_client
from ..config.settings import get_settings

_supabase_admin = None

def get_supabase_admin():
    """
    Get Supabase admin client using service role key.
    WARNING: This bypasses RLS - use only in server-side code.
    """
    global _supabase_admin
    if _supabase_admin is None:
        settings = get_settings()
        if not settings.SUPABASE_URL or not settings.SUPABASE_SERVICE_ROLE_KEY:
            raise ValueError("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set for admin access")

        _supabase_admin = create_client(
            settings.SUPABASE_URL,
            settings.SUPABASE_SERVICE_ROLE_KEY
        )
    return _supabase_admin
