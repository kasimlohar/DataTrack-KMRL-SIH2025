#!/usr/bin/env pwsh
# OCR System Verification Script
# Tests the complete flow: Frontend → Backend → Supabase

$ErrorActionPreference = "Continue"

Write-Host "🔍 DataTrack OCR System Verification" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

# Color functions
function Write-Success {
    param($msg)
    Write-Host "[OK] $msg" -ForegroundColor Green
}
function Write-Failure {
    param($msg)
    Write-Host "[FAIL] $msg" -ForegroundColor Red
}
function Write-Info {
    param($msg)
    Write-Host "[INFO] $msg" -ForegroundColor Blue
}
function Write-Warn {
    param($msg)
    Write-Host "[WARN] $msg" -ForegroundColor Yellow
}

$testsPassed = 0
$testsFailed = 0

# =============================================================================
# TEST 1: Check Backend Server
# =============================================================================
Write-Host "`n📡 TEST 1: Backend Server Status" -ForegroundColor Yellow
Write-Host "----------------------------------------" -ForegroundColor Yellow

try {
    $response = Invoke-RestMethod -Uri "http://localhost:5000/health" -Method Get -TimeoutSec 5 -ErrorAction SilentlyContinue
    if ($response) {
        Write-Success "Backend server is running on port 5000"
        $testsPassed++
    }
} catch {
    Write-Failure "Backend server not responding on port 5000"
    Write-Info "Start server: cd server; npm run dev"
    $testsFailed++
}

# =============================================================================
# TEST 2: Check Frontend Server
# =============================================================================
Write-Host "`n🌐 TEST 2: Frontend Server Status" -ForegroundColor Yellow
Write-Host "----------------------------------------" -ForegroundColor Yellow

try {
    $response = Invoke-WebRequest -Uri "http://localhost:3000" -Method Head -TimeoutSec 5 -ErrorAction SilentlyContinue
    if ($response.StatusCode -eq 200) {
        Write-Success "Frontend server is running on port 3000"
        $testsPassed++
    }
} catch {
    Write-Failure "Frontend server not responding on port 3000"
    Write-Info "Start server: cd client; npm run dev"
    $testsFailed++
}

# =============================================================================
# TEST 3: Check Environment Variables
# =============================================================================
Write-Host "`n🔧 TEST 3: Environment Configuration" -ForegroundColor Yellow
Write-Host "----------------------------------------" -ForegroundColor Yellow

$envFile = "D:\SIH 2025\KMRL Project\DataTrack-KMRL-SIH2025\server\.env"
if (Test-Path $envFile) {
    Write-Success "Environment file exists: server/.env"

    $envContent = Get-Content $envFile -Raw

    # Check Google Cloud credentials
    if ($envContent -match 'GOOGLE_APPLICATION_CREDENTIALS') {
        Write-Success "GOOGLE_APPLICATION_CREDENTIALS is set"

        $credPath = ($envContent -split "`n" | Where-Object { $_ -match 'GOOGLE_APPLICATION_CREDENTIALS' }) -replace 'GOOGLE_APPLICATION_CREDENTIALS=', '' -replace '"', ''
        if (Test-Path $credPath) {
            Write-Success "Google Cloud credentials file exists"
            $testsPassed++
        } else {
            Write-Failure "Google Cloud credentials file not found at: $credPath"
            $testsFailed++
        }
    } else {
        Write-Failure "GOOGLE_APPLICATION_CREDENTIALS not set"
        $testsFailed++
    }

    # Check Supabase credentials
    if ($envContent -match 'SUPABASE_URL' -and $envContent -match 'SUPABASE_SERVICE_KEY') {
        Write-Success "Supabase credentials configured"
        $testsPassed++
    } else {
        Write-Failure "Supabase credentials missing"
        $testsFailed++
    }

    # Check Document AI (optional)
    if ($envContent -match 'GOOGLE_DOCUMENT_AI_PROCESSOR_ID=.+') {
        Write-Success "Document AI processor configured"
    } else {
        Write-Warn "Document AI processor not configured (optional)"
        Write-Info "See DOCUMENT_AI_SETUP.md for setup instructions"
    }
} else {
    Write-Failure "Environment file not found: $envFile"
    $testsFailed++
}

