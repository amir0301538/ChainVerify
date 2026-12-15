# ChainVerify — Complete Functional Documentation

**Project:** ChainVerify (academic / demo supply-chain authenticity platform)  
**Code root:** `D:\ChainVerify`  
**Document date:** 2026-12-10 (Asia/Karachi)  
**Source of truth:** Implemented code in frontend, backend, shared hashing package, and Solidity. Existing docs were consulted but **code wins** when they disagree.

---

## 1. What ChainVerify is

ChainVerify lets supply-chain **participants** (Manufacturer, Distributor, Retailer) register product metadata, move **digital custody** with MetaMask-signed blockchain transactions, and lets **anyone** (customer / public) check a product’s recorded identity and history with a public product ID or QR code.

It does **not** claim that a physical item cannot be counterfeited. It verifies the **recorded digital product identity** (metadata hash + on-chain history), not the physical object in a customer’s hand.

---

## 2. System building blocks (as implemented)

| Layer | Technology | Location |
|-------|------------|----------|
| Frontend | React 19 + Vite + Tailwind + Redux Toolkit + React Router | `D:\ChainVerify\frontend` |
| Backend API | NestJS + MongoDB (Mongoose) + JWT | `D:\ChainVerify\backend` — global prefix **`/api/v1`** |
| Shared hashing | SHA-256 metadata helpers | `D:\ChainVerify\shared` |
| Smart contract | Solidity `SupplyChain` on Hardhat localhost **chainId 31337** | `D:\ChainVerify\blockchain\contracts\SupplyChain.sol` |
| Wallet | MetaMask + ethers.js v6 | Frontend `lib/wallet.ts` |

**Default local URLs (config defaults):**

- Frontend: `http://127.0.0.1:5173`
- API: `http://127.0.0.1:3000/api/v1`
- RPC: `http://127.0.0.1:8545`
- Network name: `ChainVerify Local`
- Swagger: `http://127.0.0.1:3000/api/docs`

---

## 3. Roles in the system

| Role | How obtained | Typical job |
|------|--------------|-------------|
| **ADMIN** | Seeded (`seed:admin`); **cannot** self-register as ADMIN | Approve participants; authorize wallets on-chain; monitor products/transfers/txs |
| **MANUFACTURER** | Register → wallet link → admin approve → on-chain authorize → `ACTIVE` | Create products; register on-chain; transfer to next participant |
| **DISTRIBUTOR** | Same onboarding | Receive products; transfer onward |
| **RETAILER** | Same onboarding | Receive products; may transfer if still owner (ownership-gated, not role-blocked) |
| **Public customer** | No account | Verify via `/verify` |

**Account statuses** (`users.accountStatus`):

| Status | Meaning |
|--------|---------|
| `PENDING_APPROVAL` | Registered; waiting for admin |
| `APPROVED_PENDING_CHAIN` | Admin approved in MongoDB; on-chain `authorizeParticipant` not yet confirmed |
| `ACTIVE` | On-chain auth verified; can register products / transfer / receive |
| `REJECTED` | Admin rejected |
| `SUSPENDED` | Defined in enums/schema — **NOT IMPLEMENTED** (never assigned by services) |

---

## 4. Dual ledger model (critical concept)

Every important action involves **one or both** of:

1. **MongoDB Atlas / local Mongo** — application state (users, products, transfers, challenges, verification logs, recorded tx receipts).
2. **Blockchain (Hardhat)** — immutable role authorization, product registration, and custody transfers via `SupplyChain.sol`.

**Rule of thumb in this codebase:**

- MetaMask signs / sends the **on-chain** transaction.
- Backend **verifies the receipt and expected event**, then updates Mongo.
- Frontend success messages that say “Backend verified…” mean Mongo was updated **after** receipt checks — not that MetaMask alone finished the business process.

---

## 5. High-level product journey

```
Register roles → Link wallets → Admin approve → Admin authorize on-chain
→ Manufacturer creates product (Mongo + SHA-256) → MetaMask registerProduct
→ Backend confirms REGISTERED → QR available
→ Owner initiates transfer (Mongo + MetaMask transferProduct)
→ Recipient confirms (MetaMask receiveProduct + backend)
→ Customer opens /verify or scans QR → AUTHENTIC / other results
```

