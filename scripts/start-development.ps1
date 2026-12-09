#Requires -Version 5.1
<#
.SYNOPSIS
  Start Hardhat node -> deploy SmokeTest -> Nest API -> Vite (Phase 1).
  Only manages processes started by this script (PID file under scripts/.pids).
#>
$ErrorActionPreference = "Stop"
$env:Path = "C:\WINDOWS\system32;C:\WINDOWS;C:\Program Files\nodejs;C:\Program Files\Git\cmd;" + $env:Path
$Root = Split-Path -Parent $PSScriptRoot
$PidDir = Join-Path $PSScriptRoot ".pids"

New-Item -ItemType Directory -Force -Path $PidDir | Out-Null
Set-Location $Root

function Test-PortListen([int]$Port) {
  try {
    $c = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
    return $null -ne $c
  } catch {
    return $false
  }
}

function Start-LoggedProcess([string]$Name, [string]$FilePath, [string[]]$ArgumentList, [string]$WorkDir) {
  $outLog = Join-Path $PidDir "$Name.out.log"
  $errLog = Join-Path $PidDir "$Name.err.log"
  $p = Start-Process -FilePath $FilePath -ArgumentList $ArgumentList -WorkingDirectory $WorkDir `
    -RedirectStandardOutput $outLog -RedirectStandardError $errLog -PassThru -WindowStyle Hidden
  Set-Content -Path (Join-Path $PidDir "$Name.pid") -Value $p.Id
  Write-Host "Started $Name (PID $($p.Id))"
  return $p
}

function Wait-Port([int]$Port, [int]$TimeoutSec = 60) {
  $deadline = (Get-Date).AddSeconds($TimeoutSec)
  while ((Get-Date) -lt $deadline) {
    if (Test-PortListen $Port) { return $true }
    Start-Sleep -Milliseconds 500
  }
  return $false
}

Write-Host "=== ChainVerify start-development ===" -ForegroundColor Cyan

# 1) Hardhat node
if (Test-PortListen 8545) {
  Write-Host "Port 8545 already listening — reusing existing Hardhat/JSON-RPC (not killed)." -ForegroundColor Yellow
} else {
  $hh = Start-LoggedProcess "hardhat" "npm.cmd" @("run", "node", "-w", "blockchain") $Root
  if (-not (Wait-Port 8545 90)) {
    throw "Hardhat node did not open port 8545. See scripts/.pids/hardhat.*.log"
  }
}

# 2) Deploy SupplyChain (and keep SmokeTest optional)
Write-Host "Deploying SupplyChain to localhost..."
npm run deploy:supplychain -w blockchain
if ($LASTEXITCODE -ne 0) { throw "SupplyChain deploy failed" }
& (Join-Path $PSScriptRoot "sync-deployment.ps1")



# 3) Nest backend
if (Test-PortListen 3000) {
  Write-Host "Port 3000 already listening — reusing existing API (not killed)." -ForegroundColor Yellow
} else {
  Start-LoggedProcess "backend" "npm.cmd" @("run", "start:dev", "-w", "backend") $Root | Out-Null
  if (-not (Wait-Port 3000 90)) {
    throw "Backend did not open port 3000. See scripts/.pids/backend.*.log"
  }
}

# 4) Vite frontend
if (Test-PortListen 5173) {
  Write-Host "Port 5173 already listening — reusing existing Vite (not killed)." -ForegroundColor Yellow
} else {
  Start-LoggedProcess "frontend" "npm.cmd" @("run", "dev", "-w", "frontend") $Root | Out-Null
  if (-not (Wait-Port 5173 90)) {
    throw "Frontend did not open port 5173. See scripts/.pids/frontend.*.log"
  }
}

Write-Host ""
Write-Host "Services:" -ForegroundColor Green
Write-Host "  Hardhat RPC : http://127.0.0.1:8545"
Write-Host "  API         : http://127.0.0.1:3000/api/v1"
Write-Host "  Swagger     : http://127.0.0.1:3000/api/docs"
Write-Host "  Frontend    : http://127.0.0.1:5173"
Write-Host "PIDs stored in $PidDir"
