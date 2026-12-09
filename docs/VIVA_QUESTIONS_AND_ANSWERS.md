# Viva Questions and Answers (ChainVerify)

Answers refer to **this project’s implementation**, not generic tutorials.

---

### Q1. What is blockchain in one sentence?

A shared append-only ledger of transactions validated by a network of nodes; ChainVerify uses a local Hardhat Ethereum-compatible chain to record product hashes and ownership changes.

### Q2. Why Ethereum / Solidity here?

Ethereum smart contracts let us encode rules (who may register, who may transfer). Solidity implements those rules in `SupplyChain.sol`.

### Q3. What is a smart contract?

Program deployed on-chain at an address. Ours stores participant roles and products, and emits events the Nest backend verifies from transaction receipts.

### Q4. What does SHA-256 do in ChainVerify?

`@chainverify/shared` hashes normalized product metadata. That digest is stored on-chain as `metadataHash`. Changing protected fields changes the hash → verification fails.

### Q5. How is Keccak-256 different?

Keccak-256 (Ethereum’s hash) appears in Ethereum addressing and some ID packing; ChainVerify’s **product metadata integrity** path uses **SHA-256** for the application hash. Do not conflate the two purposes in a viva answer.

### Q6. What is Ethers.js?

JavaScript library (v6 here) to talk to JSON-RPC, encode contract calls, recover signed messages (`verifyMessage`), and read receipts/events.

### Q7. Why is MetaMask required?

The browser must not hold private keys. MetaMask signs wallet challenges and sends contract transactions (`authorizeParticipant`, `registerProduct`, `transferProduct`, `receiveProduct`).

### Q8. Why MongoDB and Mongoose?

Accounts, RBAC status, rich metadata, transfer workflow, challenges, and logs need a document database. Mongoose schemas enforce fields and indexes (unique email, txHash, etc.).

### Q9. Why NestJS?

Modular TypeScript backend with guards (JWT, roles), ValidationPipe DTOs, Swagger, and clear service boundaries for products/transfers/blockchain confirmation.

### Q10. Why React?

SPA for role dashboards, MetaMask UX, QR display/scan, and public verify pages with client routing (`react-router-dom`).

### Q11. How do JWT and RBAC work?

Login returns a JWT (stored in `sessionStorage`, TTL default 1h). Guards protect routes/API. Backend role + `ACTIVE` checks are authoritative; frontend route guards are UX only.

### Q12. How do QR codes work?

QR encodes the public product ID / verify URL. Scanning opens `/verify/:id`. Authenticity is decided by the API + chain, not by the QR image itself.

### Q13. What are transaction receipts and events?

A receipt proves a tx was mined. Logs/events (e.g. `ProductRegistered`) are checked by `blockchain.verifyAndRecordTx` before MongoDB is updated.

### Q14. How does public authenticity verification work?

`GET /products/:id/verify` loads Mongo metadata, recomputes the hash, reads on-chain product state, compares, and logs the result. Success shows **AUTHENTIC**.

### Q15. What if metadata in MongoDB is edited?

Recomputed SHA-256 ≠ on-chain hash → not authentic.

### Q16. What if blockchain RPC is down?

Confirmations fail; verify cannot honestly claim AUTHENTIC against the chain.

### Q17. How does two-step ownership transfer work?

Owner calls `transferProduct` (sets `pendingOwner`); recipient calls `receiveProduct`. Backend confirms both txs. Directory API prevents picking inactive/unauthorized recipients.

### Q18. How are wallets linked without stealing keys?

Server issues a one-time challenge message; user signs it; server recovers address with `verifyMessage`, marks challenge `used`, stores wallet uniquely.

### Q19. Why keep off-chain data at all?

Gas, privacy (passwords), search, and admin workflows. Hybrid design is intentional.

### Q20. What are known security limitations?

JWT in `sessionStorage` (XSS risk), CSP relaxed for local Vite/MetaMask, no CAPTCHA on public verify, local chain only—documented in `SECURITY_AUDIT.md`.
