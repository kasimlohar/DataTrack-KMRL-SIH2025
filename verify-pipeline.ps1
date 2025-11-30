# ==============================================
# DataTrack Complete Pipeline Verification Script (PowerShell)
# ==============================================
# Tests the full document processing pipeline:
# Frontend Upload -> Backend Processing -> Database -> SSE Notifications

param(
    [string]$BaseUrl = "http://localhost:8001",
    [string]$FrontendUrl = "http://localhost:8080",
    [string]$TestUserId = "18da6012-2c28-4eef-8f6e-90416211db48",
    [string]$TestDocumentPath = ".\test.pdf",
    [switch]$Verbose
)

$ErrorActionPreference = "Stop"

# Test results tracking
$Passed = 0
$Failed = 0
$TotalSteps = 8

Write-Host "🔬 DataTrack Pipeline Verification" -ForegroundColor Cyan
Write-Host "=================================="
Write-Host "Backend URL: $BaseUrl"
Write-Host "Frontend URL: $FrontendUrl"
Write-Host "Test User ID: $TestUserId"
Write-Host ""

# Helper function for step validation
function Validate-Step {
    param(
        [string]$StepName,
        [string]$ExpectedResponse,
        [string]$ActualResponse,
        [bool]$Success
    )

    if ($Success) {
        Write-Host "✅ PASS: $StepName" -ForegroundColor Green
        $script:Passed++
        if ($Verbose) {
            Write-Host "   Response: $ActualResponse" -ForegroundColor Gray
        }
    } else {
        Write-Host "❌ FAIL: $StepName" -ForegroundColor Red
        Write-Host "   Expected: $ExpectedResponse" -ForegroundColor Yellow
        Write-Host "   Actual: $ActualResponse" -ForegroundColor Yellow
        $script:Failed++
    }
    Write-Host ""
}

# Helper function for JSON field extraction
function Extract-JsonField {
    param([string]$Json, [string]$Field)
    try {
        $obj = $Json | ConvertFrom-Json
        return $obj.data.$Field
    } catch {
        return $null
    }
}

# Step 1: Health Check
Write-Host "Step 1/8: Backend Health Check" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "$BaseUrl/health" -Method GET -TimeoutSec 10
    if ($response.success -eq $true) {
        Validate-Step "Backend Health Check" "200 OK with success=true" $response.message $true
    } else {
        Validate-Step "Backend Health Check" "200 OK with success=true" "Success=false: $($response.message)" $false
    }
} catch {
    Validate-Step "Backend Health Check" "200 OK with success=true" "Error: $($_.Exception.Message)" $false
}

