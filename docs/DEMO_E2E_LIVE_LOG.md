# Demo MetaMask E2E — Live Log

**Started:** 2026-12-10 (Asia/Karachi, UTC+5)  
**Rule:** Record observed results only. Blank = not yet executed.

## Pre-flight (agent)

| Check | Result |
|-------|--------|
| Git clean | Pass — `master`, nothing to commit |
| Commit `ae77a90` | Pass |
| Commit `891789e` | Pass |
| Remotes / push | None — not pushed |
| Required docs | Pass |
| Env templates + `.gitignore` | Pass |
| Tracked real secrets/private keys | Pass — none found |
| Hardhat node | Pass — RPC `http://127.0.0.1:8545` |
| Deploy + sync | Pass — contract `0x5FbDB2315678afecb367f032d93F642f64180aa3`, chain `31337`, deploy tx `0x4a8b39813451bde03c0a9e6744ab65e68bb4b2f819ac0f3065ad1f6c97528314` |
| Seed admin | Pass — `admin@chainverify.local` |
| Seed demo (PENDING) | Pass — manufacturer / distributor / retailer emails |
| Backend | Pass — Nest started |
| Frontend | Pass — Vite on 5173 |
| `/health/ready` | Pass — `ready: true` (Mongo + chain) |

## Manual MetaMask steps

| # | Step | Expected | Actual | Result | Tx hash |
|---|------|----------|--------|--------|---------|
| 3 | MetaMask network ChainVerify Local | Chain ID 31337, RPC 127.0.0.1:8545 | *waiting on you* | | |
| 4 | Import Hardhat accounts #0–#3 | Local ETH balances | | | |
| 5 | Admin login | Dashboard | | | |
| 6 | Admin connect wallet | Address = Hardhat #0 `0xf39F…2266` | | | |
| 7+ | Approve / authorize / product / transfers / verify | See checklist | | | |

## CORS incident (2026-12-10)

| Item | Result |
|------|--------|
| Root cause | `CORS_ORIGINS` = localhost only; SPA used 127.0.0.1 |
| Fix | Explicit allowlist includes both origins (`main.ts` + env) |
| OPTIONS / register / Mongo / Playwright | **Passed** — see `CORS_FIX_REPORT.md` |

**Current stop:** Resume MetaMask demo at **Step 3 (MetaMask network)** when ready.
