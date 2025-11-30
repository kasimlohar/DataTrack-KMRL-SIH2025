Write-Host "=== DataTrack Pipeline Verification ===" -ForegroundColor Green
Write-Host "Testing all endpoints..." -ForegroundColor Yellow

$baseUrl = "http://localhost:8001"

# Test 1: Health Check
Write-Host "`n1. Health Check" -ForegroundColor Cyan
try {
    $health = Invoke-RestMethod -Uri "$baseUrl/health" -Method GET
    Write-Host "  ✓ Backend Status: $($health.data.status)" -ForegroundColor Green
    Write-Host "    Version: $($health.data.version)" -ForegroundColor White
    Write-Host "    Uptime: $([math]::Round($health.data.uptime_seconds, 0)) seconds" -ForegroundColor White
    Write-Host "    Services: Gemini($($health.data.services.gemini)), Supabase($($health.data.services.supabase))" -ForegroundColor White
} catch {
    Write-Host "  ✗ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 2: Classification
Write-Host "`n2. Document Classification" -ForegroundColor Cyan
try {
    $body = @{
        text = "This is a safety inspection report for metro rail operations. Critical maintenance issues identified."
        document_id = "test-classification-123"
    } | ConvertTo-Json

    $headers = @{"Content-Type" = "application/json"}
    $result = Invoke-RestMethod -Uri "$baseUrl/api/v1/classify" -Method POST -Body $body -Headers $headers
    Write-Host "  ✓ Category: $($result.data.category)" -ForegroundColor Green
    Write-Host "    Subcategory: $($result.data.subcategory)" -ForegroundColor White
    Write-Host "    Confidence: $($result.data.confidence)" -ForegroundColor White
} catch {
    Write-Host "  ✗ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 3: Entity Extraction
Write-Host "`n3. Entity Extraction" -ForegroundColor Cyan
try {
    $body = @{
        text = "Document Date: 2025-01-23, Department: Safety Department, Reference Number: SR-001, Inspector: John Doe, Location: Aluva Station"
        document_id = "test-extraction-123"
    } | ConvertTo-Json

    $headers = @{"Content-Type" = "application/json"}
    $result = Invoke-RestMethod -Uri "$baseUrl/api/v1/extract" -Method POST -Body $body -Headers $headers
    Write-Host "  ✓ Extracted $($result.data.entities.Count) entities:" -ForegroundColor Green
    foreach ($entity in $result.data.entities) {
        Write-Host "    - $($entity.type): $($entity.value)" -ForegroundColor White
    }
} catch {
    Write-Host "  ✗ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 4: Priority Scoring
Write-Host "`n4. Priority Scoring" -ForegroundColor Cyan
try {
    $body = @{
        text = "URGENT: Critical safety issue requires immediate attention. Emergency maintenance needed for platform safety systems."
        document_id = "test-priority-123"
    } | ConvertTo-Json

    $headers = @{"Content-Type" = "application/json"}
    $result = Invoke-RestMethod -Uri "$baseUrl/api/v1/priority" -Method POST -Body $body -Headers $headers
    Write-Host "  ✓ Priority Score: $($result.data.priority_score)" -ForegroundColor Green
    Write-Host "    Risk Level: $($result.data.risk_level)" -ForegroundColor White
    Write-Host "    Urgency Keywords: $($result.data.urgency_keywords -join ', ')" -ForegroundColor White
} catch {
    Write-Host "  ✗ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 5: Document Summarization
Write-Host "`n5. Document Summarization" -ForegroundColor Cyan
try {
    $body = @{
        text = "This comprehensive safety inspection report details the findings from a routine check of the Aluva station platform systems. The inspection revealed several critical issues that require immediate attention, including malfunctioning emergency systems and platform edge safety concerns. Immediate action is recommended to ensure passenger safety."
        document_id = "test-summary-123"
    } | ConvertTo-Json

    $headers = @{"Content-Type" = "application/json"}
    $result = Invoke-RestMethod -Uri "$baseUrl/api/v1/summarize" -Method POST -Body $body -Headers $headers
    Write-Host "  ✓ Summary generated:" -ForegroundColor Green
    Write-Host "    $($result.data.summary)" -ForegroundColor White
} catch {
    Write-Host "  ✗ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 6: Real-time Updates
Write-Host "`n6. Real-time Updates Endpoint" -ForegroundColor Cyan
try {
    $realtime = Invoke-RestMethod -Uri "$baseUrl/api/realtime/updates" -Method GET
    Write-Host "  ✓ SSE endpoint accessible" -ForegroundColor Green
    Write-Host "    Message: $($realtime.message)" -ForegroundColor White
} catch {
    Write-Host "  ✗ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 7: Document Presign (if available)
Write-Host "`n7. Document Upload Presign" -ForegroundColor Cyan
try {
    $testUserId = "18da6012-2c28-4eef-8f6e-90416211db48"
    $presignUrl = "$baseUrl/api/documents/presign?filename=test.pdf&user_id=$testUserId"
    $presign = Invoke-RestMethod -Uri $presignUrl -Method GET
    Write-Host "  ✓ Presign URL generated" -ForegroundColor Green
    Write-Host "    Document ID: $($presign.document_id)" -ForegroundColor White
} catch {
    Write-Host "  ✗ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host "`n=== VERIFICATION COMPLETE ===" -ForegroundColor Green
Write-Host "✓ All core AI processing endpoints tested" -ForegroundColor Yellow
Write-Host "For detailed verification, check PIPELINE-VERIFICATION-GUIDE.md" -ForegroundColor White
