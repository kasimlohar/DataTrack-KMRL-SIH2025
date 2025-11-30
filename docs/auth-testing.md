# Authentication Testing Guide

This guide provides manual test steps and curl commands to verify the DataTrack authentication flow.

## Overview

The authentication system uses:
- **Frontend**: Supabase Auth with JWT tokens
- **Backend**: JWT validation via Supabase JWKS
- **API**: Bearer token authentication for all protected endpoints

## Test Environment Setup

### Prerequisites
1. Backend running on http://localhost:8001
2. Frontend running on http://localhost:8080
3. Supabase project configured
4. Test user accounts created

### Test Accounts
- `admin@kmrl.gov.in` / `admin123`
- `test@kmrl.co.in` / `password123`
- `safety@kmrl.gov.in` / `safety123`

## Manual Test Scenarios

### 1. Frontend Login Flow

**Test Steps:**
1. Navigate to http://localhost:8080/login
2. Try invalid email format: `invalid-email`
3. ✅ Should show "Please enter a valid email address"
4. Enter valid email: `admin@kmrl.gov.in`
5. Try short password: `123`
6. ✅ Should show "Password must be at least 6 characters"
7. Enter correct credentials and submit
8. ✅ Should redirect to /dashboard with success toast

**Expected Results:**
- Email validation works
- Password validation works
- Successful login redirects to dashboard
- JWT token is stored in Supabase session

### 2. JWT Token Availability

**Test Steps:**
1. Log in successfully
2. Open browser dev tools → Console
3. Run: `supabase.auth.getSession()`
4. ✅ Should return session with `access_token`

**Frontend Token Test:**
```javascript
// In browser console after login
const { data: { session } } = await supabase.auth.getSession();
console.log('Access token:', session?.access_token);
console.log('Token length:', session?.access_token?.length);
```

### 3. Backend Auth Endpoint Tests

#### Test /auth/me Endpoint

**With Valid Token:**
```bash
# Get token from frontend first, then:
curl -X GET "http://localhost:8001/auth/me" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE" \
  -H "Content-Type: application/json"
```

**Expected Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "user-uuid",
    "email": "admin@kmrl.gov.in",
    "name": "admin",
    "role": "user",
    "email_verified": true
  },
  "message": "User information retrieved successfully"
}
```

**Without Token:**
```bash
curl -X GET "http://localhost:8001/auth/me" \
  -H "Content-Type: application/json"
```

**Expected Response (401):**
```json
{
  "detail": "Not authenticated"
}
```

**With Invalid Token:**
```bash
curl -X GET "http://localhost:8001/auth/me" \
  -H "Authorization: Bearer invalid-token" \
  -H "Content-Type: application/json"
```

**Expected Response (401):**
```json
{
  "detail": "Invalid token"
}
```

### 4. Protected API Endpoints

#### Test Document List with Auth

**With Valid Token:**
```bash
curl -X GET "http://localhost:8001/api/documents?user_id=YOUR_USER_ID" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE" \
  -H "Content-Type: application/json"
```

**Without Token:**
```bash
curl -X GET "http://localhost:8001/api/documents?user_id=test-user" \
  -H "Content-Type: application/json"
```

**Expected:** Should return 401 for protected endpoints

### 5. Frontend API Integration

**Test Steps:**
1. Log in to frontend
2. Navigate to documents page
3. Check browser dev tools → Network tab
4. ✅ All API requests should include `Authorization: Bearer <token>` header
5. Try uploading a document
6. ✅ Upload requests should include auth headers

### 6. Token Expiration Handling

**Test Steps:**
1. Log in and get a token
2. Wait for token to expire (or manually set short expiry in Supabase)
3. Try to make API calls
4. ✅ Should receive 401 errors
5. Frontend should redirect to login

## Automated Test Script

Save this as `test-auth-flow.ps1`:

```powershell
# DataTrack Auth Flow Test Script

param(
    [string]$BackendUrl = "http://localhost:8001",
    [string]$FrontendUrl = "http://localhost:8080"
)

Write-Host "Testing DataTrack Authentication Flow" -ForegroundColor Green
Write-Host "Backend: $BackendUrl" -ForegroundColor Yellow
Write-Host "Frontend: $FrontendUrl" -ForegroundColor Yellow
Write-Host ""

