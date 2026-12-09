# Final Presentation Outline

Suggested slide/talk flow for a university demo. Replace placeholders with your details.

## 1. Title and team

- **ChainVerify — Blockchain Supply-Chain Authenticity**
- Team: `[names]` · Supervisor: `[name]` · Course: `[code]`

## 2. Problem statement

Counterfeit / tampered goods; opaque ownership history; databases alone can be silently edited.

## 3. Proposed solution

Hybrid system: MongoDB for application data + Ethereum-compatible smart contract for metadata hashes and ownership; QR-based customer verification.

## 4. Objectives

Authenticate participants · register products with integrity hashes · two-step ownership transfer · public authenticity checks · admin monitoring.

## 5. Existing system limitations

Paper trails and centralized DBs lack shared immutable proofs; customers cannot independently verify manufacturer claims.

## 6. Proposed system

Roles ADMIN / MANUFACTURER / DISTRIBUTOR / RETAILER / anonymous CUSTOMER verifier; Nest API; React SPA; Hardhat local chain; MetaMask for signing.

## 7. Technology stack

React, Vite, TypeScript, Tailwind · NestJS, Passport JWT, Mongoose · MongoDB Atlas · Solidity, Hardhat, OpenZeppelin · Ethers.js v6 · MetaMask · Playwright/Vitest/Jest.

## 8. System architecture

Show monorepo boxes and data flow (browser ↔ API ↔ Atlas / Hardhat). Emphasize backend confirmation of receipts.

## 9. Database design

Users, products, transfers, blockchainTransactions, walletChallenges, verificationLogs — indexes and status machine.

## 10. Smart contract design

`SupplyChain.sol`: authorize/revoke, registerProduct, transfer/receive/cancel, events, Ownable admin.

## 11. Product registration workflow

Metadata → SHA-256 → MetaMask register → backend verify receipt → REGISTERED → QR.

## 12. Ownership transfer workflow

Directory select recipient → transferProduct → receiveProduct → Mongo sync.

## 13. QR verification workflow

QR encodes public product ID → `/verify/:id` → hash + on-chain compare → AUTHENTIC + history.

## 14. Security mechanisms

bcrypt · JWT + RBAC · wallet challenge expiry/replay guard · throttling · helmet · CSP · idempotent tx upserts · fail-closed on-chain recipient checks.

## 15. Testing results

Cite Phase 5 numbers: Hardhat 17, shared 9, backend 7, frontend unit 2, Playwright 5, builds OK, smoke AUTHENTIC. MetaMask interactive: manual / pending.

## 16. Screenshots / demo plan

Follow `DEMO_SCREENSHOT_CHECKLIST.md` and `DEMO_GUIDE.md` live path (5–8 minutes).

## 17. Limitations and future work

Local chain only · JWT in sessionStorage · MetaMask manual E2E · no push notifications · possible HttpOnly refresh tokens · optional public testnet later.

## 18. Conclusion

ChainVerify demonstrates a practical hybrid authenticity pipeline suitable for academic demonstration with reproducible local setup.
