$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

$nodeDir = "C:\Program Files\nodejs"
if ((Test-Path $nodeDir) -and ($env:PATH -notlike "*$nodeDir*")) {
    $env:PATH = "$nodeDir;$env:PATH"
}

Write-Host "Starting Online News Portal Backend (port 5000) and Frontend (port 3000)..." -ForegroundColor Cyan

Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$env:PATH = '$nodeDir;' + `$env:PATH; Set-Location '$PSScriptRoot\backend'; npm run dev"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$env:PATH = '$nodeDir;' + `$env:PATH; Set-Location '$PSScriptRoot\frontend'; npm run dev"