# Test 1: Backend Health
Write-Host "1. Testing Backend Health..." -ForegroundColor Cyan
try {
    $health = Invoke-RestMethod -Uri "$BackendUrl/health" -Method GET
    if ($health.success) {
        Write-Host "   ✅ Backend is healthy" -ForegroundColor Green
    } else {
        Write-Host "   ❌ Backend health check failed" -ForegroundColor Red
    }
} catch {
    Write-Host "   ❌ Backend not reachable: $_" -ForegroundColor Red
    exit 1
}

# Test 2: Auth Endpoint Without Token
Write-Host "2. Testing /auth/me without token..." -ForegroundColor Cyan
try {
    $response = Invoke-RestMethod -Uri "$BackendUrl/auth/me" -Method GET
    Write-Host "   ❌ Should have returned 401" -ForegroundColor Red
} catch {
    if ($_.Exception.Response.StatusCode -eq 401) {
        Write-Host "   ✅ Correctly returned 401" -ForegroundColor Green
    } else {
        Write-Host "   ❌ Unexpected error: $_" -ForegroundColor Red
    }
}

# Test 3: Auth Health Check
Write-Host "3. Testing auth service health..." -ForegroundColor Cyan
try {
    $authHealth = Invoke-RestMethod -Uri "$BackendUrl/auth/health" -Method GET
    if ($authHealth.success) {
        Write-Host "   ✅ Auth service is healthy" -ForegroundColor Green
    } else {
        Write-Host "   ⚠️ Auth service reports issues: $($authHealth.message)" -ForegroundColor Yellow
    }
} catch {
    Write-Host "   ❌ Auth health check failed: $_" -ForegroundColor Red
}

# Test 4: Frontend Accessibility
Write-Host "4. Testing frontend accessibility..." -ForegroundColor Cyan
try {
    $frontendResponse = Invoke-WebRequest -Uri $FrontendUrl -Method GET -TimeoutSec 5
    if ($frontendResponse.StatusCode -eq 200) {
        Write-Host "   ✅ Frontend is accessible" -ForegroundColor Green
    }
} catch {
    Write-Host "   ❌ Frontend not accessible: $_" -ForegroundColor Red
}

Write-Host ""
Write-Host "Manual Testing Required:" -ForegroundColor Yellow
Write-Host "- Navigate to $FrontendUrl/login"
Write-Host "- Test login with: admin@kmrl.gov.in / admin123"
Write-Host "- Verify token in browser dev tools"
Write-Host "- Test API calls from frontend"
Write-Host ""
Write-Host "Auth testing complete!" -ForegroundColor Green
```

## Debug Mode

Enable debug logging by setting environment variable:
```bash
# Frontend
NEXT_PUBLIC_DEBUG=true

# Backend - already has detailed logging
```

## Troubleshooting

### Common Issues

1. **CORS Errors**
   - Check backend CORS configuration
   - Ensure frontend URL is in allowed origins

2. **Token Not Found**
   - Check Supabase configuration
   - Verify auth context is properly wrapped

3. **JWT Validation Fails**
   - Check Supabase project URL and keys
   - Verify JWKS endpoint accessibility

4. **401 on Valid Requests**
   - Check token expiration
   - Verify Authorization header format: `Bearer <token>`

### Debug Commands

**Check Supabase Session:**
```javascript
// Browser console
supabase.auth.getSession().then(console.log)
```

**Check API Client Headers:**
```javascript
// Browser dev tools → Network tab
// Look for Authorization header in requests
```

**Backend Logs:**
```bash
# Check backend logs for JWT validation errors
tail -f backend/logs/app.log
```

## Security Notes

- Never log JWT tokens in production
- Tokens should expire within 1 hour
- Refresh tokens should be handled automatically
- All API endpoints should validate tokens server-side

## Success Criteria

✅ **Authentication flow is working when:**
1. Login form validates email format
2. JWT tokens are available in frontend
3. API client includes Authorization headers
4. Backend validates tokens correctly
5. Protected endpoints return 401 without auth
6. User info is retrieved from /auth/me
7. No hardcoded fallback user IDs remain
