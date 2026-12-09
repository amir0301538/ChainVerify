# Final Setup Guide (Release)

Verified against the Phase 5 acceptance run on **2026-12-09 (Asia/Karachi, UTC+5)**.

## 1. Prerequisites

- Windows with PowerShell 5.1+ (project scripts are `.ps1`)
- **Node.js ≥ 20** (acceptance machine: Node `v24.16.0`, npm `11.13.0`)
- Git
- MetaMask browser extension (for interactive demo only)
- MongoDB Atlas cluster reachable from your IP

## 2. Clone / open project

Work only in `D:\ChainVerify`. Do not push secrets to GitHub.

Ensure PATH includes System32, Node, and Git when using PowerShell:

```powershell
$env:Path = "C:\WINDOWS\system32;C:\WINDOWS;C:\Program Files\nodejs;C:\Program Files\Git\cmd;" + $env:Path
cd D:\ChainVerify
```

## 3. Install dependencies

```powershell
npm install
```

## 4. Environment variables

Copy templates (never commit real `.env`):

| Template | Copy to |
|----------|---------|
| `.env.example` | `.env` |
| `backend/.env.example` | `backend/.env` |
| `frontend/.env.example` | `frontend/.env` |

Optional Atlas helper file: `atlas-credentials.env` (**gitignored**).

Important variables:

| Variable | Purpose |
|----------|---------|
| `MONGODB_URI` | Atlas SRV connection string |
| `MONGODB_DATABASE` | `chainverify` |
| `JWT_SECRET` | Long random string |
| `JWT_EXPIRES_IN` | Prefer `1h` |
| `BLOCKCHAIN_RPC_URL` | `http://127.0.0.1:8545` |
| `BLOCKCHAIN_CHAIN_ID` | `31337` |
| `BLOCKCHAIN_CONTRACT_ADDRESS` | Set by deploy + `sync-deployment.ps1` |
| `CORS_ORIGINS` / `FRONTEND_URL` | `http://127.0.0.1:5173` or `http://localhost:5173` |
| `ADMIN_PASSWORD` / `DEMO_PASSWORD` | Local only; never commit |

## 5. Start Hardhat local node

```powershell
npm run node -w blockchain
```

Leave this terminal open. RPC: `http://127.0.0.1:8545`, chain ID `31337`.

## 6. Deploy SupplyChain and sync

New terminal:

```powershell
npm run deploy:supplychain -w blockchain
.\scripts\sync-deployment.ps1
```

This updates:

- `backend/src/blockchain/abi/deployment.json`
- `frontend/src/abi/deployment.json` (+ ABI)
- Contract address in env files when the sync script runs

Confirm all three match: backend file, frontend file, `GET /api/v1/health/blockchain`.

## 7. Seed administrator

```powershell
npm run seed:admin -w backend
```

Default local email (if unset): `admin@chainverify.local`. Password comes from `ADMIN_PASSWORD` or the local default in the script—**change it** for any shared machine. Password is bcrypt-hashed; scripts do not print it.

Optional PENDING demo users:

```powershell
npm run seed:demo -w backend
```

## 8. Start backend

```powershell
npm run start:dev -w backend
```

Swagger: `http://127.0.0.1:3000/api/docs`

## 9. Start frontend

```powershell
npm run dev -w frontend
```

App: `http://127.0.0.1:5173`

Convenience wrappers: `.\scripts\start-development.ps1`, `npm run health`, `.\scripts\stop-development.ps1`.

## 10. MetaMask local network

| Setting | Value |
|---------|-------|
| Network name | ChainVerify Local |
| RPC URL | `http://127.0.0.1:8545` |
| Chain ID | `31337` |
| Currency | ETH |

Import **only** Hardhat console private keys for local ETH. See `METAMASK_SETUP.md`.

## 11. Health checks

```powershell
.\scripts\check-health.ps1
Invoke-RestMethod http://127.0.0.1:3000/api/v1/health/ready
```

Expect `ready: true`, Mongo ping `ok`, blockchain `ok` with matching `contractAddress`.

## 12. Stop safely

```powershell
.\scripts\stop-development.ps1
```

Then stop the Hardhat node terminal (Ctrl+C). Stop only tracked PIDs under `scripts/.pids` via the stop script.

## 13. After every Hardhat restart

In-memory chain state is **lost**. Always:

1. Redeploy SupplyChain  
2. Run `.\scripts\sync-deployment.ps1`  
3. Re-authorize participants on the new contract  
4. Re-register products if you need on-chain demos again  

Do not assume an old contract address still works.

## 14. Release checklist (commands)

```powershell
npm run test -w blockchain    # expect 17 passing
npm run test -w shared        # expect 9 pass
npm run test -w backend       # expect 7 passed
npm run test -w frontend      # expect 2 passed
npm run test:e2e -w frontend  # expect 5 passed
npm run build -w backend
npm run build -w frontend
```

See `PROJECT_SUBMISSION_CHECKLIST.md` for the full packaging checklist.
