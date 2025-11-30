# DataTrack Pipeline Verification Script - Simple Version
# Fixed for PowerShell parsing issues

Write-Host "=== DataTrack Pipeline Verification ===" -ForegroundColor Green
Write-Host "Starting comprehensive pipeline test..." -ForegroundColor Yellow

# Configuration
$BASE_URL = "http://localhost:8001"
$TEST_USER_ID = "18da6012-2c28-4eef-8f6e-90416211db48"
$TEST_FILE = "test.pdf"

# Helper function to test API endpoints
function Test-Endpoint {
    param(
        [string]$Url,
        [string]$Method = "GET",
        [hashtable]$Headers = @{},
        [string]$Body = $null
    )

    try {
        $response = Invoke-RestMethod -Uri $Url -Method $Method -Headers $Headers -Body $Body -ErrorAction Stop
        Write-Host "✓ $Url - SUCCESS" -ForegroundColor Green
        return $response
    }
    catch {
        Write-Host "✗ $Url - FAILED: $($_.Exception.Message)" -ForegroundColor Red
        return $null
    }
}

# Step 1: Health Check
Write-Host "`n1. Testing Health Endpoint..." -ForegroundColor Cyan
$health = Test-Endpoint -Url "$BASE_URL/health"
if ($health) {
    Write-Host "   Status: $($health.status)" -ForegroundColor White
}

# Step 2: Presign Request
Write-Host "`n2. Testing Presign Endpoint..." -ForegroundColor Cyan
$presignUrl = "$BASE_URL/api/documents/presign?filename=$TEST_FILE" + "&" + "user_id=$TEST_USER_ID"
$presign = Test-Endpoint -Url $presignUrl
if ($presign) {
    Write-Host "   Document ID: $($presign.document_id)" -ForegroundColor White
    $documentId = $presign.document_id
}

# Step 3: Test Classification
Write-Host "`n3. Testing Classification Endpoint..." -ForegroundColor Cyan
$classifyUrl = "$BASE_URL/api/v1/classify"
$classifyHeaders = @{"Content-Type" = "application/json"}
$classifyBody = @{
    text = "This is a safety inspection report for metro rail operations."
    document_id = if ($documentId) { $documentId } else { "test-doc-id" }
} | ConvertTo-Json

$classification = Test-Endpoint -Url $classifyUrl -Method "POST" -Headers $classifyHeaders -Body $classifyBody
if ($classification) {
    Write-Host "   Category: $($classification.category)" -ForegroundColor White
}

# Step 4: Test Extraction
Write-Host "`n4. Testing Extraction Endpoint..." -ForegroundColor Cyan
$extractUrl = "$BASE_URL/api/v1/extract"
$extractHeaders = @{"Content-Type" = "application/json"}
$extractBody = @{
    text = "Document Date: 2025-01-23, Department: Safety, Reference: SR-001"
    document_id = if ($documentId) { $documentId } else { "test-doc-id" }
} | ConvertTo-Json

$extraction = Test-Endpoint -Url $extractUrl -Method "POST" -Headers $extractHeaders -Body $extractBody

# Step 5: Test Priority Scoring
Write-Host "`n5. Testing Priority Endpoint..." -ForegroundColor Cyan
$priorityUrl = "$BASE_URL/api/v1/priority"
$priorityHeaders = @{"Content-Type" = "application/json"}
$priorityBody = @{
    text = "URGENT: Critical safety issue requires immediate attention"
    document_id = if ($documentId) { $documentId } else { "test-doc-id" }
} | ConvertTo-Json

$priority = Test-Endpoint -Url $priorityUrl -Method "POST" -Headers $priorityHeaders -Body $priorityBody
if ($priority) {
    Write-Host "   Priority Score: $($priority.priority_score)" -ForegroundColor White
}

# Step 6: Test Summarization
Write-Host "`n6. Testing Summarization Endpoint..." -ForegroundColor Cyan
$summaryUrl = "$BASE_URL/api/v1/summarize"
$summaryHeaders = @{"Content-Type" = "application/json"}
$summaryBody = @{
    text = "This document contains important information about metro rail safety procedures and operational guidelines."
    document_id = if ($documentId) { $documentId } else { "test-doc-id" }
} | ConvertTo-Json

$summary = Test-Endpoint -Url $summaryUrl -Method "POST" -Headers $summaryHeaders -Body $summaryBody

# Step 7: Test Real-time Updates
Write-Host "`n7. Testing Real-time Endpoint..." -ForegroundColor Cyan
$realtimeUrl = "$BASE_URL/api/realtime/updates"
Test-Endpoint -Url $realtimeUrl

# Summary
Write-Host "`n=== VERIFICATION COMPLETE ===" -ForegroundColor Green
Write-Host "Check the results above for any failed endpoints." -ForegroundColor Yellow
Write-Host "For detailed testing, refer to PIPELINE-VERIFICATION-GUIDE.md" -ForegroundColor White

# Optional: Quick database check if Supabase is accessible
Write-Host "`n8. Optional Database Check..." -ForegroundColor Cyan
Write-Host "To verify database, run these commands in Supabase dashboard:" -ForegroundColor White
Write-Host "SELECT COUNT(*) FROM documents;" -ForegroundColor Gray
Write-Host "SELECT * FROM documents WHERE created_by = " -NoNewline -ForegroundColor Gray
Write-Host "$TEST_USER_ID" -NoNewline -ForegroundColor Gray
Write-Host " LIMIT 5;" -ForegroundColor Gray

Write-Host ""
Write-Host "For manual testing commands, see QUICK-REFERENCE.md" -ForegroundColor Yellow
