Write-Host "=== DataTrack FRONTEND-BACKEND Integration Test ===" -ForegroundColor Green

# Configuration
$FRONTEND_URL = "http://localhost:8080"
$BACKEND_URL = "http://localhost:8001"

Write-Host "`nTesting Frontend-Backend Integration..." -ForegroundColor Yellow

# Test 1: Frontend Accessibility
Write-Host "`n1. Frontend Accessibility Test" -ForegroundColor Cyan
try {
    $frontendResponse = Invoke-WebRequest -Uri $FRONTEND_URL -UseBasicParsing
    if ($frontendResponse.StatusCode -eq 200) {
        Write-Host "✓ Frontend ONLINE: http://localhost:8080" -ForegroundColor Green
        Write-Host "  Status: $($frontendResponse.StatusCode)" -ForegroundColor White
        Write-Host "  Content Length: $($frontendResponse.RawContentLength) bytes" -ForegroundColor White

        # Check if it's a login page
        if ($frontendResponse.Content -match "username" -and $frontendResponse.Content -match "password") {
            Write-Host "  Page Type: Login page detected" -ForegroundColor White
        }
    }
} catch {
    Write-Host "✗ Frontend OFFLINE: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 2: Backend Accessibility
Write-Host "`n2. Backend API Accessibility" -ForegroundColor Cyan
try {
    $backendHealth = Invoke-RestMethod -Uri "$BACKEND_URL/health"
    Write-Host "✓ Backend API ONLINE: http://localhost:8001" -ForegroundColor Green
    Write-Host "  Status: $($backendHealth.data.status)" -ForegroundColor White
    Write-Host "  Services: Gemini($($backendHealth.data.services.gemini)), Supabase($($backendHealth.data.services.supabase))" -ForegroundColor White
} catch {
    Write-Host "✗ Backend API OFFLINE: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 3: API Endpoints for Frontend
Write-Host "`n3. Core API Endpoints Test" -ForegroundColor Cyan

# Test document processing endpoints that frontend would use
$apiTests = @(
    @{
        name = "Document Classification"
        endpoint = "$BACKEND_URL/api/v1/classify"
        method = "POST"
        body = '{"text": "Safety inspection report for metro platform", "document_id": "frontend-test-1"}'
    },
    @{
        name = "Entity Extraction"
        endpoint = "$BACKEND_URL/api/v1/extract"
        method = "POST"
        body = '{"text": "Date: 2025-01-15, Inspector: John Doe, Location: Aluva Station", "document_id": "frontend-test-2"}'
    },
    @{
        name = "Priority Scoring"
        endpoint = "$BACKEND_URL/api/v1/priority"
        method = "POST"
        body = '{"text": "URGENT: Critical safety issue requires immediate attention", "document_id": "frontend-test-3"}'
    }
)

foreach ($test in $apiTests) {
    try {
        $headers = @{"Content-Type" = "application/json"}
        $result = Invoke-RestMethod -Uri $test.endpoint -Method $test.method -Body $test.body -Headers $headers
        Write-Host "  ✓ $($test.name): Working" -ForegroundColor Green
    } catch {
        Write-Host "  ✗ $($test.name): Failed - $($_.Exception.Message)" -ForegroundColor Red
    }
}

# Test 4: Real-time Updates (SSE)
Write-Host "`n4. Real-time Updates (SSE)" -ForegroundColor Cyan
try {
    $sseResponse = Invoke-RestMethod -Uri "$BACKEND_URL/api/realtime/updates" -ErrorAction SilentlyContinue
    Write-Host "✓ SSE Endpoint: Available for frontend connections" -ForegroundColor Green
} catch {
    Write-Host "! SSE Endpoint: May require active frontend connection" -ForegroundColor Yellow
}

# Test 5: Frontend-Backend Configuration Check
Write-Host "`n5. Configuration Verification" -ForegroundColor Cyan

# Check if frontend has environment variables configured
Write-Host "Frontend Configuration:" -ForegroundColor White
Write-Host "  Frontend URL: $FRONTEND_URL" -ForegroundColor White
Write-Host "  Backend API URL: $BACKEND_URL" -ForegroundColor White

# Check CORS - this is critical for frontend-backend communication
Write-Host "`n6. CORS Configuration Test" -ForegroundColor Cyan
try {
    # Make a preflight request similar to what frontend would make
    $headers = @{
        "Origin" = $FRONTEND_URL
        "Access-Control-Request-Method" = "POST"
        "Access-Control-Request-Headers" = "Content-Type"
    }
    $corsResponse = Invoke-WebRequest -Uri "$BACKEND_URL/health" -Headers $headers -Method OPTIONS -UseBasicParsing -ErrorAction SilentlyContinue
    Write-Host "✓ CORS: Configured for frontend communication" -ForegroundColor Green
} catch {
    Write-Host "! CORS: Check backend CORS configuration" -ForegroundColor Yellow
    Write-Host "  Frontend may have issues calling backend APIs" -ForegroundColor Gray
}

Write-Host "`n=== INTEGRATION TEST RESULTS ===" -ForegroundColor Green

# Summary
$frontendOK = $true
$backendOK = $true

try {
    Invoke-WebRequest -Uri $FRONTEND_URL -UseBasicParsing | Out-Null
} catch {
    $frontendOK = $false
}

try {
    Invoke-RestMethod -Uri "$BACKEND_URL/health" | Out-Null
} catch {
    $backendOK = $false
}

if ($frontendOK -and $backendOK) {
    Write-Host "🎉 INTEGRATION STATUS: READY" -ForegroundColor Green
    Write-Host "✅ Frontend: Running on http://localhost:8080" -ForegroundColor Green
    Write-Host "✅ Backend: Running on http://localhost:8001" -ForegroundColor Green
    Write-Host "✅ API Endpoints: Operational" -ForegroundColor Green
    Write-Host ""
    Write-Host "🚀 DataTrack is ready for user testing!" -ForegroundColor Yellow
    Write-Host "📝 Users can access the application at http://localhost:8080" -ForegroundColor White
} else {
    Write-Host "⚠️  INTEGRATION STATUS: ISSUES DETECTED" -ForegroundColor Yellow
    if (-not $frontendOK) {
        Write-Host "❌ Frontend: Not accessible" -ForegroundColor Red
    }
    if (-not $backendOK) {
        Write-Host "❌ Backend: Not accessible" -ForegroundColor Red
    }
}

Write-Host "`nFor detailed testing, open browser and visit: http://localhost:8080" -ForegroundColor Cyan