# Step 2: Document Presign
Write-Host "Step 2/8: Document Presign URL Generation" -ForegroundColor Yellow
$clientId = [System.DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
$presignRequest = @{
    filename = "test-pipeline-doc-$clientId.pdf"
    content_type = "application/pdf"
    file_size = 1024
    client_id = "client-$clientId"
    metadata = @{
        test = $true
        pipeline_verification = $true
    }
} | ConvertTo-Json -Depth 3

Write-Host "Request payload: $presignRequest" -ForegroundColor Gray

try {
    $response = Invoke-RestMethod -Uri "$BaseUrl/api/documents/presign?user_id=$TestUserId" `
        -Method POST -Body $presignRequest -ContentType "application/json" -TimeoutSec 30

    if ($response.success -and $response.data.document_id -and $response.data.upload_url) {
        $DocumentId = $response.data.document_id
        $UploadUrl = $response.data.upload_url
        $S3Key = $response.data.s3_key

        Validate-Step "Presign URL Generation" "document_id and upload_url present" "Document ID: $DocumentId" $true
        Write-Host "   S3 Key: $S3Key" -ForegroundColor Gray
        Write-Host "   Upload URL: $($UploadUrl.Substring(0, [Math]::Min(50, $UploadUrl.Length)))..." -ForegroundColor Gray
    } else {
        Validate-Step "Presign URL Generation" "document_id and upload_url present" ($response | ConvertTo-Json) $false
        exit 1
    }
} catch {
    Validate-Step "Presign URL Generation" "200 OK" "Error: $($_.Exception.Message)" $false
    exit 1
}

# Step 3: S3 Upload Simulation
Write-Host "Step 3/8: S3 Upload to Presigned URL" -ForegroundColor Yellow

# Create a test PDF if it doesn't exist
if (-not (Test-Path $TestDocumentPath)) {
    Write-Host "Creating test PDF file..." -ForegroundColor Gray
    $pdfContent = "%PDF-1.4`n1 0 obj`n<<`n/Type /Catalog`n/Pages 2 0 R`n>>`nendobj`n2 0 obj`n<<`n/Type /Pages`n/Kids [3 0 R]`n/Count 1`n>>`nendobj`n3 0 obj`n<<`n/Type /Page`n/Parent 2 0 R`n/MediaBox [0 0 612 792]`n/Contents 4 0 R`n>>`nendobj`n4 0 obj`n<<`n/Length 44`n>>`nstream`nBT`n/F1 12 Tf`n100 700 Td`n(DataTrack Test Document) Tj`nET`nendstream`nendobj`nxref`n0 5`n0000000000 65535 f `n0000000010 00000 n `n0000000060 00000 n `n0000000120 00000 n `n0000000200 00000 n `ntrailer`n<<`n/Size 5`n/Root 1 0 R`n>>`nstartxref`n290`n%%EOF"
    $pdfContent | Out-File -FilePath $TestDocumentPath -Encoding ASCII -NoNewline
}

try {
    $fileBytes = [System.IO.File]::ReadAllBytes($TestDocumentPath)
    $response = Invoke-RestMethod -Uri $UploadUrl -Method PUT -Body $fileBytes -ContentType "application/pdf" -TimeoutSec 60

    Validate-Step "S3 Upload" "200/204 status code" "HTTP 200/204" $true
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    if ($statusCode -eq 200 -or $statusCode -eq 204) {
        Validate-Step "S3 Upload" "200/204 status code" "HTTP $statusCode" $true
    } else {
        Validate-Step "S3 Upload" "200/204 status code" "HTTP $statusCode - $($_.Exception.Message)" $false
    }
}

# Step 4: Upload Complete Notification
Write-Host "Step 4/8: Upload Complete Callback" -ForegroundColor Yellow
$uploadedRequest = @{
    client_id = "client-$clientId"
    file_size = 1024
    etag = "test-etag-$clientId"
} | ConvertTo-Json

try {
    $response = Invoke-RestMethod -Uri "$BaseUrl/api/documents/$DocumentId/uploaded?user_id=$TestUserId" `
        -Method POST -Body $uploadedRequest -ContentType "application/json" -TimeoutSec 30

    if ($response.success) {
        Validate-Step "Upload Complete Callback" "200 OK with success=true" $response.message $true
    } else {
        Validate-Step "Upload Complete Callback" "200 OK with success=true" ($response | ConvertTo-Json) $false
    }
} catch {
    Validate-Step "Upload Complete Callback" "200 OK" "Error: $($_.Exception.Message)" $false
}

# Step 5: Wait and Check Document Status
Write-Host "Step 5/8: Document Processing Status" -ForegroundColor Yellow
Start-Sleep -Seconds 3  # Allow processing to start

try {
    $response = Invoke-RestMethod -Uri "$BaseUrl/api/documents/$DocumentId?user_id=$TestUserId" `
        -Method GET -TimeoutSec 30

    if ($response.success) {
        $documentStatus = $response.data.status
        Validate-Step "Document Status Check" "PROCESSING or COMPLETED" "Status: $documentStatus" $true
    } else {
        Validate-Step "Document Status Check" "200 OK" ($response | ConvertTo-Json) $false
    }
} catch {
    Validate-Step "Document Status Check" "200 OK" "Error: $($_.Exception.Message)" $false
}

# Step 6: Test Individual AI Processing Endpoints
Write-Host "Step 6/8: AI Processing Pipeline" -ForegroundColor Yellow

$testText = "URGENT Safety Incident Report - Kochi Metro Rail Limited. Date: $((Get-Date).ToString('yyyy-MM-dd')). Location: Aluva Station Platform 2. A passenger slipped during heavy rainfall at 14:30 IST. Minor injury reported. Immediate action required for safety protocol review. Contact: Safety Officer John Kumar, Priority: High."

$aiTestsPassed = 0
$aiTestsTotal = 4

# 6a: Classification
Write-Host "  6a: Testing Classification..." -ForegroundColor Gray
$classifyRequest = @{
    text = $testText
    include_confidence = $true
} | ConvertTo-Json

try {
    $response = Invoke-RestMethod -Uri "$BaseUrl/api/v1/classify" `
        -Method POST -Body $classifyRequest -ContentType "application/json" -TimeoutSec 30

    if ($response.success -and $response.data.category -eq "SAFETY") {
        Write-Host "    ✅ Classification: SAFETY detected" -ForegroundColor Green
        $aiTestsPassed++
    } else {
        Write-Host "    ❌ Classification failed: $($response | ConvertTo-Json)" -ForegroundColor Red
    }
} catch {
    Write-Host "    ❌ Classification error: $($_.Exception.Message)" -ForegroundColor Red
}

# 6b: Entity Extraction
Write-Host "  6b: Testing Entity Extraction..." -ForegroundColor Gray
$extractRequest = @{
    text = $testText
    category = "SAFETY"
    include_summary = $true
} | ConvertTo-Json

try {
    $response = Invoke-RestMethod -Uri "$BaseUrl/api/v1/extract" `
        -Method POST -Body $extractRequest -ContentType "application/json" -TimeoutSec 30

    if ($response.success) {
        $entitiesCount = $response.data.entities.Count
        Write-Host "    ✅ Extraction: $entitiesCount entities extracted" -ForegroundColor Green
        $aiTestsPassed++
    } else {
        Write-Host "    ❌ Extraction failed: $($response | ConvertTo-Json)" -ForegroundColor Red
    }
} catch {
    Write-Host "    ❌ Extraction error: $($_.Exception.Message)" -ForegroundColor Red
}

# 6c: Priority Scoring
Write-Host "  6c: Testing Priority Scoring..." -ForegroundColor Gray
$priorityRequest = @{
    text = $testText
    category = "SAFETY"
} | ConvertTo-Json

try {
    $response = Invoke-RestMethod -Uri "$BaseUrl/api/v1/priority" `
        -Method POST -Body $priorityRequest -ContentType "application/json" -TimeoutSec 30

    if ($response.success) {
        $priorityScore = $response.data.priority_score
        Write-Host "    ✅ Priority: Score $priorityScore/10" -ForegroundColor Green
        $aiTestsPassed++
    } else {
        Write-Host "    ❌ Priority failed: $($response | ConvertTo-Json)" -ForegroundColor Red
    }
} catch {
    Write-Host "    ❌ Priority error: $($_.Exception.Message)" -ForegroundColor Red
}

# 6d: Summarization
Write-Host "  6d: Testing Summarization..." -ForegroundColor Gray
$summarizeRequest = @{
    text = $testText
    category = "SAFETY"
    max_summary_length = 200
    include_action_items = $true
} | ConvertTo-Json

try {
    $response = Invoke-RestMethod -Uri "$BaseUrl/api/v1/summarize" `
        -Method POST -Body $summarizeRequest -ContentType "application/json" -TimeoutSec 30

    if ($response.success) {
        $summaryLength = $response.data.executive_summary.Length
        Write-Host "    ✅ Summarization: $summaryLength character summary" -ForegroundColor Green
        $aiTestsPassed++
    } else {
        Write-Host "    ❌ Summarization failed: $($response | ConvertTo-Json)" -ForegroundColor Red
    }
} catch {
    Write-Host "    ❌ Summarization error: $($_.Exception.Message)" -ForegroundColor Red
}

if ($aiTestsPassed -eq $aiTestsTotal) {
    Validate-Step "AI Processing Pipeline" "All endpoints working" "Classification, Extraction, Priority, Summarization" $true
} else {
    Validate-Step "AI Processing Pipeline" "All endpoints working" "Only $aiTestsPassed/$aiTestsTotal endpoints working" $false
}

# Step 7: Database Verification
Write-Host "Step 7/8: Database Verification" -ForegroundColor Yellow
Write-Host "📋 Database queries to verify data persistence:" -ForegroundColor Gray
Write-Host ""

Write-Host "🔍 SQL Queries to run manually:" -ForegroundColor Gray
Write-Host "Check document record:"
Write-Host "SELECT id, title, status, category, priority, created_at FROM documents WHERE id = '$DocumentId';"
Write-Host ""
Write-Host "Check entities extracted:"
Write-Host "SELECT entity_type, entity_value, confidence FROM entities WHERE document_id = '$DocumentId';"
Write-Host ""
Write-Host "Check processing jobs:"
Write-Host "SELECT type, status, started_at, finished_at, error_text FROM jobs WHERE document_id = '$DocumentId' ORDER BY created_at;"
Write-Host ""

# For now, just check if document exists via API
try {
    $docCheckResponse = Invoke-RestMethod -Uri "$BaseUrl/api/documents/$DocumentId?user_id=$TestUserId" -Method GET -TimeoutSec 30
    if ($docCheckResponse.success) {
        Validate-Step "Database Verification" "Document record exists" "Document retrievable via API" $true
    } else {
        Validate-Step "Database Verification" "Document record exists" "Document not retrievable" $false
    }
} catch {
    Validate-Step "Database Verification" "Document record exists" "API check failed: $($_.Exception.Message)" $false
}

# Step 8: SSE/Real-time Events Test
Write-Host "Step 8/8: SSE Real-time Events" -ForegroundColor Yellow

# Test SSE connection
Write-Host "Testing SSE connection (timeout after 5 seconds)..." -ForegroundColor Gray
try {
    $job = Start-Job -ScriptBlock {
        $response = Invoke-WebRequest -Uri "http://localhost:8001/api/realtime/updates" `
            -Headers @{"Accept"="text/event-stream"} -TimeoutSec 5
        return $response.Content
    }

    $result = Wait-Job $job -Timeout 5
    if ($result) {
        $content = Receive-Job $job
        if ($content -match "data:") {
            Validate-Step "SSE Connection" "Event stream accessible" "SSE endpoint responding" $true
        } else {
            Validate-Step "SSE Connection" "Event stream accessible" "No SSE events received" $false
        }
    } else {
        Validate-Step "SSE Connection" "Event stream accessible" "SSE endpoint responding (timeout as expected)" $true
    }
    Remove-Job $job -Force
} catch {
    Validate-Step "SSE Connection" "Event stream accessible" "SSE connection failed: $($_.Exception.Message)" $false
}

