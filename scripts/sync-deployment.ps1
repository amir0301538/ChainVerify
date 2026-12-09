#Requires -Version 5.1
$ErrorActionPreference = "Stop"
$env:Path = "C:\WINDOWS\system32;C:\WINDOWS;C:\Program Files\nodejs;C:\Program Files\Git\cmd;" + $env:Path
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

$src = Join-Path $Root "backend\src\blockchain\abi\deployment.json"
$abi = Join-Path $Root "backend\src\blockchain\abi\SupplyChain.json"
if (-not (Test-Path $src)) { throw "Missing $src — run npm run deploy:supplychain -w blockchain first" }

$dep = Get-Content $src -Raw | ConvertFrom-Json
Write-Host "Syncing contract $($dep.address) chainId $($dep.chainId)"

Copy-Item $src (Join-Path $Root "frontend\src\abi\deployment.json") -Force
Copy-Item $abi (Join-Path $Root "frontend\src\abi\SupplyChain.json") -Force

function Set-EnvKey([string]$path, [string]$key, [string]$value) {
  if (-not (Test-Path $path)) { return }
  $lines = Get-Content $path
  $found = $false
  $out = foreach ($line in $lines) {
    if ($line -match "^$key=") {
      $found = $true
      "$key=$value"
    } else { $line }
  }
  if (-not $found) { $out += "$key=$value" }
  Set-Content -Path $path -Value $out -Encoding utf8
}

Set-EnvKey (Join-Path $Root ".env") "BLOCKCHAIN_CONTRACT_ADDRESS" $dep.address
Set-EnvKey (Join-Path $Root ".env") "BLOCKCHAIN_DEPLOYMENT_BLOCK" "$($dep.deploymentBlock)"
Set-EnvKey (Join-Path $Root ".env") "BLOCKCHAIN_ADMIN_ADDRESS" $dep.deployer
Set-EnvKey (Join-Path $Root ".env") "BLOCKCHAIN_CHAIN_ID" "$($dep.chainId)"
Copy-Item (Join-Path $Root ".env") (Join-Path $Root "backend\.env") -Force

$feEnv = Join-Path $Root "frontend\.env"
if (-not (Test-Path $feEnv)) {
  Copy-Item (Join-Path $Root "frontend\.env.example") $feEnv -Force
}
Set-EnvKey $feEnv "VITE_CONTRACT_ADDRESS" $dep.address
Set-EnvKey $feEnv "VITE_CHAIN_ID" "$($dep.chainId)"

Write-Host "Synced backend/.env, frontend/.env and frontend ABI copies."
