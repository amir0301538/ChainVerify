#Requires -Version 5.1
<#
.SYNOPSIS
  Stop only processes started by start-development.ps1 (PID files).
  Never kills unrelated Node apps.
#>
$ErrorActionPreference = "Continue"
$env:Path = "C:\WINDOWS\system32;C:\WINDOWS;C:\Program Files\nodejs;C:\Program Files\Git\cmd;" + $env:Path
$PidDir = Join-Path $PSScriptRoot ".pids"


if (-not (Test-Path $PidDir)) {
  Write-Host "No PID directory — nothing to stop."
  exit 0
}

$names = @("frontend", "backend", "hardhat")
foreach ($name in $names) {
  $pidFile = Join-Path $PidDir "$name.pid"
  if (-not (Test-Path $pidFile)) {
    Write-Host "No PID file for $name"
    continue
  }
  $procId = (Get-Content $pidFile -ErrorAction SilentlyContinue | Select-Object -First 1)
  if (-not $procId) {
    Remove-Item $pidFile -Force -ErrorAction SilentlyContinue
    continue
  }
  $proc = Get-Process -Id ([int]$procId) -ErrorAction SilentlyContinue
  if ($null -eq $proc) {
    Write-Host "$name PID $procId not running"
    Remove-Item $pidFile -Force -ErrorAction SilentlyContinue
    continue
  }
  Write-Host "Stopping $name PID $procId ($($proc.ProcessName))..."
  # Stop the process tree started by Start-Process (npm -> node children)
  $taskkill = Join-Path $env:SystemRoot "System32\taskkill.exe"
  if (Test-Path $taskkill) {
    & $taskkill /PID $procId /T /F 2>$null | Out-Null
  } else {
    Stop-Process -Id ([int]$procId) -Force -ErrorAction SilentlyContinue
    Get-CimInstance Win32_Process -Filter "ParentProcessId=$procId" -ErrorAction SilentlyContinue |
      ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  }
  Remove-Item $pidFile -Force -ErrorAction SilentlyContinue
}

Write-Host "Stop complete (only managed PIDs)." -ForegroundColor Green
