# Database (Phase 1)

## Engine

MongoDB Atlas via Mongoose / official MongoDB Node driver.

## Phase 1 scope

- Env vars: `MONGODB_URI`, `MONGODB_DATABASE`
- Health endpoint optionally pings Atlas when URI is set
- Probe script: `npm run mongo:probe -w backend` performs real ping + temp write/read/delete

## Schema

Domain collections are **not** defined in Phase 1. Probe uses ephemeral `_phase1_probe` documents only.

## Blockers (Phase 1 observation)

On this Windows machine (2026-12-09):

1. **Node SRV DNS:** default resolver may return `querySrv ECONNREFUSED` for `_mongodb._tcp.<cluster>.mongodb.net`. Backend sets DNS servers `8.8.8.8` / `1.1.1.1` at bootstrap.
2. **TLS:** after DNS works, TCP to shard `:27017` succeeds but TLS fails with `tlsv1 alert internal error` (alert 80) — typical when Atlas **Network Access** does not allow the client IP, or TLS middleboxes interfere.
3. **Credential alignment:** ensure `MONGODB_URI` userinfo matches the Atlas database user (`MONGODB_USERNAME` / password). A length mismatch was observed between URI user and `MONGODB_USERNAME` in the local credentials file.
4. **Public IP to allowlist:** `182.184.192.193` (observed). Atlas → Network Access → add this IP (or temporary `0.0.0.0/0` for lab only).
5. Nest does **not** attach Mongoose on boot unless `MONGODB_CONNECT_ON_BOOT=true` (keeps API/Swagger up while Atlas is blocked).

Re-verify with `npm run mongo:probe -w backend` — do not assume success until that prints `"ok": true`.