Detailed walkthrough: **`COMPLETE_PRODUCT_LIFECYCLE.md`**.

---

## 6. Documentation set (read these next)

| File | Audience |
|------|----------|
| `ADMIN_USER_MANUAL.md` | Admin operators |
| `MANUFACTURER_USER_MANUAL.md` | Manufacturers |
| `DISTRIBUTOR_USER_MANUAL.md` | Distributors |
| `RETAILER_USER_MANUAL.md` | Retailers |
| `PUBLIC_PRODUCT_VERIFICATION_GUIDE.md` | Customers / viva demos |
| `COMPLETE_PRODUCT_LIFECYCLE.md` | End-to-end example + data flow |
| `DASHBOARD_NAVIGATION_REFERENCE.md` | Exact menus, routes, APIs |
| `TECHNOLOGY_EXPLANATION_FOR_VIVA.md` | Beginner tech + SHA-256 clarity |

---

## 7. API surface summary

All paths below are under **`/api/v1`**. JWT required unless marked Public.

| Area | Endpoints (summary) |
|------|---------------------|
| Auth | `POST /auth/register`, `POST /auth/login` (Public); `GET /auth/me` |
| Wallets | `POST /wallets/challenge`, `POST /wallets/verify` |
| Participants | `GET /participants/directory`; Admin: list/get/approve/reject/confirm-onchain |
| Products | `POST /products` (ACTIVE manufacturer); list/get/history; `POST .../confirm-registration`; **Public** `GET /products/:id/verify` |
| Transfers | `POST /products/:id/transfers`; list; confirm-initiation; confirm-receipt |
| Tx monitor | `GET /blockchain-transactions` (ADMIN) |
| Health | Public `/health`, `/health/database`, `/health/blockchain`, `/health/ready` |

Full field-level inventory was derived from Nest controllers/services (see team internal inventory if needed).

---

## 8. Smart contract functions used by the UI

| UI action | Contract function |
|-----------|-------------------|
| Admin authorize participant | `authorizeParticipant(address, role)` |
| Manufacturer register product | `registerProduct(bytes32 productId, bytes32 metadataHash)` |
| Owner start transfer | `transferProduct(bytes32 productId, address newOwner)` |
| Recipient finish transfer | `receiveProduct(bytes32 productId)` |

**Present on-chain but NOT exposed in the React UI:** `revokeParticipant`, `cancelPendingTransfer` (backend may still reference views / verification helpers).

---

## 9. MongoDB collections (implemented)

| Collection | Purpose |
|------------|---------|
| `users` | Accounts, roles, status, linked wallet |
| `walletChallenges` | One-time sign messages (TTL expiry) |
| `products` | Metadata, hashes, ownership, registration status |
| `transfers` | Off-chain transfer records + tx hashes |
| `blockchainTransactions` | Backend-verified receipt log (admin monitor) |
| `verificationLogs` | Public verify attempts / results |

---

## 10. Authentication & authorization (actual behavior)

- **JWT** after login/register; stored in frontend and sent as Bearer token.
- Login **does not** block `PENDING_APPROVAL` / `REJECTED` users — they can still enter the app to link a wallet or see pending UI.
- **Write** operations for products/transfers require `@RequireActive()` / service checks → status must be `ACTIVE` (+ wallet for many flows).
- Frontend `ProtectedRoute`: wrong role → `/app`; `requireActive` and not ACTIVE (and not ADMIN) → `/app/pending`.

---

## 11. Known implementation facts (avoid viva mistakes)

1. **Public product ID** format: `CV-{timestamp}-{6 hex chars}` (e.g. `CV-1796827946070-db593d`).
2. **On-chain product ID** = `ethers.id(publicProductId)` = **keccak256** of the UTF-8 public ID — **not** SHA-256.
3. **Metadata integrity hash** = **SHA-256** of canonical JSON including `productId` + metadata fields; stored as `0x` + 64 hex (`bytes32`).
4. **Public verify** compares **stored** `metadataHash` to on-chain hash. It does **not** recompute SHA-256 from Mongo metadata fields at verify time (code fact; some older docs claim otherwise).
5. Authenticated `GET /products` returns the **full catalog**; UI filters for “mine” / “inventory”.
6. Manufacturer has **routes** for `/app/inventory` and `/app/incoming` but **no sidebar links** (deep-link only).
7. Retailer **can** initiate a transfer if they are the current owner (not blocked by role).

