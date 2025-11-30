# DataTrack Auth Flow Test Script

param(
    [string]$BackendUrl = "http://localhost:8001",
    [string]$FrontendUrl = "http://localhost:8080"
)

Write-Host "🔐 Testing DataTrack Authentication Flow" -ForegroundColor Green
Write-Host "Backend: $BackendUrl" -ForegroundColor Yellow
Write-Host "Frontend: $FrontendUrl" -ForegroundColor Yellow
Write-Host ""

$testsPassed = 0
$testsTotal = 0

function Test-Endpoint {
    param(
        [string]$Name,
        [string]$Url,
        [string]$Method = "GET",
        [hashtable]$Headers = @{},
        [int]$ExpectedStatus = 200,
        [string]$ExpectedContent = $null
    )

    $global:testsTotal++
    Write-Host "$global:testsTotal. Testing $Name..." -ForegroundColor Cyan

    try {
        $params = @{
            Uri = $Url
            Method = $Method
            Headers = $Headers
            TimeoutSec = 10
        }

        $response = Invoke-WebRequest @params

        if ($response.StatusCode -eq $ExpectedStatus) {
            Write-Host "   ✅ Status: $($response.StatusCode) (Expected: $ExpectedStatus)" -ForegroundColor Green

            if ($ExpectedContent) {
                if ($response.Content -match $ExpectedContent) {
                    Write-Host "   ✅ Content matches expected pattern" -ForegroundColor Green
                } else {
                    Write-Host "   ❌ Content doesn't match expected pattern" -ForegroundColor Red
                    return $false
                }
            }

            $global:testsPassed++
            return $true
        } else {
            Write-Host "   ❌ Status: $($response.StatusCode) (Expected: $ExpectedStatus)" -ForegroundColor Red
            return $false
        }
    } catch {
        $statusCode = $null
        if ($_.Exception.Response) {
            $statusCode = [int]$_.Exception.Response.StatusCode
        }

        if ($statusCode -eq $ExpectedStatus) {
            Write-Host "   ✅ Status: $statusCode (Expected: $ExpectedStatus)" -ForegroundColor Green
            $global:testsPassed++
            return $true
        } else {
            Write-Host "   ❌ Error: $($_.Exception.Message)" -ForegroundColor Red
            if ($statusCode) {
                Write-Host "   Status: $statusCode (Expected: $ExpectedStatus)" -ForegroundColor Red
            }
            return $false
        }
    }
}

# Test 1: Backend Health Check
Test-Endpoint -Name "Backend Health" -Url "$BackendUrl/health" -ExpectedContent "success.*true"

# Test 2: Auth Service Health
Test-Endpoint -Name "Auth Service Health" -Url "$BackendUrl/auth/health"

# Test 3: /auth/me without token (should return 401)
Test-Endpoint -Name "/auth/me without token" -Url "$BackendUrl/auth/me" -ExpectedStatus 401

# Test 4: /auth/me with invalid token (should return 401)
$invalidHeaders = @{ "Authorization" = "Bearer invalid-token-123" }
Test-Endpoint -Name "/auth/me with invalid token" -Url "$BackendUrl/auth/me" -Headers $invalidHeaders -ExpectedStatus 401

# Test 5: Frontend accessibility
Test-Endpoint -Name "Frontend accessibility" -Url $FrontendUrl

# Test 6: Login page accessibility
Test-Endpoint -Name "Login page accessibility" -Url "$FrontendUrl/login"

Write-Host ""
Write-Host "📊 Test Results:" -ForegroundColor Yellow
Write-Host "Passed: $testsPassed / $testsTotal tests" -ForegroundColor $(if ($testsPassed -eq $testsTotal) { "Green" } else { "Red" })

if ($testsPassed -eq $testsTotal) {
    Write-Host "✅ All automated tests passed!" -ForegroundColor Green
} else {
    Write-Host "❌ Some tests failed. Check configuration." -ForegroundColor Red
}

Write-Host ""
Write-Host "🔧 Manual Testing Required:" -ForegroundColor Yellow
Write-Host "1. Navigate to $FrontendUrl/login" -ForegroundColor White
Write-Host "2. Test email validation:" -ForegroundColor White
Write-Host "   - Try 'invalid-email' → should show validation error" -ForegroundColor Gray
Write-Host "   - Try 'test@example.com' → should pass validation" -ForegroundColor Gray
Write-Host "3. Test password validation:" -ForegroundColor White
Write-Host "   - Try '123' → should show 'at least 6 characters' error" -ForegroundColor Gray
Write-Host "   - Try 'password123' → should pass validation" -ForegroundColor Gray
Write-Host "4. Test login flow:" -ForegroundColor White
Write-Host "   - Use: admin@kmrl.gov.in / admin123" -ForegroundColor Gray
Write-Host "   - Should redirect to /dashboard with success message" -ForegroundColor Gray
Write-Host "5. Verify JWT token in browser:" -ForegroundColor White
Write-Host "   - Open Dev Tools > Console" -ForegroundColor Gray
Write-Host "   - Run: supabase.auth.getSession()" -ForegroundColor Gray
Write-Host "   - Should return session with access_token" -ForegroundColor Gray
Write-Host "6. Test API calls:" -ForegroundColor White
Write-Host "   - Navigate to documents or upload page" -ForegroundColor Gray
Write-Host "   - Check Network tab - requests should have Authorization header" -ForegroundColor Gray
Write-Host ""

Write-Host "🧪 Advanced Testing:" -ForegroundColor Yellow
Write-Host "To test with a real JWT token:" -ForegroundColor White
Write-Host "1. Login to frontend and get token from browser console" -ForegroundColor Gray
Write-Host "2. Run: curl -H `"Authorization: Bearer TOKEN`" $BackendUrl/auth/me" -ForegroundColor Gray
Write-Host "3. Should return user info JSON" -ForegroundColor Gray
Write-Host ""

if ($testsPassed -lt $testsTotal) {
    Write-Host "🚨 Fix these issues before proceeding to manual tests" -ForegroundColor Red
    exit 1
} else {
    Write-Host "🚀 Ready for manual testing!" -ForegroundColor Green
    exit 0
}
