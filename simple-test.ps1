Write-Host "DataTrack Pipeline Test" -ForegroundColor Green

$baseUrl = "http://localhost:8001"

# Test 1: Health Check
Write-Host "1. Testing Health..." -ForegroundColor Cyan
try {
    $health = Invoke-RestMethod -Uri "$baseUrl/health" -Method GET
    Write-Host "  Status: $($health.status)" -ForegroundColor White
} catch {
    Write-Host "  Failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 2: Classification
Write-Host "2. Testing Classification..." -ForegroundColor Cyan
try {
    $body = @{
        text = "Safety inspection report"
        document_id = "test-123"
    } | ConvertTo-Json

    $headers = @{"Content-Type" = "application/json"}
    $result = Invoke-RestMethod -Uri "$baseUrl/api/v1/classify" -Method POST -Body $body -Headers $headers
    Write-Host "  Category: $($result.category)" -ForegroundColor White
} catch {
    Write-Host "  Failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 3: Extraction
Write-Host "3. Testing Extraction..." -ForegroundColor Cyan
try {
    $body = @{
        text = "Date: 2025-01-23 Department: Safety"
        document_id = "test-123"
    } | ConvertTo-Json

    $headers = @{"Content-Type" = "application/json"}
    $result = Invoke-RestMethod -Uri "$baseUrl/api/v1/extract" -Method POST -Body $body -Headers $headers
    Write-Host "  Extracted entities count: $($result.entities.Count)" -ForegroundColor White
} catch {
    Write-Host "  Failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 4: Priority
Write-Host "4. Testing Priority..." -ForegroundColor Cyan
try {
    $body = @{
        text = "URGENT: Critical safety issue"
        document_id = "test-123"
    } | ConvertTo-Json

    $headers = @{"Content-Type" = "application/json"}
    $result = Invoke-RestMethod -Uri "$baseUrl/api/v1/priority" -Method POST -Body $body -Headers $headers
    Write-Host "  Priority Score: $($result.priority_score)" -ForegroundColor White
} catch {
    Write-Host "  Failed: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host "Test Complete!" -ForegroundColor Green
