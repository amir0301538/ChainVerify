# ChainVerify — Phase 2 Report

**Root:** `D:\ChainVerify`  
**Updated:** 2026-12-09 19:35 Asia/Karachi (UTC+5)  
**Scope:** Phase 2 only (no Phase 3 UI)

## 1. Phase 1 inspected

Preserved monorepo, Nest health/Swagger, Hardhat SmokeTest, shared SHA-256 util, PowerShell scripts, Atlas `.env` / `atlas-credentials.env`, gitignore. Extended rather than rewritten.

## 2–3. Files created / modified (high level)

**Created:** `SupplyChain.sol`, SupplyChain tests/deploy, Nest modules under `backend/src/{auth,users,wallets,participants,products,transfers,blockchain,verification,common}`, ABI export paths, Phase 2 docs, smoke/seed scripts.  
**Modified:** `app.module.ts`, `main.ts`, health, env examples, shared hashing exports, blockchain `package.json` scripts.

## 4. Smart contract functions

See `docs/SMART_CONTRACT.md` — authorize/revoke, registerProduct, transfer/receive/cancel, get/verify.

## 5. Deployment (local Hardhat — verified)

| Field | Value |
|-------|-------|
| Network | localhost |
| Chain ID | 31337 |
| Address | `0x5FbDB2315678afecb367f032d93F642f64180aa3` |
| Deploy tx | `0x4a8b39813451bde03c0a9e6744ab65e68bb4b2f819ac0f3065ad1f6c97528314` |
| Receipt status | 1 |
| Block | 1 |

Address comes from `backend/src/blockchain/abi/deployment.json` / env — not hardcoded in business logic.

## 6. Backend modules & APIs

Auth, wallets, participants (admin), products (+ public verify), transfers, blockchain verification service, health `/health`, `/health/database`, `/health/blockchain`, `/health/ready`. Swagger at `/api/docs`.

## 7. MongoDB collections

users, products, transfers, blockchainTransactions, verificationLogs, walletChallenges (TTL) — see `docs/DATABASE_SCHEMA.md`.

## 8. Hashing

`hashProductMetadata` (SHA-256 canonical immutable fields) + `metadataHashToBytes32`; on-chain product id via `ethers.id` (keccak).

## 9. Wallet linking

Challenge nonce + expiry + TTL collection; `verifyMessage` recovery; unique wallet constraint.

## 10. Tx verification

`BlockchainService.verifyAndRecordTx` checks chainId, receipt status, contract address, sender, event name/args; idempotent upsert into `blockchainTransactions`.

## 11. Tests executed (actual)

| Suite | Result |
|-------|--------|
| `npm run test -w blockchain` | **17 passing** |
| `npm run test -w shared` | **9 passing** |
| `npm run test -w backend` | **6 passing** (4 suites) |
| `npx ts-node src/scripts/phase2-local-smoke.ts` | **ok: true**, verify=`AUTHENTIC`, historyEvents=3 |

## 12. Build / compile

| Command | Result |
|---------|--------|
| `npm run compile -w blockchain` | success |
| `npm run build -w shared` | success |
| `npm run build -w backend` | success |

## 13. Unresolved issues

- Frontend MetaMask UI is Phase 3 (APIs return call payloads).
- Restarting Hardhat resets chain state; re-run `deploy:supplychain` and update env/deployment.json.
- Default admin password from seed must be changed for any shared environment.

## 14. Manual actions for you

1. Keep Atlas Network Access allowing your current public IP.
2. After Hardhat restart: `npm run deploy:supplychain -w blockchain` and ensure `.env` `BLOCKCHAIN_CONTRACT_ADDRESS` matches `deployment.json`.
3. `npm run seed:admin -w backend` (set `ADMIN_PASSWORD` in `.env`).
4. Approve Phase 2 before Phase 3 UI work.

## 15. Commands

```powershell
cd D:\ChainVerify
$env:Path = "C:\WINDOWS\system32;C:\WINDOWS;C:\Program Files\nodejs;C:\Program Files\Git\cmd;" + $env:Path
npm run node -w blockchain
npm run deploy:supplychain -w blockchain
npm run seed:admin -w backend
npm run start:dev -w backend
# Swagger http://127.0.0.1:3000/api/docs
cd backend; npx ts-node src/scripts/phase2-local-smoke.ts
```
