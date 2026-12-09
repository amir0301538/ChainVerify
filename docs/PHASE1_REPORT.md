# ChainVerify — Phase 1 Report

**Machine:** Windows (`DESKTOP` worker) · **Root:** `D:\ChainVerify`  
**Updated:** 2026-12-09 19:18 Asia/Karachi (UTC+5)  
**Git:** local `master` (no remotes; no push)

## Verdict

Phase 1 is **complete**. Scaffold, local chain deploy, SHA-256 util, scripts, docs, and **real MongoDB Atlas ping + temp write/read** are verified.  
**Ready for Phase 2 approval:** **YES**.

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
| 6 | Real MongoDB ping + temp write/read | **Verified** |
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

**Pending:** none for Phase 1 scope.

---

## Hardhat deploy evidence (real)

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

## MongoDB Atlas — verified (recheck)

After Network Access allowlist update and syncing `.env` from `atlas-credentials.env`:

```json
{
  "ok": true,
  "ping": { "ok": 1 },
  "dbName": "chainverify",
  "readBack": true,
  "deleted": true
}
```

- Command: `npm run mongo:probe -w backend`
- Health: `GET /api/v1/health` → `mongo.ping: "ok"` (2026-12-09 **19:18 Asia/Karachi**)
- Cluster host: `blockchaincluster.lrfnfow.mongodb.net`
- Public IP at recheck: `119.157.90.227` (earlier diagnosis used `182.184.192.193` when TLS was blocked)
- Nest still defaults to `MONGODB_CONNECT_ON_BOOT=false`; set `true` when you want Mongoose attached at API startup (Phase 2+)

**Earlier false path (resolved):** Node `querySrv ECONNREFUSED` (mitigated via DNS `8.8.8.8`/`1.1.1.1`), then TLS alert 80 until Atlas IP allowlist; then `bad auth` until stale `.env` URI was replaced from `atlas-credentials.env`.

---

## Commands to run

```powershell
cd D:\ChainVerify
$env:Path = "C:\WINDOWS\system32;C:\WINDOWS;C:\Program Files\nodejs;C:\Program Files\Git\cmd;" + $env:Path

.\scripts\setup.ps1
.\scripts\start-development.ps1
.\scripts\check-health.ps1
npm run mongo:probe -w backend
.\scripts\stop-development.ps1
```

**URLs:** Frontend `http://127.0.0.1:5173/` · API health `http://127.0.0.1:3000/api/v1/health` · Swagger `http://127.0.0.1:3000/api/docs` · RPC `http://127.0.0.1:8545`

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
| Repo scaffold + builds/tests | Yes |
| Local chain deploy evidence | Yes |
| Operator scripts + docs | Yes |
| Atlas persistence verified | **Yes** |

**Recommendation:** Approve Phase 1 and proceed to Phase 2 when ready.
