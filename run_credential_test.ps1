# DataTrack credential testing script (safe for source control)
Set-Location "$PSScriptRoot"

Write-Host "Testing DataTrack credentials using backend/.env (auto-loaded by script)..." -ForegroundColor Cyan
python tests/test_credentials_audit.py
