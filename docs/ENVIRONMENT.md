# Environment (Phase 1)

## Required tooling

- Node.js ≥ 20 (verified on this machine during Phase 1)
- npm (workspaces)
- Git (local only; no push in Phase 1)
- PowerShell 5.1+

## Env files

Copy `.env.example` → `.env` at repo root (and optionally `backend/.env`).

| Variable | Purpose |
|----------|---------|
| `MONGODB_URI` | Atlas SRV connection string |
| `MONGODB_DATABASE` | DB name (default `chainverify`) |
| `JWT_SECRET` | Placeholder for Phase 2 auth |
| `BLOCKCHAIN_RPC_URL` | `http://127.0.0.1:8545` |
| `BLOCKCHAIN_CHAIN_ID` | `31337` |
| `CORS_ORIGINS` | e.g. `http://localhost:5173` |
| `PORT` | Backend port (default 3000) |

`atlas-credentials.env` at the repo root (if present) is gitignored and may be loaded by the backend bootstrap / mongo probe.

## Ports

5173 frontend · 3000 backend · 8545 Hardhat
