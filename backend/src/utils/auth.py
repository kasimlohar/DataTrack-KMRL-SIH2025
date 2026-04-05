"""
Authentication utilities for Supabase JWT tokens.
"""

import jwt
import logging
from typing import Optional, Literal
from fastapi import HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from ..config.settings import get_settings

logger = logging.getLogger(__name__)

security = HTTPBearer(auto_error=False)

# Valid user roles matching frontend RBAC
UserRole = Literal["admin", "manager", "executive", "staff", "viewer"]

class AuthUser:
    def __init__(self, user_id: str, email: str, role: UserRole = "viewer"):
        self.id = user_id
        self.email = email
        self.role = role

async def verify_jwt_token(credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)) -> Optional[AuthUser]:
    """
    Verify Supabase JWT token and return user information.
    Returns None if no token or invalid token (for optional auth).
    """
    if not credentials:
        return None

    try:
        settings = get_settings()
        token = credentials.credentials

        # Use JWT secret for verification (can be Supabase JWT secret or custom)
        jwt_secret = settings.JWT_SECRET
        if not jwt_secret or jwt_secret == "datatrack-secret-key-change-in-production":
            logger.warning("JWT_SECRET not configured properly - using fallback unverified mode")
            payload = jwt.decode(token, options={"verify_signature": False})
        else:
            # Proper JWT verification with secret
            payload = jwt.decode(
                token, 
                jwt_secret, 
                algorithms=["HS256", "HS512"],
                options={"verify_signature": True}
            )

        user_id = payload.get("sub")
        email = payload.get("email")
        role_raw = payload.get("role", "viewer")
        
        # Normalize role to match allowed roles
        role: UserRole = _normalize_role(role_raw)

        if not user_id or not email:
            logger.warning("Invalid token payload: missing user_id or email")
            return None

        return AuthUser(user_id=user_id, email=email, role=role)

    except jwt.ExpiredSignatureError:
        logger.warning("JWT token expired")
        return None
    except jwt.InvalidTokenError as e:
        logger.warning(f"Invalid JWT token: {e}")
        return None
    except Exception as e:
        logger.error(f"JWT token verification failed: {e}")
        return None

async def require_auth(user: Optional[AuthUser] = Depends(verify_jwt_token)) -> AuthUser:
    """
    Require authenticated user. Raises 401 if not authenticated.
    """
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    return user

async def optional_auth(user: Optional[AuthUser] = Depends(verify_jwt_token)) -> Optional[AuthUser]:
    """
    Optional authentication. Returns user if authenticated, None otherwise.
    """
    return user

def _normalize_role(role_raw: str) -> UserRole:
    """
    Normalize role string to valid UserRole.
    Maps legacy 'user' role to 'viewer' for RBAC consistency.
    """
    role_lower = str(role_raw).lower().strip()
    
    # Map legacy or invalid roles to valid ones
    role_map = {
        "user": "viewer",
        "employee": "staff",
        "administrator": "admin",
        "exec": "executive",
        "mgr": "manager",
    }
    
    normalized = role_map.get(role_lower, role_lower)
    
    # Validate against allowed roles
    allowed_roles = ["admin", "manager", "executive", "staff", "viewer"]
    if normalized not in allowed_roles:
        logger.warning(f"Invalid role '{role_raw}', defaulting to 'viewer'")
        return "viewer"
    
    return normalized  # type: ignore