# =============================================================================
# TEST 4: Check OCR Service Dependencies
# =============================================================================
Write-Host "`n📦 TEST 4: OCR Service Dependencies" -ForegroundColor Yellow
Write-Host "----------------------------------------" -ForegroundColor Yellow

$packageJsonPath = "D:\SIH 2025\KMRL Project\DataTrack-KMRL-SIH2025\server\package.json"
if (Test-Path $packageJsonPath) {
    $packageJson = Get-Content $packageJsonPath -Raw | ConvertFrom-Json

    $requiredPackages = @(
        '@google-cloud/vision',
        '@google-cloud/documentai',
        'sharp',
        'mammoth',
        'pdfjs-dist'
    )

    $missingPackages = @()
    foreach ($pkg in $requiredPackages) {
        if ($packageJson.dependencies.$pkg) {
            Write-Success "Package installed: $pkg"
        } else {
            Write-Failure "Package missing: $pkg"
            $missingPackages += $pkg
        }
    }

    if ($missingPackages.Count -eq 0) {
        $testsPassed++
    } else {
        Write-Info "Install missing packages: cd server; npm install $($missingPackages -join ' ')"
        $testsFailed++
    }
} else {
    Write-Failure "package.json not found"
    $testsFailed++
}

# =============================================================================
# TEST 5: Check Database Schema
# =============================================================================
Write-Host "`n🗄️  TEST 5: Database Schema" -ForegroundColor Yellow
Write-Host "----------------------------------------" -ForegroundColor Yellow

Write-Info "Database schema verification requires manual check"
Write-Info "Please verify in Supabase Dashboard:"
Write-Info "  1. Go to Database → Tables"
Write-Info "  2. Check 'document' table exists"
Write-Info "  3. Check 'document_content' table exists with columns:"
Write-Info "     - extracted_text (TEXT)"
Write-Info "     - ocr_confidence (NUMERIC)"
Write-Info "     - language_detected (VARCHAR)"
Write-Info "     - extracted_entities (JSONB)"
Write-Info "     - key_value_pairs (JSONB)"
Write-Info "     - quality_issues (TEXT[])"

# =============================================================================
# TEST 6: Check Sample Documents
# =============================================================================
Write-Host "`n📄 TEST 6: Sample Documents" -ForegroundColor Yellow
Write-Host "----------------------------------------" -ForegroundColor Yellow

$sampleDocsPath = "D:\SIH 2025\KMRL Project\DataTrack-KMRL-SIH2025\data\sample-documents"
if (Test-Path $sampleDocsPath) {
    Write-Success "Sample documents directory exists"

    $sampleFiles = Get-ChildItem -Path $sampleDocsPath -File
    if ($sampleFiles.Count -gt 0) {
        Write-Success "Found $($sampleFiles.Count) sample documents"
        foreach ($file in $sampleFiles | Select-Object -First 5) {
            Write-Info "  - $($file.Name) ($([math]::Round($file.Length / 1KB, 2)) KB)"
        }
        $testsPassed++
    } else {
        Write-Warn "No sample documents found"
        $testsFailed++
    }
} else {
    Write-Warn "Sample documents directory not found"
    Write-Info "Create directory: mkdir '$sampleDocsPath'"
    $testsFailed++
}

# =============================================================================
# TEST 7: Test OCR Service Directly (if backend running)
# =============================================================================
Write-Host "`n🤖 TEST 7: OCR Service Functionality" -ForegroundColor Yellow
Write-Host "----------------------------------------" -ForegroundColor Yellow