---

## 12. What this documentation set does not include

- Passwords, JWT secrets, private keys, seed phrases, Mongo connection strings.
- Claiming MetaMask flows were executed for every screenshot (see responsive audit report separately).
- Features marked **NOT IMPLEMENTED** or **UNVERIFIED** when code does not support them.

---

## 13. Quick start for the team (operations, not secrets)

1. Run Hardhat node + deploy `SupplyChain`.
2. Start backend with Mongo + env (contract address / RPC / JWT).
3. Start frontend Vite app.
4. Seed admin (`npm run seed:admin -w backend`); optionally demo users (`seed:demo`).
5. Import Hardhat test accounts into MetaMask on **ChainVerify Local (31337)**.
6. Follow role manuals for approve → authorize → register → transfer → verify.

For menu-by-menu detail, open **`DASHBOARD_NAVIGATION_REFERENCE.md`**.

---

## 14. Role comparison (summary)

Full table: **`TECHNOLOGY_EXPLANATION_FOR_VIVA.md` §23**.

| | Admin | Manufacturer | Distributor | Retailer | Public |
|--|-------|--------------|-------------|----------|--------|
| Register self | No | Yes | Yes | Yes | Verify only |
| Approve others | Yes | No | No | No | No |
| Register products | No | Yes (ACTIVE) | No | No | No |
| Receive transfers (nav) | No | Deep-link | Yes | Yes | No |
| Initiate transfer | If owner | If owner | If owner | If owner | No |
| Tx monitor | Yes | No | No | No | No |
| Public verify | Yes | Yes | Yes | Yes | Yes |

---

## 15. Troubleshooting pointer

Common MetaMask / network / registration / verify failures and recoveries: **`TECHNOLOGY_EXPLANATION_FOR_VIVA.md` §22**.

---

## 16. Contradictions found vs older docs

| Topic | Older narrative risk | Actual code |
|-------|----------------------|-------------|
| Verify recomputes SHA-256 | Some viva notes imply re-hash from Mongo fields | Compares **stored** `metadataHash` to chain |
| `SUSPENDED` users | Appears in enums/diagrams | Never assigned by services |
| metadataHash format | Sometimes “hex only” | Stored as **0x-prefixed bytes32** |
| Product id hash | Blurred with SHA-256 | On-chain id = **keccak256** (`ethers.id`) |
| Manufacturer inventory nav | Assumed present | Routes exist; **sidebar omits** Inventory/Incoming |
| Cancel/revoke in UI | Contract supports | **Not in React UI** |

---

## 17. Document verification checklist

| Required file | Path |
|---------------|------|
| Complete functional docs | `D:\ChainVerify\docs\COMPLETE_FUNCTIONAL_DOCUMENTATION.md` |
| Admin manual | `D:\ChainVerify\docs\ADMIN_USER_MANUAL.md` |
| Manufacturer manual | `D:\ChainVerify\docs\MANUFACTURER_USER_MANUAL.md` |
| Distributor manual | `D:\ChainVerify\docs\DISTRIBUTOR_USER_MANUAL.md` |
| Retailer manual | `D:\ChainVerify\docs\RETAILER_USER_MANUAL.md` |
| Public verify guide | `D:\ChainVerify\docs\PUBLIC_PRODUCT_VERIFICATION_GUIDE.md` |
| Lifecycle | `D:\ChainVerify\docs\COMPLETE_PRODUCT_LIFECYCLE.md` |
| Navigation reference | `D:\ChainVerify\docs\DASHBOARD_NAVIGATION_REFERENCE.md` |
| Viva technology | `D:\ChainVerify\docs\TECHNOLOGY_EXPLANATION_FOR_VIVA.md` |

**No application code was modified for this documentation task. No Git commit. No GitHub push.**
