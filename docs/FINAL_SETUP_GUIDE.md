# Final Setup Guide

## Prerequisites

- Node.js ≥ 20, npm, Git, PowerShell 5.1+
- MetaMask browser extension (for interactive demo)
- MongoDB Atlas URI in `.env` / `atlas-credentials.env`

## After every Hardhat restart

Local chain state is wiped. Always:

```powershell
npm run deploy:supplychain -w blockchain
.\scripts\sync-deployment.ps1
```

This updates:

- `backend/src/blockchain/abi/deployment.json`
- `frontend/src/abi/*`
- `.env` / `backend/.env` / `frontend/.env` contract address + chain id

## Health

```powershell
.\scripts\check-health.ps1
Invoke-RestMethod http://127.0.0.1:3000/api/v1/health/ready
```

## Stop

```powershell
.\scripts\stop-development.ps1
```

Stops only PIDs recorded under `scripts/.pids`.
