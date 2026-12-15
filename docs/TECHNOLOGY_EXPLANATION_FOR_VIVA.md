# ChainVerify — Technology Explanation for Viva

Beginner-friendly explanations of technologies **as used in this project**. Pair with role manuals for “how to click”; this file is “what the pieces are.”

---

## 1. React frontend

**What it is:** A JavaScript UI library. ChainVerify’s screens are React components under `frontend/src/pages` and `components`.

**Why here:** Fast interactive dashboards, forms, MetaMask triggers, and role-based navigation without full page reloads (React Router).

**In project:** Vite builds the app; Redux Toolkit holds auth + wallet state; Tailwind styles the UI.

---

## 2. NestJS backend

**What it is:** A Node.js server framework with modules, controllers (HTTP), and services (business logic).

**Why here:** Structured REST API, guards for JWT/roles, Swagger at `/api/docs`, clear separation of products/transfers/wallets.

**In project:** Global prefix `/api/v1`; Mongo via Mongoose; ethers for chain reads/verification.

---

## 3. MongoDB Atlas / MongoDB

**What it is:** A document database (JSON-like documents).

**Why here:** Store users, product metadata, transfer records, challenges, verification logs, and indexed tx receipts that the UI queries quickly.

**Versus blockchain:** Mongo is mutable application state and rich metadata. Blockchain holds compact proofs of registration and custody for authorized addresses.

---

## 4. Mongoose

**What it is:** An ODM (Object Document Mapper) for MongoDB in Node.

**Why here:** Schemas/enums for `User`, `Product`, `Transfer`, etc., validation, and indexes (e.g. unique wallet, TTL on challenges).

---

## 5. Solidity

**What it is:** Language for Ethereum smart contracts.

**Why here:** `SupplyChain.sol` encodes rules: who may register products, how custody moves in two steps, and immutable metadata hashes once registered.

---

## 6. Ethereum / Hardhat

**What it is:** Ethereum is a blockchain platform; Hardhat is a local development toolkit that runs a test chain.

**Why here:** Safe academic demos on **chainId 31337** without real money. MetaMask talks to `http://127.0.0.1:8545`.

---

## 7. Smart contracts

**What it is:** Programs stored on-chain that anyone can call under their rules.

**In project:** One main contract `SupplyChain` (Ownable). Key calls from UI: `authorizeParticipant`, `registerProduct`, `transferProduct`, `receiveProduct`.

---

## 8. MetaMask

**What it is:** A browser wallet that holds keys and pops up to approve connections, signatures, and transactions.

**Why here:** Users never paste private keys into ChainVerify. Linking uses **message signing**; registration/transfers use **transactions**.

---

## 9. Ethers.js

**What it is:** A library to talk to Ethereum from JS/TS.

**Why here:** Frontend: BrowserProvider, Contract, `signMessage`, send txs. Backend: verify receipts, `verifyMessage`, `ethers.id` for on-chain product ids.

---

## 10. SHA-256

**What it is:** A cryptographic hash function. Same input → same 256-bit fingerprint; tiny change → totally different hash.

### What SHA-256 does in ChainVerify

- Hashes **canonical product metadata JSON** (including public product id + fields) when a manufacturer creates a product.
- That digest is stored (as `0x` bytes32) and written on-chain at registration.

### What SHA-256 does **NOT** do

- It does **not** encrypt or hide metadata (Mongo still stores plaintext fields).
- It does **not** by itself prove a physical phone is real.
- It is **not** the on-chain product id algorithm — on-chain id uses **keccak256** (`ethers.id(publicProductId)`).
- Public verify currently compares **stored** hash to chain; it does **not** recompute SHA-256 from Mongo fields on each verify (implementation fact).

---

## 11. Product metadata

Human-readable fields: name, manufacturer string, batch, date, description — stored in Mongo `products.metadata`.

---

## 12. Product ID

- **Public product ID:** `CV-{timestamp}-{6 hex}` — what humans and QR codes use.
- **On-chain product ID:** `bytes32` keccak of the public id — what the contract mapping key is.

---

## 13. QR code

A 2D barcode encoding the verify URL for a public product id. Generated after `REGISTERED`; scanned on public verify page.

---

## 14. Wallet address

A public Ethereum account identifier (0x…). Linked to a ChainVerify user after challenge signature verification; must be unique across users.

---

## 15. Digital signature

Proves a wallet control message/tx without revealing the private key. Used for wallet link (`personal_sign`) and for authorizing blockchain calls.

---

## 16. JWT authentication

After login/register, backend returns a signed token. Frontend sends `Authorization: Bearer …`. Server trusts identity for the token lifetime without re-sending password.