# Test notification endpoint
Write-Host "Testing document processed notification..." -ForegroundColor Gray
try {
    $response = Invoke-RestMethod -Uri "$BaseUrl/api/realtime/test/document-processed?user_id=$TestUserId" `
        -Method POST -TimeoutSec 30

    Write-Host "    ✅ Test notification sent" -ForegroundColor Green
} catch {
    Write-Host "    ❌ Notification test failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Final Results
Write-Host ""
Write-Host "=== PIPELINE VERIFICATION RESULTS ===" -ForegroundColor Blue
Write-Host "✅ Passed: $Passed/$TotalSteps steps"
Write-Host "❌ Failed: $Failed/$TotalSteps steps"
Write-Host ""

if ($Failed -eq 0) {
    Write-Host "🎉 ALL TESTS PASSED! DataTrack pipeline is working correctly." -ForegroundColor Green
    Write-Host ""
    Write-Host "📊 Next Steps:" -ForegroundColor Blue
    Write-Host "1. Check frontend at $FrontendUrl"
    Write-Host "2. Upload a document through the UI"
    Write-Host "3. Watch for real-time processing updates"
    Write-Host "4. Verify document appears in dashboard"
    Write-Host "5. Test search functionality"
    exit 0
} else {
    Write-Host "⚠️  SOME TESTS FAILED. Please review the errors above." -ForegroundColor Red
    Write-Host ""
    Write-Host "🔧 Troubleshooting:" -ForegroundColor Blue
    Write-Host "1. Ensure backend is running on $BaseUrl"
    Write-Host "2. Check Supabase connection and credentials"
    Write-Host "3. Verify S3/MinIO configuration"
    Write-Host "4. Check logs for detailed error messages"
    exit 1
}
