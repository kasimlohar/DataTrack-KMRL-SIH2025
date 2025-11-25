#!/usr/bin/env pwsh
# Quick test script for Document AI processor

Write-Host "`n🧪 Testing Document AI Processor Setup..." -ForegroundColor Cyan
Write-Host "=" * 80

# Check environment variables
Write-Host "`n📋 Checking configuration..." -ForegroundColor Yellow

$processorId = $env:GOOGLE_DOCUMENT_AI_PROCESSOR_ID
if ([string]::IsNullOrEmpty($processorId)) {
    # Try to read from .env file
    $envFile = Get-Content ".env" -ErrorAction SilentlyContinue
    $processorLine = $envFile | Where-Object { $_ -match "GOOGLE_DOCUMENT_AI_PROCESSOR_ID=" }
    if ($processorLine -match "GOOGLE_DOCUMENT_AI_PROCESSOR_ID=(.+)") {
        $processorId = $matches[1].Trim()
    }
}

if ([string]::IsNullOrEmpty($processorId)) {
    Write-Host "❌ GOOGLE_DOCUMENT_AI_PROCESSOR_ID not set" -ForegroundColor Red
    Write-Host "`n📝 Please add your processor ID to .env file:" -ForegroundColor Yellow
    Write-Host "   GOOGLE_DOCUMENT_AI_PROCESSOR_ID=your-processor-id-here"
    Write-Host "`n🔗 Get it from:" -ForegroundColor Yellow
    Write-Host "   https://console.cloud.google.com/ai/document-ai/processors?project=aiagent-465805"
    exit 1
} else {
    Write-Host "✅ Processor ID configured: $processorId" -ForegroundColor Green
}

# Run OCR tests
Write-Host "`n🚀 Running OCR tests with Document AI..." -ForegroundColor Cyan
Write-Host "-" * 80

npx tsx scripts/test-enhanced-ocr.ts 2>&1 | Select-String -Pattern "Document AI|Processor|extracted|TEST SUMMARY|Success Rate|Passed" -Context 0,1

Write-Host "`n" + "=" * 80
Write-Host "✨ Document AI test complete!" -ForegroundColor Green