---

## 17. Role-based access control (RBAC)

- Backend: `@Roles`, `@RequireActive`, service checks.
- Frontend: `ProtectedRoute` + sidebar items per role.
- On-chain: participant role enum + only manufacturer may `registerProduct`.

---

## 18. Blockchain transaction hash

Unique id of a submitted transaction (0x…). Shown in UI; copied into confirm APIs so backend can fetch the receipt.

---

## 19. Transaction receipt

Proof a tx was mined; includes status and logs (events). Backend `verifyAndRecordTx` requires success + expected event before updating Mongo.

---

## 20. Events

On-chain log announcements (`ProductRegistered`, `ProductTransferInitiated`, `ProductReceived`, `ParticipantAuthorized`, …). Backend matches these when confirming.

---

## 21. Backend database versus blockchain

| | MongoDB | Blockchain |
|--|---------|------------|
| Stores | Rich metadata, users, statuses, logs | Compact ids, hashes, roles, ownership |
| Change style | App updates documents | Append txs; contract state transitions |
| Who writes | NestJS services | MetaMask-signed txs from authorized accounts |
| Demo value | Dashboards & search | Tamper-evident custody + hash anchor |

Both must agree for a healthy demo (confirm steps glue them together).

---

## 22. Error handling & troubleshooting (implementation-based)

| Problem | Likely cause | Safe recovery |
|---------|--------------|---------------|
| MetaMask not installed | No extension | Install MetaMask; refresh |
| Wallet not connected | Never clicked Connect / rejected | Connect MetaMask; sign challenge |
| Wrong network | Chain ≠ 31337 | **Switch / add ChainVerify Local** |
| Wrong account | MetaMask account ≠ linked/authorized | Switch account; re-verify; ensure admin authorized that address |
| Challenge rejected | User cancelled sign | Retry Connect / Re-verify |
| Transaction rejected | User cancelled tx | Retry action; check gas/account |
| Insufficient local ETH | Empty Hardhat account | Use funded Hardhat account #n |
| Backend unavailable | Nest not running / CORS / wrong API URL | Start backend; check `VITE_API_BASE_URL`; `/health` |
| Mongo failure | Bad URI / network | Fix `MONGODB_URI`; `/health/database` |
| Product registration failure | Not ACTIVE / not manufacturer on-chain / confirm failed | Check status, wallet role, tx hash, admin tx monitor |
| Transfer not appearing | Initiate or confirm-initiation failed | Check error banner; sender must complete MetaMask + confirm |
| Pending not received | Recipient inactive / wrong wallet / not confirmed | Recipient ACTIVE + correct account; Confirm receipt |
| QR scan failure | Camera denied / insecure context | Allow camera or type ID |
| Product not found | Bad public id | Copy exact id from product page |
| AUTHENTIC failure | NOT_REGISTERED / HASH_MISMATCH / chain down | Finish registration; check RPC; compare hashes with admin tools |
| Blockchain RPC unavailable | Hardhat stopped | Restart node; redeploy if state wiped; update addresses |

---

## 23. Role comparison table (from guards + UI)

| Capability | Admin | Manufacturer | Distributor | Retailer | Public |
|------------|-------|--------------|-------------|----------|--------|
| Login required for main ops | Yes | Yes | Yes | Yes | No (verify) |
| Self-registration | No (seeded) | Yes | Yes | Yes | N/A |
| Needs admin approval | No (seed ACTIVE) | Yes | Yes | Yes | N/A |
| Wallet link useful | Yes (authorize txs) | Yes | Yes | Yes | No |
| Product registration | No | Yes if ACTIVE | No | No | No |
| View products | All (admin pages) | Mine + detail | Inventory + detail | Inventory + detail | Via verify result |
| Initiate transfer | Only if owner (rare) | If owner | If owner | If owner | No |
| Receive transfer | No incoming nav | Deep-link only | Yes | Yes | No |
| Participant management | Yes | No | No | No | No |
| Tx monitor | Yes | No | No | No | No |
| Public verify | Yes (as anyone) | Yes | Yes | Yes | Yes |
| On-chain authorize others | Yes (owner wallet) | No | No | No | No |
| On-chain registerProduct | No (not manufacturer role) | Yes | No | No | No |

---

## 24. One-sentence viva answers

- **Why Mongo and chain?** Mongo for app data; chain for shared custody + hash anchor.  
- **Why MetaMask?** User-controlled keys; app never holds private keys.  
- **Why SHA-256?** Fingerprint metadata at registration for later integrity comparison.  
- **Why two-step transfer?** Explicit accept (`receiveProduct`) so custody cannot jump without recipient consent on-chain.
