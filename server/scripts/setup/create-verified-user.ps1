# Create Test User Directly in Supabase (Bypass Email Verification)
# This uses Supabase Admin API to create an email-verified user

Write-Host "`n=============================================================" -ForegroundColor Cyan
Write-Host "  Creating Test User (Email Pre-Verified)" -ForegroundColor Cyan
Write-Host "=============================================================`n" -ForegroundColor Cyan

$baseUrl = "http://localhost:8000"

# Load environment variables
$envFile = Get-Content ".env" -ErrorAction SilentlyContinue
$supabaseUrl = ($envFile | Select-String "SUPABASE_URL=(.+)").Matches.Groups[1].Value
$supabaseKey = ($envFile | Select-String "SUPABASE_SERVICE_ROLE_KEY=(.+)").Matches.Groups[1].Value

if (-not $supabaseUrl -or -not $supabaseKey) {
    Write-Host "ERROR: Could not load Supabase credentials from .env file" -ForegroundColor Red
    exit 1
}

Write-Host "Supabase URL: $supabaseUrl" -ForegroundColor Gray

# Test user credentials
$testEmail = "test.user@kmrl.com"
$testPassword = "TestPass123!"
$testName = "Test User"
$testRole = "ENGINEER"
$testDept = "ENGINEERING"

Write-Host "`nCreating user with Supabase Admin API..." -ForegroundColor Yellow
Write-Host "Email: $testEmail" -ForegroundColor Gray
Write-Host "Password: $testPassword" -ForegroundColor Gray

# Create user with Supabase Admin API (email_confirm: true bypasses verification)
$createUserBody = @{
    email = $testEmail
    password = $testPassword
    email_confirm = $true  # This bypasses email verification!
    user_metadata = @{
        name = $testName
        role = $testRole
        department = $testDept
    }
} | ConvertTo-Json

$headers = @{
    "apikey" = $supabaseKey
    "Authorization" = "Bearer $supabaseKey"
    "Content-Type" = "application/json"
}

try {
    # Create auth user
    $authResponse = Invoke-RestMethod -Uri "$supabaseUrl/auth/v1/admin/users" `
        -Method Post `
        -Headers $headers `
        -Body $createUserBody `
        -ErrorAction Stop

    Write-Host "`nAuth user created successfully!" -ForegroundColor Green
    Write-Host "User ID: $($authResponse.id)" -ForegroundColor Cyan

    # Now create user profile in database
    $userProfileBody = @{
        id = $authResponse.id
        email = $testEmail
        name = $testName
        role = $testRole
        department = $testDept
    } | ConvertTo-Json

    $dbResponse = Invoke-RestMethod -Uri "$supabaseUrl/rest/v1/user" `
        -Method Post `
        -Headers $headers `
        -Body $userProfileBody `
        -ErrorAction Stop

    Write-Host "User profile created in database!" -ForegroundColor Green

} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    if ($statusCode -eq 422) {
        Write-Host "`nUser already exists. Attempting to login..." -ForegroundColor Yellow
    } else {
        Write-Host "`nERROR creating user: $($_.ErrorDetails.Message)" -ForegroundColor Red
    }
}

# Now login to get token
Write-Host "`nAttempting login to get JWT token..." -ForegroundColor Yellow

$loginBody = @{
    email = $testEmail
    password = $testPassword
} | ConvertTo-Json

try {
    $response = Invoke-RestMethod -Uri "$baseUrl/api/auth/login" `
        -Method Post `
        -Body $loginBody `
        -ContentType "application/json" `
        -ErrorAction Stop

    Write-Host "`nLOGIN SUCCESS!" -ForegroundColor Green

    $global:TEST_TOKEN = $response.data.token
    $global:TEST_USER_ID = $response.data.user.id
    $global:TEST_USER_EMAIL = $response.data.user.email

    Write-Host "`n=============================================================" -ForegroundColor Cyan
    Write-Host "  JWT TOKEN OBTAINED" -ForegroundColor Cyan
    Write-Host "=============================================================`n" -ForegroundColor Cyan

    Write-Host "User Details:" -ForegroundColor Cyan
    Write-Host "  ID: $global:TEST_USER_ID" -ForegroundColor White
    Write-Host "  Email: $global:TEST_USER_EMAIL" -ForegroundColor White
    Write-Host "  Name: $($response.data.user.name)" -ForegroundColor White
    Write-Host "  Role: $($response.data.user.role)" -ForegroundColor White
    Write-Host "  Department: $($response.data.user.department)" -ForegroundColor White

    Write-Host "`nToken (first 60 chars): $($global:TEST_TOKEN.Substring(0,60))..." -ForegroundColor Yellow
    Write-Host "Token Length: $($global:TEST_TOKEN.Length) characters" -ForegroundColor Gray

    # Save to file
    $tokenData = @{
        token = $global:TEST_TOKEN
        userId = $global:TEST_USER_ID
        email = $global:TEST_USER_EMAIL
        password = $testPassword
        created = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
    } | ConvertTo-Json

    $tokenData | Out-File -FilePath ".\test-token.json" -Encoding UTF8
    Write-Host "`nCredentials saved to: .\test-token.json" -ForegroundColor Gray

    Write-Host "`n=============================================================" -ForegroundColor Green
    Write-Host "  READY FOR AUTHENTICATED TESTING!" -ForegroundColor Green
    Write-Host "=============================================================`n" -ForegroundColor Green

    Write-Host "Use these variables in your tests:" -ForegroundColor Yellow
    Write-Host "  `$global:TEST_TOKEN" -ForegroundColor White
    Write-Host "  `$global:TEST_USER_ID" -ForegroundColor White
    Write-Host "  `$global:TEST_USER_EMAIL" -ForegroundColor White

    Write-Host "`nFor future logins, use:" -ForegroundColor Cyan
    Write-Host "  Email: $testEmail" -ForegroundColor White
    Write-Host "  Password: $testPassword" -ForegroundColor White

} catch {
    Write-Host "`nLOGIN FAILED!" -ForegroundColor Red
    Write-Host "Error: $($_.ErrorDetails.Message)" -ForegroundColor Red
    Write-Host "`nPlease verify the user was created in Supabase Auth" -ForegroundColor Yellow
    exit 1
}
