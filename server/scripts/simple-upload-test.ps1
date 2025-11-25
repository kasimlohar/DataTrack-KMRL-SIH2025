# Simple Document Upload Test
# Tests the upload endpoint with proper multipart/form-data

Write-Host "`n[TEST] Document Upload API`n" -ForegroundColor Cyan

# Load token
if (Test-Path ".\test-token.json") {
    $tokenData = Get-Content ".\test-token.json" | ConvertFrom-Json
    $token = $tokenData.token
    Write-Host "[OK] Token loaded: $($tokenData.email)`n" -ForegroundColor Green
} else {
    Write-Host "[ERROR] No token found! Run: node generate-test-token.js`n" -ForegroundColor Red
    exit 1
}

# Create test file
$testFile = "simple-test.txt"
@"
KMRL Document Upload Test
========================
This is a simple test document for the DataTrack system.

Category: ENGINEERING
Department: Engineering
Priority: 5

Test performed: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')
"@ | Out-File -FilePath $testFile -Encoding UTF8

Write-Host "[INFO] Test file created: $testFile`n" -ForegroundColor Gray

# Prepare file
$filePath = (Resolve-Path $testFile).Path
$fileBytes = [System.IO.File]::ReadAllBytes($filePath)
$fileContent = [System.Text.Encoding]::UTF8.GetString($fileBytes)

# Build multipart form data
$boundary = "----WebKitFormBoundary$(Get-Random)"

$LF = "`r`n"
$bodyLines = @()

# File field
$bodyLines += "--$boundary"
$bodyLines += "Content-Disposition: form-data; name=`"file`"; filename=`"$testFile`""
$bodyLines += "Content-Type: text/plain"
$bodyLines += ""
$bodyLines += $fileContent

# Title field
$bodyLines += "--$boundary"
$bodyLines += "Content-Disposition: form-data; name=`"title`""
$bodyLines += ""
$bodyLines += "Test Engineering Document"

# Category field
$bodyLines += "--$boundary"
$bodyLines += "Content-Disposition: form-data; name=`"category`""
$bodyLines += ""
$bodyLines += "ENGINEERING"

# Department field
$bodyLines += "--$boundary"
$bodyLines += "Content-Disposition: form-data; name=`"department`""
$bodyLines += ""
$bodyLines += "ENGINEERING"

# Priority field
$bodyLines += "--$boundary"
$bodyLines += "Content-Disposition: form-data; name=`"priority`""
$bodyLines += ""
$bodyLines += "5"

# End boundary
$bodyLines += "--$boundary--"
$bodyLines += ""

$body = ($bodyLines -join $LF)

Write-Host "[INFO] Sending request to http://localhost:8000/api/documents/upload`n" -ForegroundColor Gray

try {
    $response = Invoke-RestMethod -Uri "http://localhost:8000/api/documents/upload" `
        -Method Post `
        -Headers @{
            "Authorization" = "Bearer $token"
            "Content-Type" = "multipart/form-data; boundary=$boundary"
        } `
        -Body $body

    Write-Host "[SUCCESS] UPLOAD SUCCESSFUL!`n" -ForegroundColor Green

    if ($response.data.document.id) {
        Write-Host "[RESULT] Document ID: $($response.data.document.id)" -ForegroundColor White
        Write-Host "[RESULT] Title: $($response.data.document.title)" -ForegroundColor White
        Write-Host "[RESULT] Category: $($response.data.document.category)" -ForegroundColor White
        Write-Host "[RESULT] Department: $($response.data.document.department)" -ForegroundColor White
        Write-Host "[RESULT] File URL: $($response.data.document.file_path)" -ForegroundColor White
        Write-Host "[RESULT] Status: $($response.data.document.processing_status)" -ForegroundColor White
        Write-Host "[RESULT] Priority: $($response.data.document.priority_score)" -ForegroundColor White
        Write-Host "[RESULT] Message: $($response.data.message)`n" -ForegroundColor White
        Write-Host "[PASSED] Document upload test PASSED!`n" -ForegroundColor Green
    } else {
        Write-Host "Response:" -ForegroundColor Cyan
        $response | ConvertTo-Json -Depth 5
        Write-Host ""
    }} catch {
    Write-Host "[FAILED] UPLOAD FAILED!`n" -ForegroundColor Red
    Write-Host "Status Code: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
    Write-Host "Error: $($_.ErrorDetails.Message)`n" -ForegroundColor Red

    # Try to parse error details
    try {
        $errorObj = $_.ErrorDetails.Message | ConvertFrom-Json
        Write-Host "Error Code: $($errorObj.error.code)" -ForegroundColor Yellow
        Write-Host "Message: $($errorObj.error.message)`n" -ForegroundColor Yellow
    } catch {}
}

# Clean up
Remove-Item $testFile -ErrorAction SilentlyContinue
Write-Host "[INFO] Cleanup complete`n" -ForegroundColor Gray
