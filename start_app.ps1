<#
.SYNOPSIS
    1-Click Launcher for the Student Learning Progress Over Time (Repeated Measures ANOVA) app.
.DESCRIPTION
    Starts the pure-Python FastAPI backend on http://127.0.0.1:8000 and the
    Next.js production frontend on http://localhost:3000 from the repository root.
#>

$ErrorActionPreference = "Stop"
$RootDir = $PSScriptRoot
$BackendDir = Join-Path $RootDir "backend"
$FrontendDir = Join-Path $RootDir "frontend"

Write-Host ""
Write-Host "==============================================================" -ForegroundColor Cyan
Write-Host "  Student Learning Progress — Repeated Measures ANOVA App" -ForegroundColor Cyan
Write-Host "==============================================================" -ForegroundColor Cyan

# Ensure frontend dependencies and production build exist
if (-not (Test-Path (Join-Path $FrontendDir "node_modules"))) {
    Write-Host "[1/3] Installing frontend dependencies (npm ci)..." -ForegroundColor Yellow
    Push-Location $FrontendDir
    npm ci
    Pop-Location
}

if (-not (Test-Path (Join-Path $FrontendDir ".next\BUILD_ID"))) {
    Write-Host "[2/3] Building Next.js frontend (npm run build)..." -ForegroundColor Yellow
    Push-Location $FrontendDir
    npm run build
    Pop-Location
}

Write-Host "[3/3] Starting FastAPI Backend (:8000) and Next.js Frontend (:3000)..." -ForegroundColor Green

$BackendCmd = "Set-Location '$BackendDir'; python -m uvicorn main:app --host 127.0.0.1 --port 8000"
$FrontendCmd = "Set-Location '$FrontendDir'; npm run start -- -p 3000"

Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$Host.UI.RawUI.WindowTitle = 'RM-ANOVA Backend (:8000)'; $BackendCmd"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$Host.UI.RawUI.WindowTitle = 'RM-ANOVA Frontend (:3000)'; $FrontendCmd"

Write-Host ""
Write-Host "Servers launched in dedicated terminal windows:" -ForegroundColor Green
Write-Host "  Dashboard UI : http://localhost:3000" -ForegroundColor White
Write-Host "  Swagger Docs : http://localhost:8000/docs" -ForegroundColor White
Write-Host "  API Health   : http://localhost:8000/api/health" -ForegroundColor White
Write-Host ""
Write-Host "Close the two server windows when finished." -ForegroundColor DarkGray
