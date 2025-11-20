"""
Authentication Endpoints for KMRL Document Management
Handles user registration, login, and token validation
"""

from fastapi import APIRouter, HTTPException, Depends, Header
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr
from typing import Optional
import bcrypt
import jwt
import os
from datetime import datetime, timedelta
import sys

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
from db.supabase_client import supabase_client

router = APIRouter()
security = HTTPBearer()

# JWT Configuration
JWT_SECRET = os.getenv("JWT_SECRET", "your-secret-key-change-in-production")
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24


# ==================== REQUEST/RESPONSE MODELS ====================

class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    department: Optional[str] = None
    role: Optional[str] = "staff"  # staff, engineer, manager, director, executive


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: str
    email: str
    full_name: str
    role: str
    department: Optional[str]
    is_active: bool
    created_at: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# ==================== HELPER FUNCTIONS ====================

def hash_password(password: str) -> str:
    """Hash password using bcrypt"""
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode('utf-8'), salt)
    return hashed.decode('utf-8')


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify password against hash"""
    return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))


def create_access_token(user_id: str, email: str, role: str) -> str:
    """Create JWT access token"""
    expiration = datetime.utcnow() + timedelta(hours=JWT_EXPIRATION_HOURS)
    payload = {
        "user_id": user_id,
        "email": email,
        "role": role,
        "exp": expiration
    }
    token = jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)
    return token


def verify_token(token: str) -> dict:
    """Verify and decode JWT token"""
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


# ==================== AUTH DEPENDENCY ====================

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Dependency to get current authenticated user"""
    token = credentials.credentials
    payload = verify_token(token)
    
    user = supabase_client.get_user(payload["user_id"])
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if not user.get("is_active"):
        raise HTTPException(status_code=403, detail="User account is inactive")
    
    return user


async def get_current_user_optional(authorization: Optional[str] = Header(None)):
    """Optional auth - returns user if token provided, None otherwise"""
    if not authorization:
        return None
    
    if not authorization.startswith("Bearer "):
        return None
    
    token = authorization.replace("Bearer ", "")
    
    try:
        payload = verify_token(token)
        user = supabase_client.get_user(payload["user_id"])
        return user if user and user.get("is_active") else None
    except:
        return None


# ==================== ENDPOINTS ====================

@router.post("/register", response_model=LoginResponse)
async def register(request: RegisterRequest):
    """
    Register new user
    
    Creates user account and returns JWT token
    """
    try:
        # Check if user already exists
        existing_user = supabase_client.get_user_by_email(request.email)
        if existing_user:
            raise HTTPException(status_code=400, detail="Email already registered")
        
        # Validate role
        valid_roles = ["staff", "engineer", "manager", "director", "executive"]
        if request.role not in valid_roles:
            raise HTTPException(status_code=400, detail=f"Invalid role. Must be one of: {valid_roles}")
        
        # Validate department if provided
        valid_departments = ["operations", "engineering", "rolling_stock", "procurement", "finance", "hr", "safety", "legal", "environment", "administration"]
        if request.department and request.department not in valid_departments:
            raise HTTPException(status_code=400, detail=f"Invalid department. Must be one of: {valid_departments}")
        
        # Hash password
        hashed_password = hash_password(request.password)
        
        # Create user in Supabase
        user_data = {
            "email": request.email,
            "hashed_password": hashed_password,
            "full_name": request.full_name,
            "role": request.role,
            "department": request.department,
            "is_active": True
        }
        
        user_id = supabase_client.create_user(user_data)
        
        # Fetch created user
        user = supabase_client.get_user(user_id)
        
        # Generate JWT token
        access_token = create_access_token(user_id, request.email, request.role)
        
        return {
            "access_token": access_token,
            "token_type": "bearer",
            "user": {
                "id": str(user["id"]),
                "email": user["email"],
                "full_name": user["full_name"],
                "role": user["role"],
                "department": user.get("department"),
                "is_active": user["is_active"],
                "created_at": user["created_at"]
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Registration failed: {str(e)}")


@router.post("/login", response_model=LoginResponse)
async def login(request: LoginRequest):
    """
    Login user
    
    Validates credentials and returns JWT token
    """
    try:
        # Get user by email
        user = supabase_client.get_user_by_email(request.email)
        
        if not user:
            raise HTTPException(status_code=401, detail="Invalid email or password")
        
        # Check if account is active
        if not user.get("is_active"):
            raise HTTPException(status_code=403, detail="Account is inactive")
        
        # Verify password
        if not verify_password(request.password, user["hashed_password"]):
            raise HTTPException(status_code=401, detail="Invalid email or password")
        
        # Generate JWT token
        access_token = create_access_token(
            str(user["id"]),
            user["email"],
            user["role"]
        )
        
        return {
            "access_token": access_token,
            "token_type": "bearer",
            "user": {
                "id": str(user["id"]),
                "email": user["email"],
                "full_name": user["full_name"],
                "role": user["role"],
                "department": user.get("department"),
                "is_active": user["is_active"],
                "created_at": user["created_at"]
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Login failed: {str(e)}")


@router.get("/me", response_model=UserResponse)
async def get_current_user_info(current_user: dict = Depends(get_current_user)):
    """
    Get current user info
    
    Requires valid JWT token
    """
    return {
        "id": str(current_user["id"]),
        "email": current_user["email"],
        "full_name": current_user["full_name"],
        "role": current_user["role"],
        "department": current_user.get("department"),
        "is_active": current_user["is_active"],
        "created_at": current_user["created_at"]
    }


@router.post("/verify-token")
async def verify_user_token(current_user: dict = Depends(get_current_user)):
    """
    Verify JWT token validity
    
    Returns user info if token is valid
    """
    return {
        "valid": True,
        "user_id": str(current_user["id"]),
        "email": current_user["email"],
        "role": current_user["role"]
    }
