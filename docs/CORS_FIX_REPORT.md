# CORS Fix Report

**Date:** 2026-12-10 (Asia/Karachi, UTC+5)  
**Project:** `D:\ChainVerify`

## Root cause

Backend `enableCors` used an explicit allowlist from `CORS_ORIGINS` / `FRONTEND_URL`, which was set to **only** `http://localhost:5173`, while the SPA was opened as **`http://127.0.0.1:5173`**.

Browsers treat `localhost` and `127.0.0.1` as different Origins. With `credentials: true`, Nest correctly refused to emit `Access-Control-Allow-Origin` for the unmatched origin, so `POST /api/v1/auth/register` failed in the browser with a CORS error (even though the API itself was reachable).

This was **not** a missing OPTIONS handler and **not** a wrong API port (`:3000` was correct).

## Fix

1. `backend/src/main.ts` — always merge default local origins `http://127.0.0.1:5173` and `http://localhost:5173` with any extra env origins; keep `credentials: true`; never use `*`.
2. `.env.example` and `backend/.env.example` — document both origins.
3. Local gitignored `.env` / `backend/.env` — updated `CORS_ORIGINS` the same way.
4. Backend restarted on port 3000.

## Verification

| Check | Result |
|-------|--------|
| OPTIONS `Origin: http://127.0.0.1:5173` | **Pass** — 204, `ACAO=http://127.0.0.1:5173`, credentials true |
| OPTIONS `Origin: http://localhost:5173` | **Pass** — 204, `ACAO=http://localhost:5173` |
| POST register + Origin 127.0.0.1 | **Pass** — 201, ACAO set, JWT returned |
| Mongo persistence (API user) | **Pass** — user found, bcrypt `$2b$` hash, no plaintext `password` field |
| Playwright UI register from `http://127.0.0.1:5173/register` | **Pass** — 201, ACAO `http://127.0.0.1:5173`, navigated to `/app`, 0 CORS console errors |
| Mongo persistence (UI user) | **Pass** — `fe.cors.*@chainverify.local`, bcrypt hash |

## Administrator

| Question | Answer |
|----------|--------|
| Admin exists in Atlas? | **Yes** — exactly **1** `ADMIN` |
| Login email | `admin@chainverify.local` (or `ADMIN_EMAIL` if set) |
| `seed:admin` behavior | **Upsert** — creates if missing; **resets password hash** to `ADMIN_PASSWORD` or local default when run |
| Password source | Env `ADMIN_PASSWORD`; never printed by seed |
| Safe reset | Set `ADMIN_PASSWORD`, run `npm run seed:admin -w backend` (does not create a second admin) |

## Restart commands

```powershell
cd D:\ChainVerify
# stop whatever listens on 3000, then:
npm run start:dev -w backend
```

Hardhat + frontend can keep running if already up.

## Out of scope

No Phase 6 · No GitHub push · MetaMask E2E still human-guided (separate from this CORS fix).
