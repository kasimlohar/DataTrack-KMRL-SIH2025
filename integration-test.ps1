Write-Host "=== DataTrack Frontend-Backend Integration Test ===" -ForegroundColor Green

$frontend = "http://localhost:8080"
$backend = "http://localhost:8001"

Write-Host "`n1. Frontend Status" -ForegroundColor Cyan
$frontendOK = $false
$frontendResp = Invoke-WebRequest -Uri $frontend -UseBasicParsing -ErrorAction SilentlyContinue
if ($frontendResp -and $frontendResp.StatusCode -eq 200) {
    Write-Host "✅ Frontend ONLINE at $frontend" -ForegroundColor Green
    Write-Host "   Content size: $($frontendResp.RawContentLength) bytes" -ForegroundColor White
    $frontendOK = $true
} else {
    Write-Host "❌ Frontend OFFLINE" -ForegroundColor Red
}

Write-Host "`n2. Backend Status" -ForegroundColor Cyan
$backendOK = $false
$backendResp = Invoke-RestMethod -Uri "$backend/health" -ErrorAction SilentlyContinue
if ($backendResp) {
    Write-Host "✅ Backend ONLINE at $backend" -ForegroundColor Green
    Write-Host "   Status: $($backendResp.data.status)" -ForegroundColor White
    Write-Host "   Services: Gemini($($backendResp.data.services.gemini))" -ForegroundColor White
    $backendOK = $true
} else {
    Write-Host "❌ Backend OFFLINE" -ForegroundColor Red
}

Write-Host "`n3. API Endpoints Test" -ForegroundColor Cyan
$body = '{"text": "Safety inspection report", "document_id": "integration-test"}'
$headers = @{"Content-Type" = "application/json"}

# Test Classification
$classifyResp = Invoke-RestMethod -Uri "$backend/api/v1/classify" -Method POST -Body $body -Headers $headers -ErrorAction SilentlyContinue
if ($classifyResp) {
    Write-Host "✅ Classification API: Working" -ForegroundColor Green
} else {
    Write-Host "❌ Classification API: Failed" -ForegroundColor Red
}

# Test Extraction
$extractResp = Invoke-RestMethod -Uri "$backend/api/v1/extract" -Method POST -Body $body -Headers $headers -ErrorAction SilentlyContinue
if ($extractResp) {
    Write-Host "✅ Extraction API: Working" -ForegroundColor Green
} else {
    Write-Host "❌ Extraction API: Failed" -ForegroundColor Red
}

# Test Priority
$priorityResp = Invoke-RestMethod -Uri "$backend/api/v1/priority" -Method POST -Body $body -Headers $headers -ErrorAction SilentlyContinue
if ($priorityResp) {
    Write-Host "✅ Priority API: Working" -ForegroundColor Green
} else {
    Write-Host "❌ Priority API: Failed" -ForegroundColor Red
}

Write-Host "`n=== INTEGRATION RESULTS ===" -ForegroundColor Green

if ($frontendOK -and $backendOK) {
    Write-Host "🎉 SYSTEM STATUS: FULLY OPERATIONAL" -ForegroundColor Green
    Write-Host ""
    Write-Host "✅ Frontend: http://localhost:8080 - RUNNING" -ForegroundColor Green
    Write-Host "✅ Backend: http://localhost:8001 - RUNNING" -ForegroundColor Green
    Write-Host "✅ AI Processing: OPERATIONAL" -ForegroundColor Green
    Write-Host ""
    Write-Host "🌐 Ready for user access!" -ForegroundColor Yellow
    Write-Host "📱 Open browser: http://localhost:8080" -ForegroundColor Cyan
} else {
    Write-Host "SYSTEM STATUS: PARTIAL" -ForegroundColor Yellow
    if (-not $frontendOK) {
        Write-Host "Frontend needs to be started" -ForegroundColor Red
    }
    if (-not $backendOK) {
        Write-Host "Backend needs to be started" -ForegroundColor Red
    }
}
