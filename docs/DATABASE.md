# Database (Phase 1)

## Engine

MongoDB Atlas via Mongoose / official MongoDB Node driver.

## Phase 1 scope

- Env vars: `MONGODB_URI`, `MONGODB_DATABASE`
- Health endpoint optionally pings Atlas when URI is set
- Probe script: `npm run mongo:probe -w backend` performs real ping + temp write/read/delete

## Schema

Domain collections are **not** defined in Phase 1. Probe uses ephemeral `_phase1_probe` documents only.

## Blockers

If Atlas Network Access does not allow this machine’s public IP, connections fail with timeout / `ENOTFOUND` / authentication errors. Add the IP under Atlas → Network Access, and ensure the database user password matches the URI.
