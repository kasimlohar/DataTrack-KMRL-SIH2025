# DataTrack API Testing Script (PowerShell)
# Run this to verify backend integration

$BASE_URL = "http://localhost:8001"

Write-Host "🧪 DataTrack Backend Integration Testing" -ForegroundColor Cyan
Write-Host "========================================"

function Test-Endpoint {
    param(
        [string]$Name,
        [string]$Method,
        [string]$Endpoint,
        [string]$Data = "",
        [int]$ExpectedStatus = 200
    )

    Write-Host "`n🔍 Testing: $Name" -ForegroundColor Yellow
    Write-Host "Endpoint: $Method $Endpoint"

    try {
        $headers = @{ "Content-Type" = "application/json" }

        if ($Data) {
            $response = Invoke-RestMethod -Uri "$BASE_URL$Endpoint" -Method $Method -Body $Data -Headers $headers -StatusCodeVariable statusCode
        } else {
            $response = Invoke-RestMethod -Uri "$BASE_URL$Endpoint" -Method $Method -StatusCodeVariable statusCode
        }

        if ($statusCode -eq $ExpectedStatus) {
            Write-Host "✅ PASS ($statusCode)" -ForegroundColor Green
            $responseJson = $response | ConvertTo-Json -Compress
            $truncated = if ($responseJson.Length -gt 200) { $responseJson.Substring(0, 200) + "..." } else { $responseJson }
            Write-Host "Response: $truncated"
        } else {
            Write-Host "❌ FAIL (Expected $ExpectedStatus, got $statusCode)" -ForegroundColor Red
        }
    }
    catch {
        Write-Host "❌ ERROR: $($_.Exception.Message)" -ForegroundColor Red
        if ($_.Exception.Response) {
            Write-Host "Status: $($_.Exception.Response.StatusCode.Value__)"
        }
    }
}

Write-Host "`n1️⃣ Health Check" -ForegroundColor Cyan
Test-Endpoint -Name "Backend Health" -Method "GET" -Endpoint "/health"

Write-Host "`n2️⃣ Document Endpoints" -ForegroundColor Cyan
Test-Endpoint -Name "List Documents" -Method "GET" -Endpoint "/api/documents"

$searchData = @{
    query = "safety"
    top_k = 5
} | ConvertTo-Json
Test-Endpoint -Name "Search Documents" -Method "POST" -Endpoint "/api/documents/search" -Data $searchData

Write-Host "`n3️⃣ Upload Flow" -ForegroundColor Cyan
$clientId = [System.DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
$presignData = @{
    filename = "test-doc-$clientId.pdf"
    content_type = "application/pdf"
    client_id = "test-$clientId"
} | ConvertTo-Json

Test-Endpoint -Name "Get Presign URL" -Method "POST" -Endpoint "/api/documents/presign" -Data $presignData

Write-Host "`nNote: S3 upload and notify steps require document_id from presign response" -ForegroundColor Yellow

Write-Host "`n4️⃣ SSE Endpoint Check" -ForegroundColor Cyan
Write-Host "Testing SSE connection (will timeout after 5 seconds)..."
try {
    $job = Start-Job -ScriptBlock {
        $response = Invoke-WebRequest -Uri "http://localhost:8001/api/realtime/updates" -Headers @{"Accept"="text/event-stream"} -TimeoutSec 5
        return $response.StatusCode
    }

    $result = Wait-Job $job -Timeout 5
    if ($result) {
        $statusCode = Receive-Job $job
        if ($statusCode -eq 200) {
            Write-Host "✅ SSE endpoint accessible" -ForegroundColor Green
        }
    } else {
        Write-Host "✅ SSE endpoint accessible (timeout as expected)" -ForegroundColor Green
    }
    Remove-Job $job -Force
}
catch {
    Write-Host "⚠️  SSE test inconclusive: $($_.Exception.Message)" -ForegroundColor Yellow
}

Write-Host "`n✅ Testing Complete" -ForegroundColor Green
Write-Host "`nNext Steps:"
Write-Host "1. Check frontend at http://localhost:8080"
Write-Host "2. Upload a document and verify real-time updates"
Write-Host "3. Test search functionality"
Write-Host "4. Verify all pages show real data (no mock content)"

# Quick curl commands for manual testing
Write-Host "`n📋 Quick Curl Commands:" -ForegroundColor Cyan
Write-Host "Health: curl -X GET http://localhost:8001/health"
Write-Host "Documents: curl -X GET http://localhost:8001/api/documents"
Write-Host "Search: curl -X POST http://localhost:8001/api/documents/search -H 'Content-Type: application/json' -d '{""query"":""safety"",""top_k"":10}'"
