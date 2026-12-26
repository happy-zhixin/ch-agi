$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
Write-Host "Starting Ch AGI Real AI Tutor at http://127.0.0.1:8788 ..." -ForegroundColor Cyan
& '.\.venv\Scripts\uvicorn.exe' server:app --host 127.0.0.1 --port 8788
