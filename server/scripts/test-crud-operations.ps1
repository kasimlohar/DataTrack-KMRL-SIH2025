# Test CRUD Operations
# Tests UPDATE, DELETE, and other document operations

Write-Host "`n[TEST] CRUD Operations API`n" -ForegroundColor Cyan

# Load token
if (Test-Path ".\test-token.json") {
    $tokenData = Get-Content ".\test-token.json" | ConvertFrom-Json
    $token = $tokenData.token
    $headers = @{ "Authorization" = "Bearer $token"; "Content-Type" = "application/json" }
    Write-Host "[OK] Token loaded: $($tokenData.email)`n" -ForegroundColor Green
} else {
    Write-Host "[ERROR] No token found! Run: node generate-test-token.js`n" -ForegroundColor Red
    exit 1
}

$baseUrl = "http://localhost:8000/api/documents"
$testResults = @()

# Setup: Create a test document first
Write-Host "[SETUP] Creating test document for CRUD operations..." -ForegroundColor Yellow

$testFile = "crud-test.txt"
@"
CRUD Test Document
==================
This document is created specifically for testing UPDATE and DELETE operations.

Category: OPERATIONAL
Department: Operations
Priority: 3
"@ | Out-File -FilePath $testFile -Encoding UTF8

$filePath = (Resolve-Path $testFile).Path
$fileBytes = [System.IO.File]::ReadAllBytes($filePath)
$fileContent = [System.Text.Encoding]::UTF8.GetString($fileBytes)

$boundary = "----WebKitFormBoundary$(Get-Random)"
$LF = "`r`n"
$bodyLines = @()

$bodyLines += "--$boundary"
$bodyLines += "Content-Disposition: form-data; name=`"file`"; filename=`"$testFile`""
$bodyLines += "Content-Type: text/plain"
$bodyLines += ""
$bodyLines += $fileContent
$bodyLines += "--$boundary"
$bodyLines += "Content-Disposition: form-data; name=`"title`""
$bodyLines += ""
$bodyLines += "CRUD Test Document"
$bodyLines += "--$boundary"
$bodyLines += "Content-Disposition: form-data; name=`"category`""
$bodyLines += ""
$bodyLines += "OPERATIONAL"
$bodyLines += "--$boundary"
$bodyLines += "Content-Disposition: form-data; name=`"department`""
$bodyLines += ""
$bodyLines += "OPERATIONS"
$bodyLines += "--$boundary--"

$body = ($bodyLines -join $LF)

try {
    $uploadResponse = Invoke-RestMethod -Uri "${baseUrl}/upload" `
        -Method Post `
        -Headers @{
            "Authorization" = "Bearer $token"
            "Content-Type" = "multipart/form-data; boundary=$boundary"
        } `
        -Body $body

    $testDocId = $uploadResponse.data.document.id
    Write-Host "[SETUP] Test document created: $testDocId`n" -ForegroundColor Green
} catch {
    Write-Host "[SETUP FAILED] Could not create test document: $($_.Exception.Message)`n" -ForegroundColor Red
    exit 1
}

# Clean up test file
Remove-Item $testFile -ErrorAction SilentlyContinue

# Test 1: Update document metadata
Write-Host "[TEST 1] PUT /api/documents/:id - Update document" -ForegroundColor Yellow
try {
    $updateBody = @{
        title = "CRUD Test Document - Updated"
        category = "OPERATIONAL"
        department = "OPERATIONS"
        tags = @("test", "crud", "updated")
    } | ConvertTo-Json

    $response = Invoke-RestMethod -Uri "${baseUrl}/$testDocId" `
        -Method Put `
        -Headers $headers `
        -Body $updateBody

    Write-Host "[PASSED] Document updated successfully" -ForegroundColor Green
    Write-Host "  New title: $($response.data.title)" -ForegroundColor Gray
    Write-Host "  Tags: $($response.data.tags -join ', ')" -ForegroundColor Gray

    $testResults += @{ Test = "Update Document"; Status = "PASSED" }
} catch {
    Write-Host "[FAILED] $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "  Error: $($_.ErrorDetails.Message)" -ForegroundColor Red
    $testResults += @{ Test = "Update Document"; Status = "FAILED" }
}

# Test 2: Verify update (GET updated document)
Write-Host "`n[TEST 2] GET /api/documents/:id - Verify update" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "${baseUrl}/$testDocId" `
        -Headers @{ "Authorization" = "Bearer $token" }

    if ($response.data.title -eq "CRUD Test Document - Updated") {
        Write-Host "[PASSED] Update verified successfully" -ForegroundColor Green
        Write-Host "  Title matches: $($response.data.title)" -ForegroundColor Gray
        $testResults += @{ Test = "Verify Update"; Status = "PASSED" }
    } else {
        Write-Host "[FAILED] Title does not match update" -ForegroundColor Red
        $testResults += @{ Test = "Verify Update"; Status = "FAILED" }
    }
} catch {
    Write-Host "[FAILED] $($_.Exception.Message)" -ForegroundColor Red
    $testResults += @{ Test = "Verify Update"; Status = "FAILED" }
}

