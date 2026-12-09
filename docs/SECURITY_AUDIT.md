# Security Audit (Phase 4)

## Authentication / JWT

**Finding:** Phase 3 stored JWT access tokens in `sessionStorage`.

**Decision:** Kept Bearer JWT (compatible with existing SPA). Did **not** migrate to HttpOnly refresh cookies in Phase 4 because that requires CSRF tokens, refresh rotation storage, and coordinated frontend cookie credentials — a larger auth redesign.

**Mitigations implemented:**
- Default access token TTL reduced to **1h** (`JWT_EXPIRES_IN`).
- Session storage cleared on 401.
- Login/register throttled (10/min).
- Wallet challenge/verify throttled (20/min).
- Global API throttle (120/min).
- Passwords hashed with bcrypt (cost 12).
- No private keys in frontend or backend.

## Wallet challenges

- Cryptographic nonce + expiry (TTL index).
- Challenge marked `used` before wallet write (replay protection).
- Signature recovery via `ethers.verifyMessage`.
- Unique wallet constraint across users.

## Backend

- Helmet security headers on API.
- ValidationPipe whitelist + forbidNonWhitelisted.
- RBAC guards for ADMIN routes; ACTIVE checks for product/transfer ops.
- Transfer recipients must be ACTIVE, non-ADMIN, on-chain authorized; fail closed if RPC cannot verify.
- Idempotent blockchain confirmation upserts.
- Secrets not logged.

## Frontend

- CSP meta on `index.html` (allows local API/RPC + MetaMask-compatible script policy for Vite).
- No `dangerouslySetInnerHTML`.
- Role guards on routes; backend remains authoritative.
- Contract address from health/deployment sync — not hardcoded business logic.

## Blockchain

Hardhat suite still covers access control, pending transfer rules, revoked participants, etc. No contract behavior change required in Phase 4.

## Residual risks

- XSS could still exfiltrate sessionStorage JWT — prefer future HttpOnly refresh design.
- CSP is relaxed for Vite/MetaMask local demo.
- Public verify endpoint is rate-limited globally but not CAPTCHA-protected.

## Phase 5 re-check (2026-12-09 Asia/Karachi)

- Git-tracked secrets: none found beyond documented local seed **defaults in code** (hashed at runtime; not printed). Prefer setting `ADMIN_PASSWORD` / `DEMO_PASSWORD` via env.
- `.env.example` `JWT_EXPIRES_IN` aligned to code default `1h`.
- No auth architecture rewrite in Phase 5.
- Interactive MetaMask E2E still manual / not agent-executed.
