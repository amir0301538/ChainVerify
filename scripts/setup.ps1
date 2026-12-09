#Requires -Version 5.1
<#
.SYNOPSIS
  Install ChainVerify workspace dependencies (Phase 1).
#>
$ErrorActionPreference = "Stop"
$env:Path = "C:\WINDOWS\system32;C:\WINDOWS;C:\Program Files\nodejs;C:\Program Files\Git\cmd;" + $env:Path
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root


Write-Host "=== ChainVerify setup ===" -ForegroundColor Cyan
Write-Host "Root: $Root"
Write-Host "Node: $(node -v)  npm: $(npm -v)"

if (-not (Test-Path (Join-Path $Root ".env")) -and (Test-Path (Join-Path $Root ".env.example"))) {
  Copy-Item (Join-Path $Root ".env.example") (Join-Path $Root ".env")
  Write-Host "Created .env from .env.example (fill MongoDB credentials before live DB checks)." -ForegroundColor Yellow
}

if (-not (Test-Path (Join-Path $Root "backend\.env")) -and (Test-Path (Join-Path $Root "backend\.env.example"))) {
  Copy-Item (Join-Path $Root "backend\.env.example") (Join-Path $Root "backend\.env")
}

Write-Host "Installing npm workspaces..."
npm install

Write-Host "Building shared package..."
npm run build -w shared

Write-Host "Compiling Hardhat contracts..."
npm run compile -w blockchain

Write-Host "Building backend..."
npm run build -w backend

Write-Host "Building frontend..."
npm run build -w frontend

Write-Host "=== Setup complete ===" -ForegroundColor Green
