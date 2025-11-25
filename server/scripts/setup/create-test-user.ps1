# Create Test User and Get JWT Token
# Smart India Hackathon 2025 - DataTrack

Write-Host "`n=============================================================" -ForegroundColor Cyan
Write-Host "  Creating Test User and Getting JWT Token" -ForegroundColor Cyan
Write-Host "=============================================================`n" -ForegroundColor Cyan

$baseUrl = "http://localhost:8000"

# Test user details
$testUser = @{
    email = "demo@kmrl.com"
    password = "Demo123456!"
    name = "Demo User"
    department = "ENGINEERING"
    role = "ENGINEER"
}

Write-Host "Attempting to register new user..." -ForegroundColor Yellow
Write-Host "Email: $($testUser.email)" -ForegroundColor Gray
Write-Host "Role: $($testUser.role)" -ForegroundColor Gray
Write-Host "Department: $($testUser.department)`n" -ForegroundColor Gray

try {
    # Try to register
    $registerBody = $testUser | ConvertTo-Json
    $response = Invoke-RestMethod -Uri "$baseUrl/api/auth/register" `
        -Method Post `
        -Body $registerBody `
        -ContentType "application/json" `
        -ErrorAction Stop

    Write-Host "SUCCESS! User registered successfully!" -ForegroundColor Green
    Write-Host "`nUser Details:" -ForegroundColor Cyan
    Write-Host "  ID: $($response.data.user.id)" -ForegroundColor White
    Write-Host "  Email: $($response.data.user.email)" -ForegroundColor White
    Write-Host "  Name: $($response.data.user.name)" -ForegroundColor White
    Write-Host "  Role: $($response.data.user.role)" -ForegroundColor White
    Write-Host "  Department: $($response.data.user.department)" -ForegroundColor White

    $token = $response.data.token
    $userId = $response.data.user.id

} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    $errorBody = $_.ErrorDetails.Message | ConvertFrom-Json

    if ($statusCode -eq 400 -or $statusCode -eq 409) {
        Write-Host "User already exists. Attempting login..." -ForegroundColor Yellow

        # Try to login instead
        $loginBody = @{
            email = $testUser.email
            password = $testUser.password
        } | ConvertTo-Json

        try {
            $response = Invoke-RestMethod -Uri "$baseUrl/api/auth/login" `
                -Method Post `
                -Body $loginBody `
                -ContentType "application/json" `
                -ErrorAction Stop

            Write-Host "SUCCESS! Logged in successfully!" -ForegroundColor Green
            Write-Host "`nUser Details:" -ForegroundColor Cyan
            Write-Host "  ID: $($response.data.user.id)" -ForegroundColor White
            Write-Host "  Email: $($response.data.user.email)" -ForegroundColor White
            Write-Host "  Name: $($response.data.user.name)" -ForegroundColor White
            Write-Host "  Role: $($response.data.user.role)" -ForegroundColor White
            Write-Host "  Department: $($response.data.user.department)" -ForegroundColor White

            $token = $response.data.token
            $userId = $response.data.user.id

        } catch {
            Write-Host "`nERROR: Login failed!" -ForegroundColor Red
            Write-Host "Error: $($_.ErrorDetails.Message)" -ForegroundColor Red
            Write-Host "`nTrying to create a different user..." -ForegroundColor Yellow

            # Create a unique user with timestamp
            $timestamp = [int][double]::Parse((Get-Date -UFormat %s))
            $testUser.email = "testuser$timestamp@kmrl.com"

            Write-Host "New email: $($testUser.email)" -ForegroundColor Gray

            $registerBody = $testUser | ConvertTo-Json
            $response = Invoke-RestMethod -Uri "$baseUrl/api/auth/register" `
                -Method Post `
                -Body $registerBody `
                -ContentType "application/json"

            Write-Host "SUCCESS! New user created!" -ForegroundColor Green
            Write-Host "`nUser Details:" -ForegroundColor Cyan
            Write-Host "  ID: $($response.data.user.id)" -ForegroundColor White
            Write-Host "  Email: $($response.data.user.email)" -ForegroundColor White

            $token = $response.data.token
            $userId = $response.data.user.id
        }
    } else {
        Write-Host "`nERROR: Registration failed!" -ForegroundColor Red
        Write-Host "Status: $statusCode" -ForegroundColor Red
        Write-Host "Error: $errorBody" -ForegroundColor Red
        exit 1
    }
}

Write-Host "`n=============================================================" -ForegroundColor Cyan
Write-Host "                 JWT TOKEN OBTAINED" -ForegroundColor Cyan
Write-Host "=============================================================`n" -ForegroundColor Cyan

Write-Host "Token (first 50 chars): $($token.Substring(0, [Math]::Min(50, $token.Length)))..." -ForegroundColor Yellow
Write-Host "Token Length: $($token.Length) characters" -ForegroundColor Gray

# Save to global variables
$global:TEST_TOKEN = $token
$global:TEST_USER_ID = $userId
$global:TEST_USER_EMAIL = $testUser.email

Write-Host "`nToken saved to variables:" -ForegroundColor Cyan
Write-Host "  `$global:TEST_TOKEN" -ForegroundColor White
Write-Host "  `$global:TEST_USER_ID" -ForegroundColor White
Write-Host "  `$global:TEST_USER_EMAIL" -ForegroundColor White

# Also save to file for reuse
$tokenData = @{
    token = $token
    userId = $userId
    email = $testUser.email
    created = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
} | ConvertTo-Json

$tokenData | Out-File -FilePath ".\test-token.json" -Encoding UTF8
Write-Host "`nToken also saved to: .\test-token.json" -ForegroundColor Gray

Write-Host "`n=============================================================" -ForegroundColor Cyan
Write-Host "  READY FOR AUTHENTICATED TESTING" -ForegroundColor Cyan
Write-Host "=============================================================`n" -ForegroundColor Cyan

Write-Host "You can now use the token for authenticated requests:" -ForegroundColor Yellow
Write-Host @"

Example: Upload a document
---------------------------
`$headers = @{ Authorization = "Bearer `$global:TEST_TOKEN" }
Invoke-RestMethod -Uri "http://localhost:8000/api/documents" -Headers `$headers

Example: Search documents
-------------------------
`$headers = @{ Authorization = "Bearer `$global:TEST_TOKEN" }
Invoke-RestMethod -Uri "http://localhost:8000/api/search?q=test" -Headers `$headers

"@ -ForegroundColor Gray

# Return token for use in scripts
return @{
    token = $token
    userId = $userId
    email = $testUser.email
}
