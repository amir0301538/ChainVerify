# Architecture (Phase 1)

## Current shape

Monorepo under `D:\ChainVerify`:

- `frontend/` — Vite React TypeScript SPA (shell only)
- `backend/` — NestJS HTTP API (`/api/v1`) + Swagger (`/api/docs`)
- `blockchain/` — Hardhat local network + `SmokeTest` contract
- `shared/` — deterministic SHA-256 metadata hashing
- `scripts/` — PowerShell setup / start / stop / health

```
Browser (5173) → Nest API (3000) → MongoDB Atlas (when configured)
                      ↓
              Hardhat JSON-RPC (8545)
```

## Future phases (not implemented)

- Phase 2+: auth/RBAC, product/shipment domain, full SupplyChain Solidity, MetaMask signing UX, dashboards, audits.

## Design rules

- Single backend process (no microservices).
- Local chainId `31337` for development.
- Secrets only via `.env` / Atlas credential files (gitignored).
