# Test Search Functionality
# Tests all search endpoints

Write-Host "`n[TEST] Search API`n" -ForegroundColor Cyan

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

$baseUrl = "http://localhost:8000/api/search"
$testResults = @()

# Test 1: Basic text search
Write-Host "[TEST 1] GET /api/search?q=engineering - Basic text search" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "${baseUrl}?q=engineering" -Headers $headers

    Write-Host "[PASSED] Text search working" -ForegroundColor Green
    Write-Host "  Found: $($response.results.Count) documents" -ForegroundColor Gray
    Write-Host "  Query: $($response.query)" -ForegroundColor Gray

    $testResults += @{ Test = "Basic Text Search"; Status = "PASSED" }
} catch {
    Write-Host "[FAILED] $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "  Error: $($_.ErrorDetails.Message)" -ForegroundColor Red
    $testResults += @{ Test = "Basic Text Search"; Status = "FAILED" }
}

# Test 2: Search with filters
Write-Host "`n[TEST 2] GET /api/search?q=test&category=ENGINEERING - Search with category filter" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "${baseUrl}?q=test&category=ENGINEERING" -Headers $headers

    Write-Host "[PASSED] Filtered search working" -ForegroundColor Green
    Write-Host "  Found: $($response.results.Count) engineering documents" -ForegroundColor Gray

    $testResults += @{ Test = "Filtered Search"; Status = "PASSED" }
} catch {
    Write-Host "[FAILED] $($_.Exception.Message)" -ForegroundColor Red
    $testResults += @{ Test = "Filtered Search"; Status = "FAILED" }
}

# Test 3: Search with limit
Write-Host "`n[TEST 3] GET /api/search?q=document&limit=5 - Search with limit" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "${baseUrl}?q=document&limit=5" -Headers $headers

    Write-Host "[PASSED] Limited search working" -ForegroundColor Green
    Write-Host "  Returned: $($response.results.Count) documents (max 5)" -ForegroundColor Gray

    $testResults += @{ Test = "Limited Search"; Status = "PASSED" }
} catch {
    Write-Host "[FAILED] $($_.Exception.Message)" -ForegroundColor Red
    $testResults += @{ Test = "Limited Search"; Status = "FAILED" }
}

# Test 4: Semantic search
Write-Host "`n[TEST 4] GET /api/search/semantic?q=safety procedures - AI-powered semantic search" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "${baseUrl}/semantic?q=safety procedures" -Headers $headers

    Write-Host "[PASSED] Semantic search working" -ForegroundColor Green
    Write-Host "  Found: $($response.results.Count) documents" -ForegroundColor Gray
    Write-Host "  Query: $($response.query)" -ForegroundColor Gray

    if ($response.results.Count -gt 0) {
        Write-Host "  Top result: $($response.results[0].title)" -ForegroundColor Gray
        if ($response.results[0].relevance_score) {
            Write-Host "  Relevance: $($response.results[0].relevance_score)" -ForegroundColor Gray
        }
    }

    $testResults += @{ Test = "Semantic Search"; Status = "PASSED" }
} catch {
    Write-Host "[FAILED] $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "  Note: Semantic search requires GEMINI_API_KEY" -ForegroundColor Yellow
    $testResults += @{ Test = "Semantic Search"; Status = "FAILED" }
}

# Test 5: Search suggestions (autocomplete)
Write-Host "`n[TEST 5] GET /api/search/suggestions?q=eng - Autocomplete suggestions" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "${baseUrl}/suggestions?q=eng" -Headers $headers

    Write-Host "[PASSED] Suggestions working" -ForegroundColor Green
    Write-Host "  Suggestions: $($response.suggestions.Count)" -ForegroundColor Gray

    if ($response.suggestions.Count -gt 0) {
        $response.suggestions | ForEach-Object {
            Write-Host "    - $($_.text)" -ForegroundColor Gray
        }
    }

    $testResults += @{ Test = "Search Suggestions"; Status = "PASSED" }
} catch {
    Write-Host "[FAILED] $($_.Exception.Message)" -ForegroundColor Red
    $testResults += @{ Test = "Search Suggestions"; Status = "FAILED" }
}

# Test 6: Advanced search (POST)
Write-Host "`n[TEST 6] POST /api/search/advanced - Advanced multi-criteria search" -ForegroundColor Yellow
try {
    $body = @{
        query = "test"
        filters = @{
            categories = @("ENGINEERING")
            departments = @("ENGINEERING")
            dateRange = @{
                start = "2025-01-01"
                end = "2025-12-31"
            }
        }
        limit = 10
    } | ConvertTo-Json

    $response = Invoke-RestMethod -Uri "${baseUrl}/advanced" `
        -Method Post `
        -Headers (@{ "Authorization" = "Bearer $token"; "Content-Type" = "application/json" }) `
        -Body $body

    Write-Host "[PASSED] Advanced search working" -ForegroundColor Green
    Write-Host "  Found: $($response.results.Count) documents" -ForegroundColor Gray

    $testResults += @{ Test = "Advanced Search"; Status = "PASSED" }
} catch {
    Write-Host "[FAILED] $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "  Error: $($_.ErrorDetails.Message)" -ForegroundColor Red
    $testResults += @{ Test = "Advanced Search"; Status = "FAILED" }
}

# Test 7: Tag search (POST)
Write-Host "`n[TEST 7] POST /api/search/tags - Search by tags" -ForegroundColor Yellow
try {
    $body = @{
        tags = @("important", "urgent")
    } | ConvertTo-Json

    $response = Invoke-RestMethod -Uri "${baseUrl}/tags" `
        -Method Post `
        -Headers (@{ "Authorization" = "Bearer $token"; "Content-Type" = "application/json" }) `
        -Body $body

    Write-Host "[PASSED] Tag search working" -ForegroundColor Green
    Write-Host "  Found: $($response.results.Count) documents with specified tags" -ForegroundColor Gray

    $testResults += @{ Test = "Tag Search"; Status = "PASSED" }
} catch {
    Write-Host "[FAILED] $($_.Exception.Message)" -ForegroundColor Red
    $testResults += @{ Test = "Tag Search"; Status = "FAILED" }
}

# Test 8: Empty query handling
Write-Host "`n[TEST 8] GET /api/search?q= - Empty query validation" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "${baseUrl}?q=" -Headers $headers
    Write-Host "[FAILED] Should have returned 400 for empty query" -ForegroundColor Red
    $testResults += @{ Test = "Empty Query Validation"; Status = "FAILED" }
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 400) {
        Write-Host "[PASSED] Correctly rejected empty query" -ForegroundColor Green
        $testResults += @{ Test = "Empty Query Validation"; Status = "PASSED" }
    } else {
        Write-Host "[FAILED] Wrong status code: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
        $testResults += @{ Test = "Empty Query Validation"; Status = "FAILED" }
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
    Write-Host "`n[SUCCESS] All search tests passed!`n" -ForegroundColor Green
} elseif ($failed -gt 0) {
    Write-Host "`n[WARNING] Some tests failed. Check details above.`n" -ForegroundColor Yellow
}
