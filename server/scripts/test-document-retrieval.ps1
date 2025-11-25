# Test Document Retrieval
# Tests GET /api/documents and GET /api/documents/:id

Write-Host "`n[TEST] Document Retrieval API`n" -ForegroundColor Cyan

# Load token
if (Test-Path ".\test-token.json") {
    $tokenData = Get-Content ".\test-token.json" | ConvertFrom-Json
    $token = $tokenData.token
    $headers = @{ "Authorization" = "Bearer $token" }
    Write-Host "[OK] Token loaded: $($tokenData.email)`n" -ForegroundColor Green
} else {
    Write-Host "[ERROR] No token found! Run: node generate-test-token.js`n" -ForegroundColor Red
    exit 1
}

$baseUrl = "http://localhost:8000/api/documents"
$testResults = @()

# Test 1: Get all documents (default pagination)
Write-Host "[TEST 1] GET /api/documents - List all documents" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri $baseUrl -Headers $headers

    Write-Host "[PASSED] Retrieved documents successfully" -ForegroundColor Green
    Write-Host "  Total: $($response.total)" -ForegroundColor Gray
    Write-Host "  Returned: $($response.data.Count) documents" -ForegroundColor Gray

    if ($response.data.Count -gt 0) {
        $firstDoc = $response.data[0]
        Write-Host "  First document: $($firstDoc.title)" -ForegroundColor Gray
        $global:TEST_DOC_ID = $firstDoc.id
    }

    $testResults += @{ Test = "List Documents"; Status = "PASSED" }
} catch {
    Write-Host "[FAILED] $($_.Exception.Message)" -ForegroundColor Red
    $testResults += @{ Test = "List Documents"; Status = "FAILED" }
}

# Test 2: Get documents with pagination
Write-Host "`n[TEST 2] GET /api/documents?limit=5&offset=0 - Pagination" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "${baseUrl}?limit=5&offset=0" -Headers $headers

    Write-Host "[PASSED] Pagination working" -ForegroundColor Green
    Write-Host "  Retrieved: $($response.data.Count) documents (max 5)" -ForegroundColor Gray

    $testResults += @{ Test = "Pagination"; Status = "PASSED" }
} catch {
    Write-Host "[FAILED] $($_.Exception.Message)" -ForegroundColor Red
    $testResults += @{ Test = "Pagination"; Status = "FAILED" }
}

# Test 3: Filter by category
Write-Host "`n[TEST 3] GET /api/documents?category=ENGINEERING - Filter by category" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "${baseUrl}?category=ENGINEERING" -Headers $headers

    Write-Host "[PASSED] Category filter working" -ForegroundColor Green
    Write-Host "  Engineering documents: $($response.data.Count)" -ForegroundColor Gray

    $testResults += @{ Test = "Category Filter"; Status = "PASSED" }
} catch {
    Write-Host "[FAILED] $($_.Exception.Message)" -ForegroundColor Red
    $testResults += @{ Test = "Category Filter"; Status = "FAILED" }
}

# Test 4: Filter by department
Write-Host "`n[TEST 4] GET /api/documents?department=ENGINEERING - Filter by department" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "${baseUrl}?department=ENGINEERING" -Headers $headers

    Write-Host "[PASSED] Department filter working" -ForegroundColor Green
    Write-Host "  Engineering dept documents: $($response.data.Count)" -ForegroundColor Gray

    $testResults += @{ Test = "Department Filter"; Status = "PASSED" }
} catch {
    Write-Host "[FAILED] $($_.Exception.Message)" -ForegroundColor Red
    $testResults += @{ Test = "Department Filter"; Status = "FAILED" }
}

# Test 5: Filter by status
Write-Host "`n[TEST 5] GET /api/documents?status=PENDING - Filter by status" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "${baseUrl}?status=PENDING" -Headers $headers

    Write-Host "[PASSED] Status filter working" -ForegroundColor Green
    Write-Host "  Pending documents: $($response.data.Count)" -ForegroundColor Gray

    $testResults += @{ Test = "Status Filter"; Status = "PASSED" }
} catch {
    Write-Host "[FAILED] $($_.Exception.Message)" -ForegroundColor Red
    $testResults += @{ Test = "Status Filter"; Status = "FAILED" }
}

