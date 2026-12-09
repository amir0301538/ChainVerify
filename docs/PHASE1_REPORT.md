# ChainVerify — Phase 1 Report

**Machine:** Windows (`DESKTOP` worker) · **Root:** `D:\ChainVerify`  
**Generated:** 2026-12-09 17:42 Asia/Karachi (UTC+5)  
**Git:** local `master` @ `e0c9e92` (no remotes; no push)

## Verdict

Phase 1 **scaffold is complete and locally verified** for frontend, Nest API, Hardhat smoke deploy, SHA-256 util, PowerShell scripts, and docs.  
**MongoDB Atlas live ping/write/read is PENDING** — credentials exist on disk, TCP to Atlas shard hosts succeeds, but TLS handshake fails (`tlsv1 alert internal error`). Treat as an Atlas Network Access + credential-alignment blocker (details below).  
**Ready for Phase 2 approval discussion:** YES for code scaffold; unblock Atlas before any Phase 2 work that requires persistence.

---

## Environment inspected

| Tool | Version / notes |
|------|-----------------|
| Node | v24.16.0 (`C:\Program Files\nodejs`) |
| npm | 11.13.0 |
| Git | 2.54.0.windows.1 |
| Pre-existing | `D:\ChainVerify\atlas-credentials.env` **preserved** (gitignored) |

---

## Checklist — verified vs pending

| # | Item | Status |
|---|------|--------|
| 1 | Inspect `D:\ChainVerify` + Node/npm/git; preserve existing files | **Verified** |
| 2 | Monorepo layout: `frontend/ backend/ blockchain/ shared/ scripts/ docs/` + root `package.json` | **Verified** |
| 3 | Vite React-TS + Tailwind + Router + Redux stubs; `npm run build -w frontend` | **Verified** |
| 4 | NestJS `/api/v1`, health, Swagger `/api/docs`, env validation stubs; build | **Verified** |
| 5 | `.env.example` for Atlas + blockchain vars (no secrets committed) | **Verified** |
| 6 | Real MongoDB ping + temp write/read | **Pending** (blocker below) |
| 7 | Hardhat `SmokeTest` compile | **Verified** |
| 8 | Local Hardhat node `127.0.0.1:8545` chainId `31337` | **Verified** |
| 9 | Real deploy — address, tx hash, receipt status | **Verified** (see evidence) |
| 10 | SHA-256 deterministic metadata util + unit tests | **Verified** (5/5 pass) |
| 11 | Crypto notes SHA-256 vs Keccak-256 vs bcrypt vs ECDSA | **Verified** (`docs/CRYPTOGRAPHY.md`) |
| 12 | MetaMask local network instructions | **Verified** (`docs/BLOCKCHAIN.md`) |
| 13 | PowerShell `setup` / `start-development` / `stop-development` / `check-health` | **Verified** |
| 14 | Docs stubs (architecture/database/blockchain/API/stack/env/dev guide) | **Verified** |
| 15 | Git init + solid `.gitignore`; no push; no secrets | **Verified** |
| 16 | Frontend HTTP 200 on `http://127.0.0.1:5173/` | **Verified** |
| 17 | API health + Swagger HTTP 200 | **Verified** |
| 18 | Stop after Phase 1 (no Phase 2 domain/auth/SupplyChain) | **Verified** |

---

## Hardhat deploy evidence (real)

From `blockchain/deployments/localhost.json` (gitignored runtime artifact):

