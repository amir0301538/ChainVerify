# Database (Phase 1)

## Engine

MongoDB Atlas via Mongoose / official MongoDB Node driver.

## Phase 1 scope

- Env vars: `MONGODB_URI`, `MONGODB_DATABASE`
- Health endpoint pings Atlas when URI is set
- Probe script: `npm run mongo:probe -w backend` performs real ping + temp write/read/delete

## Schema

Domain collections are **not** defined in Phase 1. Probe uses ephemeral `_phase1_probe` documents only.

## Status (verified 2026-12-09 19:18 Asia/Karachi)

Real Atlas probe succeeded against `blockchaincluster.lrfnfow.mongodb.net` / database `chainverify` (`ping.ok = 1`, write/read/delete of `_phase1_probe`).

## Ops notes

1. Keep `D:\ChainVerify\.env` in sync with `atlas-credentials.env` (both gitignored). Probe loads atlas credentials last so they win over a stale `.env`.
2. Node on this Windows host may need public DNS for `mongodb+srv` SRV lookups; backend sets `8.8.8.8` / `1.1.1.1` at bootstrap.
3. Atlas → Network Access must allow the current public IP (recheck used `119.157.90.227`).
4. Nest attaches Mongoose on boot only when `MONGODB_CONNECT_ON_BOOT=true`.