$testScriptPath = "D:\SIH 2025\KMRL Project\DataTrack-KMRL-SIH2025\server\scripts\test-enhanced-ocr.ts"
if (Test-Path $testScriptPath) {
    Write-Info "OCR test script available: scripts/test-enhanced-ocr.ts"
    Write-Info "Run manually: cd server; npx tsx scripts/test-enhanced-ocr.ts"
    Write-Info "Expected: 12/13 tests passing (92.3% success rate)"
} else {
    Write-Warn "OCR test script not found"
}

# =============================================================================
# TEST 8: Frontend Upload Page
# =============================================================================
Write-Host "`n🎨 TEST 8: Frontend Upload Page" -ForegroundColor Yellow
Write-Host "----------------------------------------" -ForegroundColor Yellow

try {
    $response = Invoke-WebRequest -Uri "http://localhost:3000/upload" -Method Head -TimeoutSec 5 -ErrorAction SilentlyContinue
    if ($response.StatusCode -eq 200) {
        Write-Success "Upload page accessible at http://localhost:3000/upload"
        $testsPassed++
    }
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 307 -or $_.Exception.Response.StatusCode.value__ -eq 302) {
        Write-Warn "Upload page redirected (authentication required)"
        Write-Info "Login at: http://localhost:3000/login"
    } else {
        Write-Failure "Upload page not accessible"
        $testsFailed++
    }
}

# =============================================================================
# SUMMARY
# =============================================================================
Write-Host "`n" -NoNewline
Write-Host "📊 TEST SUMMARY" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "Tests Passed: " -NoNewline -ForegroundColor White
Write-Host "$testsPassed" -ForegroundColor Green
Write-Host "Tests Failed: " -NoNewline -ForegroundColor White
Write-Host "$testsFailed" -ForegroundColor Red
Write-Host "Total Tests:  " -NoNewline -ForegroundColor White
Write-Host "$($testsPassed + $testsFailed)" -ForegroundColor White
Write-Host ""

if ($testsFailed -eq 0) {
    Write-Success "All automated tests passed! System ready for verification."
    Write-Host ""
    Write-Host "🚀 NEXT STEPS:" -ForegroundColor Cyan
    Write-Host "1. Open browser: http://localhost:3000/upload"
    Write-Host "2. Login with test user account"
    Write-Host "3. Upload a sample document"
    Write-Host "4. Verify OCR results display correctly"
    Write-Host "5. Check Supabase database for stored OCR data"
    Write-Host ""
    Write-Info "See OCR_VERIFICATION_PLAN.md for detailed manual verification steps"
} else {
    Write-Failure "Some tests failed. Please fix issues before proceeding."
    Write-Host ""
    Write-Host "🔧 TROUBLESHOOTING:" -ForegroundColor Cyan
    Write-Host "1. Check if backend server is running: cd server; npm run dev"
    Write-Host "2. Check if frontend server is running: cd client; npm run dev"
    Write-Host "3. Verify environment variables in server/.env"
    Write-Host "4. Check Google Cloud credentials file exists"
    Write-Host "5. Verify Supabase credentials are correct"
    Write-Host ""
    Write-Info "See OCR_VERIFICATION_PLAN.md Section 'Troubleshooting' for detailed solutions"
}

Write-Host ""
Write-Host "MANUAL VERIFICATION CHECKLIST:" -ForegroundColor Cyan
Write-Host "  - Upload sample document via frontend UI"
Write-Host "  - Verify 5-step processing pipeline (Upload -> OCR -> Classification -> Extraction -> Complete)"
Write-Host "  - Check OCR results display in all 5 tabs (Summary, Text, Entities, Classification, Quality)"
Write-Host "  - Verify Malayalam text renders correctly (if applicable)"
Write-Host "  - Check Supabase document_content table for OCR data"
Write-Host "  - Test search functionality on extracted text"
Write-Host "  - Verify document accessible in /documents list"
Write-Host ""

Write-Host "📖 Full verification guide: " -NoNewline -ForegroundColor White
Write-Host "OCR_VERIFICATION_PLAN.md" -ForegroundColor Cyan
Write-Host ""

# Exit with appropriate code
if ($testsFailed -gt 0) {
    exit 1
} else {
    exit 0
}
