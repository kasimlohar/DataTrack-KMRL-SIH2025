# DataTrack Integration Test Plan (PowerShell)
# Tests the complete document upload and processing pipeline

$API_BASE = "http://localhost:8001"
$USER_ID = "test-user-123"

Write-Host "=== DataTrack Integration Tests ===" -ForegroundColor Cyan
Write-Host "Testing FastAPI backend at: $API_BASE"
Write-Host ""

# Test 1: Health Check
Write-Host "🔍 Test 1: Health Check" -ForegroundColor Yellow
$response = Invoke-RestMethod -Uri "$API_BASE/health" -Method GET -ContentType "application/json"
$response | ConvertTo-Json -Depth 10
Write-Host ""

# Test 2: Documents Health Check
Write-Host "🔍 Test 2: Documents Service Health Check" -ForegroundColor Yellow
$response = Invoke-RestMethod -Uri "$API_BASE/api/documents/health" -Method GET -ContentType "application/json"
$response | ConvertTo-Json -Depth 10
Write-Host ""

# Test 3: Generate Presigned Upload URL
Write-Host "🔍 Test 3: Generate Presigned Upload URL" -ForegroundColor Yellow
$body = @{
    filename = "test-safety-report.pdf"
    content_type = "application/pdf"
    file_size = 102400
    category = "SAFETY"
} | ConvertTo-Json

$presignResponse = Invoke-RestMethod -Uri "$API_BASE/api/documents/presign?user_id=$USER_ID" -Method POST -Body $body -ContentType "application/json"
$presignResponse | ConvertTo-Json -Depth 10

$DOCUMENT_ID = $presignResponse.data.document_id
$S3_KEY = $presignResponse.data.s3_key
$UPLOAD_URL = $presignResponse.data.upload_url

Write-Host "Generated Document ID: $DOCUMENT_ID" -ForegroundColor Green
Write-Host "Generated S3 Key: $S3_KEY" -ForegroundColor Green
Write-Host ""

# Test 4: Simulate Upload Complete Callback
Write-Host "🔍 Test 4: Document Upload Complete Callback" -ForegroundColor Yellow
$uploadBody = @{
    s3_key = $S3_KEY
    file_size = 102400
    etag = "test-etag-12345"
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "$API_BASE/api/documents/$DOCUMENT_ID/uploaded?user_id=$USER_ID" -Method POST -Body $uploadBody -ContentType "application/json"
$response | ConvertTo-Json -Depth 10
Write-Host ""

# Test 5: Check Document Status
Write-Host "🔍 Test 5: Check Document Processing Status" -ForegroundColor Yellow
Start-Sleep -Seconds 2  # Allow processing to start
$response = Invoke-RestMethod -Uri "$API_BASE/api/documents/$DOCUMENT_ID?user_id=$USER_ID" -Method GET -ContentType "application/json"
$response | ConvertTo-Json -Depth 10
Write-Host ""

# Test 6: Check Job Queue Status
Write-Host "🔍 Test 6: Check Job Queue Status" -ForegroundColor Yellow
$response = Invoke-RestMethod -Uri "$API_BASE/api/documents/queue/status" -Method GET -ContentType "application/json"
$response | ConvertTo-Json -Depth 10
Write-Host ""

# Test 7: Trigger Queue Processing
Write-Host "🔍 Test 7: Trigger Queue Processing (Manual)" -ForegroundColor Yellow
$response = Invoke-RestMethod -Uri "$API_BASE/api/documents/queue/process" -Method POST -ContentType "application/json"
$response | ConvertTo-Json -Depth 10
Write-Host ""

# Test 8: Send Test SSE Events
Write-Host "🔍 Test 8: Send Test SSE Events" -ForegroundColor Yellow

# Test document processed event
$response = Invoke-RestMethod -Uri "$API_BASE/api/realtime/test/document-processed?user_id=$USER_ID" -Method POST -ContentType "application/json"
$response | ConvertTo-Json -Depth 10

Start-Sleep -Seconds 1

# Test job progress event
$response = Invoke-RestMethod -Uri "$API_BASE/api/realtime/test/job-progress?user_id=$USER_ID&progress=75&stage=classification" -Method POST -ContentType "application/json"
$response | ConvertTo-Json -Depth 10

Start-Sleep -Seconds 1

# Test notification event
$response = Invoke-RestMethod -Uri "$API_BASE/api/realtime/test/notification?user_id=$USER_ID&title=Test%20Complete&message=Integration%20test%20completed&type=success" -Method POST -ContentType "application/json"
$response | ConvertTo-Json -Depth 10

Start-Sleep -Seconds 2
Write-Host ""

# Test 9: Check Document Final Status
Write-Host "🔍 Test 9: Check Final Document Status" -ForegroundColor Yellow
$response = Invoke-RestMethod -Uri "$API_BASE/api/documents/$DOCUMENT_ID?user_id=$USER_ID" -Method GET -ContentType "application/json"
$response | ConvertTo-Json -Depth 10
Write-Host ""

# Test 10: List Documents
Write-Host "🔍 Test 10: List User Documents" -ForegroundColor Yellow
$response = Invoke-RestMethod -Uri "$API_BASE/api/documents?user_id=$USER_ID&page=1&page_size=5" -Method GET -ContentType "application/json"
$response | ConvertTo-Json -Depth 10
Write-Host ""

# Test 11: Download URL Generation
Write-Host "🔍 Test 11: Generate Download URL" -ForegroundColor Yellow
$response = Invoke-RestMethod -Uri "$API_BASE/api/documents/$DOCUMENT_ID/download?user_id=$USER_ID" -Method GET -ContentType "application/json"
$response | ConvertTo-Json -Depth 10
Write-Host ""

Write-Host "=== Integration Tests Complete ===" -ForegroundColor Cyan
Write-Host ""
Write-Host "Expected Results:" -ForegroundColor Green
Write-Host "✅ All health checks should return 'healthy' status"
Write-Host "✅ Presigned upload URL should be generated"
Write-Host "✅ Document upload callback should enqueue job"
Write-Host "✅ Job queue should show pending/processing jobs"
Write-Host "✅ SSE events should be sent successfully"
Write-Host "✅ Document should eventually show PROCESSED status"
Write-Host "✅ Download URL should be generated"
Write-Host ""
Write-Host "If any tests fail, check:" -ForegroundColor Red
Write-Host "• FastAPI server is running on localhost:8001"
Write-Host "• Redis is running and accessible"
Write-Host "• Supabase database is connected"
Write-Host "• MinIO/S3 is configured properly"

# SSE Connection Test (separate)
Write-Host ""
Write-Host "🔍 SSE Connection Test (run separately):" -ForegroundColor Yellow
Write-Host "Invoke-WebRequest -Uri '$API_BASE/api/realtime/updates?client_id=$USER_ID' -Method GET -Headers @{'Accept'='text/event-stream'; 'Cache-Control'='no-cache'} -TimeoutSec 10"
