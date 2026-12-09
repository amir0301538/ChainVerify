#Requires -Version 5.1
<#
.SYNOPSIS
  Phase 1 health checks for ports, API, and optional deployment artifact.
#>
$ErrorActionPreference = "Continue"
$env:Path = "C:\WINDOWS\system32;C:\WINDOWS;C:\Program Files\nodejs;C:\Program Files\Git\cmd;" + $env:Path
$Root = Split-Path -Parent $PSScriptRoot


function Test-PortListen([int]$Port) {
  try {
    $c = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
    return $null -ne $c
  } catch { return $false }
}

Write-Host "=== ChainVerify health ===" -ForegroundColor Cyan

$ports = @(
  @{ Name = "Hardhat"; Port = 8545 },
  @{ Name = "Backend"; Port = 3000 },
  @{ Name = "Frontend"; Port = 5173 }
)

foreach ($p in $ports) {
  $ok = Test-PortListen $p.Port
  $status = if ($ok) { "LISTEN" } else { "DOWN" }
  Write-Host ("{0,-10} :{1}  {2}" -f $p.Name, $p.Port, $status)
}

$deployFile = Join-Path $Root "blockchain\deployments\localhost.json"
if (Test-Path $deployFile) {
  Write-Host "Deploy artifact: $deployFile"
  Get-Content $deployFile | Write-Host
} else {
  Write-Host "Deploy artifact: MISSING (run start-development or deploy:local)"
}

try {
  $health = Invoke-RestMethod -Uri "http://127.0.0.1:3000/api/v1/health" -TimeoutSec 20

  Write-Host "API health:" ($health | ConvertTo-Json -Compress)
} catch {
  Write-Host "API health: UNREACHABLE — $($_.Exception.Message)" -ForegroundColor Yellow
}

try {
  $root = Invoke-RestMethod -Uri "http://127.0.0.1:3000/api/v1" -TimeoutSec 5
  Write-Host "API root:" ($root | ConvertTo-Json -Compress)
} catch {
  Write-Host "API root: UNREACHABLE"
}

Write-Host "Swagger expected at http://127.0.0.1:3000/api/docs"
Write-Host "=== done ==="
