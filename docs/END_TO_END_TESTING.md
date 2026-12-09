# End-to-End Testing (Phase 4)

## Automated (executed 2026-12-09 Asia/Karachi)

| Suite | Result |
|-------|--------|
| Hardhat | 17 passing |
| Shared | 9 passing |
| Backend Jest | 7 passing |
| Frontend Vitest | 2 passing |
| Playwright public UI | 5 passing |
| `phase2-local-smoke.ts` (API + Hardhat keys outside backend) | ok, verify=AUTHENTIC, historyEvents=3 |
| Frontend production build | success |
| Backend production build | success |
| `/health/ready` | ready=true |

## Local smoke coverage (scripted, real chain)

Uses disposable Hardhat accounts in the **smoke script** (not backend keys):

1. Register manufacturer + distributor
2. Wallet challenge/signature verify
3. Admin approve + authorizeParticipant + backend confirm
4. Product registerProduct + backend confirm
5. Transfer + receive + backend confirm
6. Public verify → AUTHENTIC

## MetaMask browser E2E

**Status: NOT EXECUTED in this agent environment** (no interactive MetaMask extension session available to the worker).

Manual procedure: see `DEMO_GUIDE.md`. UI wiring matches the smoke confirmation endpoints.

## Negative cases covered by contract/unit tests

Unauthorized admin actions, invalid roles, duplicate products, empty metadata, self-transfer, pending transfer lock, unauthorized receipt, revoked participant ops, wallet signature mismatch, ADMIN self-register rejection, directory excludes secrets.