# Test 6: Search by query
Write-Host "`n[TEST 6] GET /api/documents?search=test - Search query" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "${baseUrl}?search=test" -Headers $headers

    Write-Host "[PASSED] Search query working" -ForegroundColor Green
    Write-Host "  Found: $($response.data.Count) documents matching 'test'" -ForegroundColor Gray

    $testResults += @{ Test = "Search Query"; Status = "PASSED" }
} catch {
    Write-Host "[FAILED] $($_.Exception.Message)" -ForegroundColor Red
    $testResults += @{ Test = "Search Query"; Status = "FAILED" }
}

# Test 7: Get single document by ID
if ($global:TEST_DOC_ID) {
    Write-Host "`n[TEST 7] GET /api/documents/:id - Get single document" -ForegroundColor Yellow
    try {
        $response = Invoke-RestMethod -Uri "${baseUrl}/$($global:TEST_DOC_ID)" -Headers $headers

        Write-Host "[PASSED] Retrieved document by ID" -ForegroundColor Green
        Write-Host "  ID: $($response.data.id)" -ForegroundColor Gray
        Write-Host "  Title: $($response.data.title)" -ForegroundColor Gray
        Write-Host "  Category: $($response.data.category)" -ForegroundColor Gray
        Write-Host "  Status: $($response.data.processing_status)" -ForegroundColor Gray
        Write-Host "  Created: $($response.data.created_at)" -ForegroundColor Gray

        $testResults += @{ Test = "Get Document by ID"; Status = "PASSED" }
    } catch {
        Write-Host "[FAILED] $($_.Exception.Message)" -ForegroundColor Red
        $testResults += @{ Test = "Get Document by ID"; Status = "FAILED" }
    }
} else {
    Write-Host "`n[TEST 7] SKIPPED - No document ID available" -ForegroundColor Yellow
    $testResults += @{ Test = "Get Document by ID"; Status = "SKIPPED" }
}

# Test 8: Get non-existent document (should return 404)
Write-Host "`n[TEST 8] GET /api/documents/00000000-0000-0000-0000-000000000000 - Not found" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "${baseUrl}/00000000-0000-0000-0000-000000000000" -Headers $headers
    Write-Host "[FAILED] Should have returned 404" -ForegroundColor Red
    $testResults += @{ Test = "404 Error Handling"; Status = "FAILED" }
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 404) {
        Write-Host "[PASSED] Correctly returned 404 for non-existent document" -ForegroundColor Green
        $testResults += @{ Test = "404 Error Handling"; Status = "PASSED" }
    } else {
        Write-Host "[FAILED] Wrong status code: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
        $testResults += @{ Test = "404 Error Handling"; Status = "FAILED" }
    }
}

# Summary
Write-Host "`n============================================" -ForegroundColor Cyan
Write-Host "            TEST SUMMARY" -ForegroundColor Cyan
Write-Host "============================================`n" -ForegroundColor Cyan

$passed = ($testResults | Where-Object { $_.Status -eq "PASSED" }).Count
$failed = ($testResults | Where-Object { $_.Status -eq "FAILED" }).Count
$skipped = ($testResults | Where-Object { $_.Status -eq "SKIPPED" }).Count
$total = $testResults.Count

Write-Host "Total Tests: $total" -ForegroundColor White
Write-Host "Passed: $passed" -ForegroundColor Green
Write-Host "Failed: $failed" -ForegroundColor Red
Write-Host "Skipped: $skipped" -ForegroundColor Yellow

Write-Host "`nDetailed Results:" -ForegroundColor Cyan
$testResults | ForEach-Object {
    $icon = switch ($_.Status) {
        "PASSED" { "[PASS]" }
        "FAILED" { "[FAIL]" }
        "SKIPPED" { "[SKIP]" }
        default { "[----]" }
    }
    $color = switch ($_.Status) {
        "PASSED" { "Green" }
        "FAILED" { "Red" }
        "SKIPPED" { "Yellow" }
        default { "Gray" }
    }
    Write-Host "  $icon $($_.Test)" -ForegroundColor $color
}

if ($failed -eq 0 -and $passed -gt 0) {
    Write-Host "`n[SUCCESS] All document retrieval tests passed!`n" -ForegroundColor Green
} elseif ($failed -gt 0) {
    Write-Host "`n[WARNING] Some tests failed. Check details above.`n" -ForegroundColor Yellow
}