| Field | Value |
|-------|-------|
| Contract | `SmokeTest` |
| Address | `0x5FbDB2315678afecb367f032d93F642f64180aa3` |
| Deployer | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` |
| Tx hash | `0xd4904cbe0d1f617669560da913b1bc5e27d0d83623524f5369aa95734e3483ce` |
| Receipt status | `1` (success) |
| Block | `1` |
| Chain ID | `31337` |
| Deployed at (UTC) | `2026-12-09T12:35:11.498Z` → **17:35 Asia/Karachi** |

---

## MongoDB Atlas blocker (precise — not invented success)

**Observed**

1. `atlas-credentials.env` provides `MONGODB_USERNAME`, `MONGODB_PASSWORD`, and `MONGODB_URI` (`mongodb+srv://…@blockchaincluster.lrfnfow.mongodb.net/`).
2. Windows DNS resolves SRV/TXT (`replicaSet=atlas-13rq3j-shard-0`).
3. Node default resolver often returns `querySrv ECONNREFUSED` for `_mongodb._tcp.blockchaincluster.lrfnfow.mongodb.net`. Workaround applied in backend bootstrap: `dns.setServers(['8.8.8.8','1.1.1.1'])`.
4. After DNS works: **TCP :27017 to all three shard hosts succeeds**.
5. **TLS handshake fails** with OpenSSL `tlsv1 alert internal error` (alert 80) before a successful Mongo auth/ping. Same failure in `npm run mongo:probe -w backend` and `GET /api/v1/health` mongo section.
6. URI userinfo username length (**13**) ≠ `MONGODB_USERNAME` length (**17**) — credentials file is internally inconsistent; align URI user with Atlas DB user.
7. Machine public IP observed during diagnosis: **`182.184.192.193`** (via `ifconfig.me`).

**Manual steps required**

1. Atlas → **Network Access** → Add IP Address → `182.184.192.193/32` (or temporarily `0.0.0.0/0` for lab only). Wait ~1 minute.
2. Atlas → **Database Access** → confirm user/password; ensure the **same** username/password are embedded in `MONGODB_URI`.
3. Put the corrected URI in `D:\ChainVerify\.env` (gitignored). Keep `atlas-credentials.env` in sync.
4. Re-run: `npm run mongo:probe -w backend` — expect `ok: true` with ping + write/read/delete.
5. Only then set `MONGODB_CONNECT_ON_BOOT=true` so Nest attaches Mongoose at startup.

Until then, API boots without hard-failing on Mongo (`MONGODB_CONNECT_ON_BOOT=false` default).

---

## Commands to run

```powershell
cd D:\ChainVerify
$env:Path = "C:\WINDOWS\system32;C:\WINDOWS;C:\Program Files\nodejs;C:\Program Files\Git\cmd;" + $env:Path

.\scripts\setup.ps1
.\scripts\start-development.ps1
.\scripts\check-health.ps1

# Individual checks
npm run test -w shared
npm run test -w blockchain
npm run mongo:probe -w backend
npm run build -w frontend
npm run build -w backend

.\scripts\stop-development.ps1
```

**URLs:** Frontend `http://127.0.0.1:5173/` · API `http://127.0.0.1:3000/api/v1/health` · Swagger `http://127.0.0.1:3000/api/docs` · RPC `http://127.0.0.1:8545`

---

## Key paths

| Path | Role |
|------|------|
| `D:\ChainVerify\package.json` | npm workspaces root |
| `D:\ChainVerify\frontend\` | Vite React-TS + Tailwind |
| `D:\ChainVerify\backend\src\main.ts` | Nest bootstrap, `/api/v1`, Swagger |
| `D:\ChainVerify\backend\src\health\health.controller.ts` | Health endpoint |
| `D:\ChainVerify\backend\src\scripts\mongo-probe.ts` | Real Atlas probe |
| `D:\ChainVerify\blockchain\contracts\SmokeTest.sol` | Smoke contract |
| `D:\ChainVerify\blockchain\scripts\deploy.ts` | Deploy + evidence writer |
| `D:\ChainVerify\shared\src\hash.ts` | SHA-256 metadata util |
| `D:\ChainVerify\scripts\*.ps1` | setup/start/stop/health |
| `D:\ChainVerify\docs\` | Phase 1 documentation |
| `D:\ChainVerify\.env.example` | Env template |

---

## Phase 2 readiness

| Gate | Ready? |
|------|--------|
| Repo scaffold + builds/tests for FE/BE/chain/shared | Yes |
| Local chain deploy evidence | Yes |
| Operator scripts + docs | Yes |
| Atlas persistence verified | **No — unblock Network Access + URI/user alignment first** |

**Recommendation:** Approve Phase 1 scaffold; require Atlas green (`mongo:probe` ok) before Phase 2 domain models / auth persistence.
