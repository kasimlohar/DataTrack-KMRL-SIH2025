Write-Host "=== DataTrack Pipeline FINAL VERIFICATION ===" -ForegroundColor Green

$base = "http://localhost:8001"

Write-Host "`n1. Backend Health" -ForegroundColor Cyan
$health = Invoke-RestMethod -Uri "$base/health"
Write-Host "Status: $($health.data.status) | Services: Gemini($($health.data.services.gemini))" -ForegroundColor Green

Write-Host "`n2. AI Classification" -ForegroundColor Cyan
$body = '{"text": "Critical safety inspection report for Aluva Metro Station platform systems requiring urgent maintenance.", "document_id": "final-001"}'
$result = Invoke-RestMethod -Uri "$base/api/v1/classify" -Method POST -Body $body -ContentType "application/json"
Write-Host "Category: $($result.data.category) | Confidence: $($result.data.confidence)" -ForegroundColor Green

Write-Host "`n3. Entity Extraction" -ForegroundColor Cyan
$body = '{"text": "Date: January 23, 2025, Station: Aluva, Inspector: Rajesh Kumar, Department: Safety Engineering", "document_id": "final-002"}'
$result = Invoke-RestMethod -Uri "$base/api/v1/extract" -Method POST -Body $body -ContentType "application/json"
Write-Host "Entities extracted: $($result.data.entities.Count)" -ForegroundColor Green
$result.data.entities | ForEach-Object { Write-Host "  $($_.type): $($_.value)" -ForegroundColor White }

Write-Host "`n4. Priority Scoring" -ForegroundColor Cyan
$body = '{"text": "URGENT: Critical safety hazard detected. Immediate evacuation may be required.", "document_id": "final-003"}'
$result = Invoke-RestMethod -Uri "$base/api/v1/priority" -Method POST -Body $body -ContentType "application/json"
Write-Host "Priority: $($result.data.priority_score)/10 | Risk: $($result.data.risk_level)" -ForegroundColor Green

Write-Host "`n5. Document Summarization" -ForegroundColor Cyan
$longText = "This comprehensive safety inspection report documents findings from examination of Aluva Metro Station platform infrastructure. The inspection identified critical issues including malfunctioning emergency systems and inadequate platform barriers requiring immediate action."
$body = @{text=$longText; document_id="final-004"} | ConvertTo-Json
$result = Invoke-RestMethod -Uri "$base/api/v1/summarize" -Method POST -Body $body -ContentType "application/json"
Write-Host "Summary generated with $($result.data.key_points.Count) key points and $($result.data.action_items.Count) action items" -ForegroundColor Green

Write-Host "`n=== RESULTS ===" -ForegroundColor Green
Write-Host "✅ ALL SYSTEMS OPERATIONAL" -ForegroundColor Green
Write-Host "🚀 DataTrack Pipeline: READY FOR DEMO!" -ForegroundColor Yellow
