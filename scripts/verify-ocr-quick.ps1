# OCR System Quick Verification
# Simplified version without special characters

$ErrorActionPreference = "Continue"

Write-Host "`n=== DataTrack OCR System Verification ===" -ForegroundColor Cyan
Write-Host ""

$testsPassed = 0
$testsFailed = 0

# TEST 1: Backend Server
Write-Host "TEST 1: Backend Server Status" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "http://localhost:8000/health" -Method Get -TimeoutSec 5 -ErrorAction Stop
    Write-Host "[OK] Backend server is running on port 8000" -ForegroundColor Green
    $testsPassed++
} catch {
    Write-Host "[FAIL] Backend server not responding on port 5000" -ForegroundColor Red
    Write-Host "[INFO] Start server: cd server; npm run dev" -ForegroundColor Blue
    $testsFailed++
}

# TEST 2: Frontend Server
Write-Host "`nTEST 2: Frontend Server Status" -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:3000" -Method Head -TimeoutSec 5 -ErrorAction Stop
    Write-Host "[OK] Frontend server is running on port 3000" -ForegroundColor Green
    $testsPassed++
} catch {
    Write-Host "[FAIL] Frontend server not responding on port 3000" -ForegroundColor Red
    Write-Host "[INFO] Start server: cd client; npm run dev" -ForegroundColor Blue
    $testsFailed++
}

# TEST 3: Environment File
Write-Host "`nTEST 3: Environment Configuration" -ForegroundColor Yellow
$envFile = "server\.env"
if (Test-Path $envFile) {
    Write-Host "[OK] Environment file exists: server/.env" -ForegroundColor Green

    $envContent = Get-Content $envFile -Raw

    if ($envContent -match 'GOOGLE_APPLICATION_CREDENTIALS') {
        Write-Host "[OK] GOOGLE_APPLICATION_CREDENTIALS is set" -ForegroundColor Green
        $testsPassed++
    } else {
        Write-Host "[FAIL] GOOGLE_APPLICATION_CREDENTIALS not set" -ForegroundColor Red
        $testsFailed++
    }

    if ($envContent -match 'SUPABASE_URL' -and $envContent -match 'SUPABASE_SERVICE_KEY') {
        Write-Host "[OK] Supabase credentials configured" -ForegroundColor Green
        $testsPassed++
    } else {
        Write-Host "[FAIL] Supabase credentials missing" -ForegroundColor Red
        $testsFailed++
    }
} else {
    Write-Host "[FAIL] Environment file not found: $envFile" -ForegroundColor Red
    $testsFailed++
}

# TEST 4: OCR Dependencies
Write-Host "`nTEST 4: OCR Service Dependencies" -ForegroundColor Yellow
$packageJsonPath = "server\package.json"
if (Test-Path $packageJsonPath) {
    $packageJson = Get-Content $packageJsonPath -Raw | ConvertFrom-Json

    $requiredPackages = @(
        '@google-cloud/vision',
        '@google-cloud/documentai',
        'sharp',
        'mammoth',
        'pdfjs-dist'
    )

    $allInstalled = $true
    foreach ($pkg in $requiredPackages) {
        if ($packageJson.dependencies.$pkg) {
            Write-Host "[OK] Package installed: $pkg" -ForegroundColor Green
        } else {
            Write-Host "[FAIL] Package missing: $pkg" -ForegroundColor Red
            $allInstalled = $false
        }
    }

    if ($allInstalled) {
        $testsPassed++
    } else {
        $testsFailed++
    }
} else {
    Write-Host "[FAIL] package.json not found" -ForegroundColor Red
    $testsFailed++
}

# TEST 5: Sample Documents
Write-Host "`nTEST 5: Sample Documents" -ForegroundColor Yellow
$sampleDocsPath = "data\sample-documents"
if (Test-Path $sampleDocsPath) {
    Write-Host "[OK] Sample documents directory exists" -ForegroundColor Green

    $sampleFiles = Get-ChildItem -Path $sampleDocsPath -File
    if ($sampleFiles.Count -gt 0) {
        Write-Host "[OK] Found $($sampleFiles.Count) sample documents" -ForegroundColor Green
        $testsPassed++
    } else {
        Write-Host "[WARN] No sample documents found" -ForegroundColor Yellow
    }
} else {
    Write-Host "[WARN] Sample documents directory not found" -ForegroundColor Yellow
}

# TEST 6: Upload Page
Write-Host "`nTEST 6: Frontend Upload Page" -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:3000/upload" -Method Head -TimeoutSec 5 -ErrorAction Stop
    Write-Host "[OK] Upload page accessible at http://localhost:3000/upload" -ForegroundColor Green
    $testsPassed++
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 307 -or $_.Exception.Response.StatusCode.value__ -eq 302) {
        Write-Host "[WARN] Upload page redirected (authentication required)" -ForegroundColor Yellow
        Write-Host "[INFO] Login at: http://localhost:3000/login" -ForegroundColor Blue
    } else {
        Write-Host "[FAIL] Upload page not accessible" -ForegroundColor Red
        $testsFailed++
    }
}

# SUMMARY
Write-Host "`n=== TEST SUMMARY ===" -ForegroundColor Cyan
Write-Host "Tests Passed: $testsPassed" -ForegroundColor Green
Write-Host "Tests Failed: $testsFailed" -ForegroundColor Red
Write-Host ""

if ($testsFailed -eq 0) {
    Write-Host "[SUCCESS] All automated tests passed! System ready for verification." -ForegroundColor Green
    Write-Host ""
    Write-Host "NEXT STEPS:" -ForegroundColor Cyan
    Write-Host "1. Open browser: http://localhost:3000/upload"
    Write-Host "2. Login with test user account"
    Write-Host "3. Upload a sample document"
    Write-Host "4. Verify OCR results display correctly"
    Write-Host "5. Check Supabase database for stored OCR data"
    Write-Host ""
    Write-Host "[INFO] See OCR_VERIFICATION_PLAN.md for detailed manual verification steps" -ForegroundColor Blue
} else {
    Write-Host "[FAIL] Some tests failed. Please fix issues before proceeding." -ForegroundColor Red
    Write-Host ""
    Write-Host "TROUBLESHOOTING:" -ForegroundColor Cyan
    Write-Host "1. Check if backend server is running: cd server; npm run dev"
    Write-Host "2. Check if frontend server is running: cd client; npm run dev"
    Write-Host "3. Verify environment variables in server/.env"
    Write-Host "4. Check Google Cloud credentials file exists"
    Write-Host "5. Verify Supabase credentials are correct"
    Write-Host ""
    Write-Host "[INFO] See OCR_VERIFICATION_PLAN.md for detailed solutions" -ForegroundColor Blue
}

Write-Host ""
Write-Host "MANUAL VERIFICATION CHECKLIST:" -ForegroundColor Cyan
Write-Host "  - Upload sample document via frontend UI"
Write-Host "  - Verify 5-step processing pipeline"
Write-Host "  - Check OCR results display in all tabs"
Write-Host "  - Verify Malayalam text renders correctly"
Write-Host "  - Check Supabase document_content table"
Write-Host "  - Test search functionality"
Write-Host ""
Write-Host "Full guide: OCR_VERIFICATION_PLAN.md" -ForegroundColor Cyan
Write-Host ""

# Exit with appropriate code
if ($testsFailed -gt 0) {
    exit 1
} else {
    exit 0
}
