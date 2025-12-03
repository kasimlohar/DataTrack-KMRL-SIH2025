"""
Authentication utilities for Supabase JWT tokens.
"""

import jwt
import logging
from typing import Optional
from fastapi import HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from ..config.settings import get_settings

logger = logging.getLogger(__name__)

security = HTTPBearer(auto_error=False)

class AuthUser:
    def __init__(self, user_id: str, email: str, role: str = "user"):
        self.id = user_id
        self.email = email
        self.role = role

async def verify_jwt_token(credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)) -> Optional[AuthUser]:
    """
    Verify authentication token and return user information.
    Supports both demo tokens (demo:user_id:role) and Supabase JWT tokens.
    Returns None if no token or invalid token (for optional auth).
    """
    if not credentials:
        return None

    try:
        token = credentials.credentials

        # Handle demo token format: demo:user_id:role
        if token.startswith("demo:"):
            parts = token.split(":")
            if len(parts) >= 3:
                user_id = parts[1]
                role = parts[2] if len(parts) > 2 else "user"
                # Generate demo email from user_id
                email = f"demo-user-{user_id[:8]}@demo.com"
                
                logger.info(f"Demo token authenticated for user: {user_id}")
                return AuthUser(user_id=user_id, email=email, role=role)

        # Handle Supabase JWT tokens
        try:
            # Decode without verification for demo (NEVER do this in production!)
            payload = jwt.decode(token, options={"verify_signature": False})

            user_id = payload.get("sub")
            email = payload.get("email")
            role = payload.get("role", "user")

            if not user_id or not email:
                logger.warning("Invalid JWT token payload")
                return None

            logger.info(f"JWT token authenticated for user: {email}")
            return AuthUser(user_id=user_id, email=email, role=role)

        except Exception as jwt_error:
            logger.warning(f"JWT token decode failed: {jwt_error}")
            return None

    except Exception as e:
        logger.warning(f"Token verification failed: {e}")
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