# Test 3: Get processing status
Write-Host "`n[TEST 3] GET /api/documents/:id/status - Get processing status" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "${baseUrl}/$testDocId/status" `
        -Headers @{ "Authorization" = "Bearer $token" }

    Write-Host "[PASSED] Processing status retrieved" -ForegroundColor Green
    Write-Host "  Status: $($response.data.status)" -ForegroundColor Gray
    Write-Host "  Progress: $($response.data.progress)%" -ForegroundColor Gray

    $testResults += @{ Test = "Get Processing Status"; Status = "PASSED" }
} catch {
    Write-Host "[FAILED] $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "  Error: $($_.ErrorDetails.Message)" -ForegroundColor Red
    $testResults += @{ Test = "Get Processing Status"; Status = "FAILED" }
}

# Test 4: Reprocess document
Write-Host "`n[TEST 4] POST /api/documents/:id/reprocess - Trigger reprocessing" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "${baseUrl}/$testDocId/reprocess" `
        -Method Post `
        -Headers @{ "Authorization" = "Bearer $token" }

    Write-Host "[PASSED] Reprocessing triggered" -ForegroundColor Green
    Write-Host "  Message: $($response.message)" -ForegroundColor Gray

    $testResults += @{ Test = "Reprocess Document"; Status = "PASSED" }
} catch {
    Write-Host "[FAILED] $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "  Error: $($_.ErrorDetails.Message)" -ForegroundColor Red
    $testResults += @{ Test = "Reprocess Document"; Status = "FAILED" }
}

# Test 5: Update with invalid data (validation test)
Write-Host "`n[TEST 5] PUT /api/documents/:id - Invalid update (validation)" -ForegroundColor Yellow
try {
    $invalidBody = @{
        title = ""  # Empty title should fail
        category = "INVALID_CATEGORY"
    } | ConvertTo-Json

    $response = Invoke-RestMethod -Uri "${baseUrl}/$testDocId" `
        -Method Put `
        -Headers $headers `
        -Body $invalidBody

    Write-Host "[FAILED] Should have rejected invalid data" -ForegroundColor Red
    $testResults += @{ Test = "Invalid Update Validation"; Status = "FAILED" }
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 400) {
        Write-Host "[PASSED] Correctly rejected invalid update" -ForegroundColor Green
        $testResults += @{ Test = "Invalid Update Validation"; Status = "PASSED" }
    } else {
        Write-Host "[FAILED] Wrong status code: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
        $testResults += @{ Test = "Invalid Update Validation"; Status = "FAILED" }
    }
}

# Test 6: Delete document
Write-Host "`n[TEST 6] DELETE /api/documents/:id - Delete document" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "${baseUrl}/$testDocId" `
        -Method Delete `
        -Headers @{ "Authorization" = "Bearer $token" }

    Write-Host "[PASSED] Document deleted successfully" -ForegroundColor Green
    Write-Host "  Message: $($response.message)" -ForegroundColor Gray

    $testResults += @{ Test = "Delete Document"; Status = "PASSED" }
} catch {
    Write-Host "[FAILED] $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "  Error: $($_.ErrorDetails.Message)" -ForegroundColor Red
    $testResults += @{ Test = "Delete Document"; Status = "FAILED" }
}

# Test 7: Verify deletion (should return 404)
Write-Host "`n[TEST 7] GET /api/documents/:id - Verify deletion" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "${baseUrl}/$testDocId" `
        -Headers @{ "Authorization" = "Bearer $token" }

    Write-Host "[FAILED] Document still exists after deletion" -ForegroundColor Red
    $testResults += @{ Test = "Verify Deletion"; Status = "FAILED" }
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 404) {
        Write-Host "[PASSED] Document properly deleted (404)" -ForegroundColor Green
        $testResults += @{ Test = "Verify Deletion"; Status = "PASSED" }
    } else {
        Write-Host "[FAILED] Wrong status code: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
        $testResults += @{ Test = "Verify Deletion"; Status = "FAILED" }
    }
}

# Test 8: Delete non-existent document (should return 404)
Write-Host "`n[TEST 8] DELETE /api/documents/00000000-0000-0000-0000-000000000000 - Delete non-existent" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "${baseUrl}/00000000-0000-0000-0000-000000000000" `
        -Method Delete `
        -Headers @{ "Authorization" = "Bearer $token" }

    Write-Host "[FAILED] Should have returned 404" -ForegroundColor Red
    $testResults += @{ Test = "Delete Non-existent 404"; Status = "FAILED" }
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 404) {
        Write-Host "[PASSED] Correctly returned 404" -ForegroundColor Green
        $testResults += @{ Test = "Delete Non-existent 404"; Status = "PASSED" }
    } else {
        Write-Host "[FAILED] Wrong status code: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
        $testResults += @{ Test = "Delete Non-existent 404"; Status = "FAILED" }
    }
}

# Summary
Write-Host "`n============================================" -ForegroundColor Cyan
Write-Host "            TEST SUMMARY" -ForegroundColor Cyan
Write-Host "============================================`n" -ForegroundColor Cyan

$passed = ($testResults | Where-Object { $_.Status -eq "PASSED" }).Count
$failed = ($testResults | Where-Object { $_.Status -eq "FAILED" }).Count
$total = $testResults.Count

Write-Host "Total Tests: $total" -ForegroundColor White
Write-Host "Passed: $passed" -ForegroundColor Green
Write-Host "Failed: $failed" -ForegroundColor Red

Write-Host "`nDetailed Results:" -ForegroundColor Cyan
$testResults | ForEach-Object {
    $icon = switch ($_.Status) {
        "PASSED" { "[PASS]" }
        "FAILED" { "[FAIL]" }
        default { "[----]" }
    }
    $color = switch ($_.Status) {
        "PASSED" { "Green" }
        "FAILED" { "Red" }
        default { "Gray" }
    }
    Write-Host "  $icon $($_.Test)" -ForegroundColor $color
}

if ($failed -eq 0 -and $passed -gt 0) {
    Write-Host "`n[SUCCESS] All CRUD operation tests passed!`n" -ForegroundColor Green
} elseif ($failed -gt 0) {
    Write-Host "`n[WARNING] Some tests failed. Check details above.`n" -ForegroundColor Yellow
}
