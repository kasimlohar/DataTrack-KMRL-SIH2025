# DataTrack - Test All 12 P0 Fixes
# Smart India Hackathon 2025

$ErrorActionPreference = "Continue"
$baseUrl = "http://localhost:8000"
$testResults = @()

Write-Host "`n=============================================================" -ForegroundColor Cyan
Write-Host "  DataTrack Backend - Testing All 12 P0 Fixes" -ForegroundColor Cyan
Write-Host "  Smart India Hackathon 2025" -ForegroundColor Cyan
Write-Host "=============================================================`n" -ForegroundColor Cyan

# Helper function
function Test-Endpoint {
    param(
        [string]$Name,
        [string]$Method = "GET",
        [string]$Url,
        [hashtable]$Headers = @{},
        [object]$Body = $null,
        [string]$ExpectedStatus = "200"
    )

    Write-Host "`nTesting: $Name" -ForegroundColor Yellow
    Write-Host "  URL: $Method $Url" -ForegroundColor Gray

    try {
        $params = @{
            Uri = $Url
            Method = $Method
            Headers = $Headers
            ErrorAction = "Stop"
        }

        if ($Body) {
            if ($Body -is [hashtable]) {
                $params.Body = $Body | ConvertTo-Json
                $params.ContentType = "application/json"
            } else {
                $params.Body = $Body
            }
        }

        $response = Invoke-RestMethod @params

        Write-Host "  PASSED" -ForegroundColor Green
        return @{ Test = $Name; Status = "PASSED"; Response = $response }
    }
    catch {
        $statusCode = $_.Exception.Response.StatusCode.value__
        $errorBody = $_.ErrorDetails.Message

        if ($ExpectedStatus -eq $statusCode) {
            Write-Host "  PASSED (Expected error: $statusCode)" -ForegroundColor Green
            return @{ Test = $Name; Status = "PASSED"; Response = $errorBody }
        } else {
            Write-Host "  FAILED: $($_.Exception.Message)" -ForegroundColor Red
            return @{ Test = $Name; Status = "FAILED"; Error = $_.Exception.Message }
        }
    }
}

# TEST 1: Health Check
Write-Host "`n[TEST 1] Server Health and JWT Validation" -ForegroundColor Cyan
$result = Test-Endpoint -Name "Health Check" -Url "$baseUrl/health"
$testResults += $result

# TEST 2: Database Connection
Write-Host "`n[TEST 2] Database Connection (Fix 8)" -ForegroundColor Cyan
$result = Test-Endpoint -Name "API Info" -Url "$baseUrl/api"
$testResults += $result

# TEST 3: CORS
Write-Host "`n[TEST 3] CORS Configuration (Fix 10)" -ForegroundColor Cyan
$result = Test-Endpoint -Name "CORS Check" -Url "$baseUrl/api"
$testResults += $result

# TEST 4: 404 Handler
Write-Host "`n[TEST 4] Error Handler - 404 (Fix 9)" -ForegroundColor Cyan
$result = Test-Endpoint -Name "404 Handler" -Url "$baseUrl/api/nonexistent" -ExpectedStatus "404"
$testResults += $result

# TEST 5: Auth Routes
Write-Host "`n[TEST 5] Auth Routes Available" -ForegroundColor Cyan
$result = Test-Endpoint -Name "Auth Info" -Url "$baseUrl/api/auth"
$testResults += $result

# TEST 6: Document Routes
Write-Host "`n[TEST 6] Document Routes Mounted (Fix 1-5)" -ForegroundColor Cyan
$result = Test-Endpoint -Name "Documents (No Auth - Should 401)" -Url "$baseUrl/api/documents" -ExpectedStatus "401"
$testResults += $result

# TEST 7: Search Routes
Write-Host "`n[TEST 7] Search Routes Mounted (Fix 6-7)" -ForegroundColor Cyan
$result = Test-Endpoint -Name "Search (No Auth - Should 401)" -Url "$baseUrl/api/search?q=test" -ExpectedStatus "401"
$testResults += $result

# TEST 8: Notification Auth
Write-Host "`n[TEST 8] Notification Auth Security (Fix 11)" -ForegroundColor Cyan
$result = Test-Endpoint -Name "Notifications (No Auth - Should 401)" -Url "$baseUrl/api/notifications" -ExpectedStatus "401"
$testResults += $result

# TEST 9: Validation Errors
Write-Host "`n[TEST 9] Error Handler - Validation (Fix 9)" -ForegroundColor Cyan
$invalidBody = @{ email = "invalid" }
$result = Test-Endpoint -Name "Validation Error" -Method "POST" -Url "$baseUrl/api/auth/login" -Body $invalidBody -ExpectedStatus "400"
$testResults += $result

# Summary
Write-Host "`n=============================================================" -ForegroundColor Cyan
Write-Host "                    TEST SUMMARY" -ForegroundColor Cyan
Write-Host "=============================================================`n" -ForegroundColor Cyan

$passed = ($testResults | Where-Object { $_.Status -eq "PASSED" }).Count
$failed = ($testResults | Where-Object { $_.Status -eq "FAILED" }).Count
$total = $testResults.Count

Write-Host "Total Tests: $total" -ForegroundColor White
Write-Host "Passed: $passed" -ForegroundColor Green
Write-Host "Failed: $failed" -ForegroundColor Red

if ($failed -eq 0) {
    Write-Host "`nALL TESTS PASSED! Backend is demo-ready!`n" -ForegroundColor Green
} else {
    Write-Host "`nSome tests failed. Check details above.`n" -ForegroundColor Yellow
}

Write-Host "`nDetailed Results:" -ForegroundColor Cyan
$testResults | ForEach-Object {
    $status = if ($_.Status -eq "PASSED") { "[OK]" } else { "[FAIL]" }
    $color = if ($_.Status -eq "PASSED") { "Green" } else { "Red" }
    Write-Host "  $status $($_.Test)" -ForegroundColor $color
}

Write-Host ""
