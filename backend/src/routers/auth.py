"""
Authentication router for DataTrack backend.
Provides JWT validation and user info endpoints.
"""

import logging
from typing import Optional, Dict, Any
from fastapi import APIRouter, HTTPException, Depends, Header
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import jwt
import httpx
from datetime import datetime

from ..config.settings import get_settings

logger = logging.getLogger(__name__)

# Initialize router
router = APIRouter(prefix="/auth", tags=["Authentication"])
security = HTTPBearer()

# Supabase JWT validation
class SupabaseJWTValidator:
    def __init__(self):
        self.settings = get_settings()
        self.supabase_url = self.settings.SUPABASE_URL
        self.supabase_service_key = self.settings.SUPABASE_SERVICE_ROLE_KEY
        self.jwks_cache = {}
        self.cache_expiry = None

    async def get_jwks(self):
        """Get JSON Web Key Set from Supabase."""
        try:
            # Cache JWKS for 1 hour
            if self.jwks_cache and self.cache_expiry and datetime.now() < self.cache_expiry:
                return self.jwks_cache

            # Extract project reference from URL
            # Format: https://[project_ref].supabase.co
            project_ref = self.supabase_url.split("//")[1].split(".")[0]
            jwks_url = f"https://{project_ref}.supabase.co/.well-known/jwks"

            async with httpx.AsyncClient() as client:
                response = await client.get(jwks_url, timeout=10)
                response.raise_for_status()

                self.jwks_cache = response.json()
                from datetime import timedelta
                self.cache_expiry = datetime.now() + timedelta(hours=1)

                return self.jwks_cache

        except Exception as e:
            logger.error(f"Failed to fetch JWKS: {e}")
            raise HTTPException(
                status_code=500,
                detail="Authentication service unavailable"
            )

    async def validate_token(self, token: str) -> Dict[str, Any]:
        """Validate JWT token and return user data."""
        try:
            # Decode JWT header to get key ID
            header = jwt.get_unverified_header(token)
            kid = header.get('kid')

            if not kid:
                raise HTTPException(
                    status_code=401,
                    detail="Invalid token: missing key ID"
                )

            # Get JWKS and find matching key
            jwks = await self.get_jwks()
            key = None

            for jwk in jwks.get('keys', []):
                if jwk.get('kid') == kid:
                    key = jwt.algorithms.RSAAlgorithm.from_jwk(jwk)
                    break

            if not key:
                raise HTTPException(
                    status_code=401,
                    detail="Invalid token: key not found"
                )

            # Verify and decode token
            payload = jwt.decode(
                token,
                key,
                algorithms=['RS256'],
                audience='authenticated',
                options={"verify_exp": True}
            )

            return payload

        except jwt.ExpiredSignatureError:
            raise HTTPException(
                status_code=401,
                detail="Token has expired"
            )
        except jwt.InvalidTokenError as e:
            logger.warning(f"Invalid JWT token: {e}")
            raise HTTPException(
                status_code=401,
                detail="Invalid token"
            )
        except Exception as e:
            logger.error(f"Token validation error: {e}")
            raise HTTPException(
                status_code=401,
                detail="Authentication failed"
            )

# Create validator instance
jwt_validator = SupabaseJWTValidator()

async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
) -> Dict[str, Any]:
    """
    Dependency to get current authenticated user from JWT token.
    """
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=401,
            detail="Authorization header missing"
        )

    token = credentials.credentials
    payload = await jwt_validator.validate_token(token)

    return {
        "id": payload.get("sub"),
        "email": payload.get("email"),
        "user_metadata": payload.get("user_metadata", {}),
        "app_metadata": payload.get("app_metadata", {}),
        "aud": payload.get("aud"),
        "exp": payload.get("exp"),
        "iat": payload.get("iat")
    }

@router.get("/me")
async def get_user_info(
    current_user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Get current authenticated user information.

    Returns safe user fields after validating the JWT token server-side.
    """
    try:
        # Extract safe user fields
        user_info = {
            "id": current_user["id"],
            "email": current_user["email"],
            "name": current_user["user_metadata"].get("name") or current_user["email"].split("@")[0],
            "role": current_user["user_metadata"].get("role") or "user",
            "last_sign_in": current_user["user_metadata"].get("last_sign_in_at"),
            "email_verified": current_user.get("email_confirmed_at") is not None
        }

        # Add department info if available
        if "department" in current_user["user_metadata"]:
            user_info["department"] = current_user["user_metadata"]["department"]

        # Add app-level role if available
        if "role" in current_user["app_metadata"]:
            user_info["app_role"] = current_user["app_metadata"]["role"]

        return {
            "success": True,
            "data": user_info,
            "message": "User information retrieved successfully"
        }

    except Exception as e:
        logger.error(f"Error getting user info: {e}")
        raise HTTPException(
            status_code=500,
            detail="Failed to retrieve user information"
        )

@router.post("/validate")
async def validate_token_endpoint(
    current_user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Validate JWT token endpoint.

    Returns token validity and basic user info.
    """
    return {
        "success": True,
        "data": {
            "valid": True,
            "user_id": current_user["id"],
            "email": current_user["email"],
            "expires_at": current_user["exp"]
        },
        "message": "Token is valid"
    }

@router.get("/health")
async def auth_health_check():
    """
    Authentication service health check.
    """
    try:
        # Try to fetch JWKS to verify connectivity
        await jwt_validator.get_jwks()

        return {
            "success": True,
            "data": {
                "status": "healthy",
                "supabase_connectivity": "ok",
                "jwks_cache": bool(jwt_validator.jwks_cache)
            },
            "message": "Authentication service is healthy"
        }

    except Exception as e:
        logger.error(f"Auth health check failed: {e}")
        return {
            "success": False,
            "data": {
                "status": "unhealthy",
                "supabase_connectivity": "failed",
                "error": str(e)
            },
            "message": "Authentication service is unhealthy"
        }
