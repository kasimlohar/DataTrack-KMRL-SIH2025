Write-Host "DataTrack Pipeline Test - Simple Version" -ForegroundColor Green

$base = "http://localhost:8001"

Write-Host "1. Health Check" -ForegroundColor Cyan
$health = Invoke-RestMethod -Uri "$base/health"
Write-Host "Backend Status: $($health.data.status)" -ForegroundColor White

Write-Host "`n2. Classification Test" -ForegroundColor Cyan
$body = '{"text": "Safety inspection report for metro operations", "document_id": "test-123"}'
$result = Invoke-RestMethod -Uri "$base/api/v1/classify" -Method POST -Body $body -ContentType "application/json"
Write-Host "Category: $($result.data.category)" -ForegroundColor White
Write-Host "Confidence: $($result.data.confidence)" -ForegroundColor White

Write-Host "`n3. Extraction Test" -ForegroundColor Cyan
$body = '{"text": "Date: 2025-01-23, Department: Safety, Inspector: John Doe", "document_id": "test-456"}'
$result = Invoke-RestMethod -Uri "$base/api/v1/extract" -Method POST -Body $body -ContentType "application/json"
Write-Host "Entities found: $($result.data.entities.Count)" -ForegroundColor White

Write-Host "`n4. Priority Test" -ForegroundColor Cyan
$body = '{"text": "URGENT: Critical safety issue requires immediate attention", "document_id": "test-789"}'
$result = Invoke-RestMethod -Uri "$base/api/v1/priority" -Method POST -Body $body -ContentType "application/json"
Write-Host "Priority Score: $($result.data.priority_score)" -ForegroundColor White

Write-Host "`nAll tests completed!" -ForegroundColor Green
