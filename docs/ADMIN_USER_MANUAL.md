# ChainVerify — Admin User Manual

**Role:** `ADMIN`  
**Primary routes:** `/app`, `/app/profile`, `/app/wallet`, `/app/admin/*`  
**API prefix:** `/api/v1`  
**Source:** Implemented frontend pages + NestJS participants/products/transfers/blockchain modules.

---

## 1. What the Admin can and cannot do

### Can

- Log in with the seeded admin account.
- Link / re-verify MetaMask wallet (optional for browsing; **required** for signing `authorizeParticipant`).
- View dashboard counts (participants, pending applications, products, registered products).
- List all participants; open details; **Approve** / **Reject**; prepare and **sign on-chain authorization**.
- Browse **all products**, open product detail (read-oriented).
- View **all transfers** overview.
- Monitor **blockchain transaction** records recorded by the backend.
- Log out.

### Cannot

- Self-register as ADMIN via `/register` (backend rejects `requestedRole === ADMIN`).
- Use manufacturer “Register product” or “My products” routes (role guard → redirected to `/app`).
- Use Inventory / Incoming nav (not in admin sidebar; routes not granted to ADMIN).
- Create products or initiate/receive transfers through normal admin UI (transfer buttons appear only if the signed-in user is **product owner** + `ACTIVE` — typical admin is not).
- Soft-suspend users (`SUSPENDED` status exists in enums but is **NOT IMPLEMENTED**).
- Call `revokeParticipant` or `cancelPendingTransfer` from the UI (**NOT IMPLEMENTED** in React).

---

## 2. Login and logout

### Login

1. Open `/login`.
2. Enter admin **Email** and **Password**.
3. Click **Sign in**.
4. Frontend calls `POST /api/v1/auth/login` → stores JWT → navigates to `/app` (or prior `from` path).

**MongoDB:** no status change; password checked against `users.passwordHash`.  
**Blockchain:** none.  
**MetaMask:** none.

### Logout

Header button **Logout** (icon-only on very small screens). Clears auth token + wallet Redux state. Returns you to needing login for `/app/*`.

---

## 3. Admin dashboard (`/app`)

**Sidebar:** Dashboard  

**On screen:**

- Title like `ADMIN dashboard`.
- Status badge (`ACTIVE` for seeded admin).
- Cards: **Participants**, **Pending applications**, **Products**, **Registered**.
- Quick link **Review participants** → `/app/admin/participants`.
- Status guidance card (ACTIVE + wallet notes).

**APIs:** `GET /products`, `GET /participants`.  
**Mongo:** read-only. **Chain:** none.

---

## 4. Profile (`/app/profile`)

Read-only card: name, email, role, requested role, status, shortened wallet.

**APIs:** none beyond session user already in Redux (`GET /auth/me` on refresh).  
**Buttons:** none (no edit profile UI — **NOT IMPLEMENTED**).

---

## 5. Wallet management (`/app/wallet`)

**Why Admin needs it:** On-chain `authorizeParticipant` must be signed by the **contract owner** wallet (Hardhat deployer / configured admin address). The UI uses the currently connected MetaMask account as `adminWallet` when confirming.

### Screen contents

- Network name, RPC, chainId (from frontend config).
- Status line (Verified / Mismatch / Wrong network / etc.).
- Connected address, chainId, backend-linked wallet.
- Button: **Connect MetaMask** / **Connecting…** / **Verified** / **Reconnect / Re-verify**.
- Optional **Switch / add ChainVerify Local** if wrong chain.

### Connect + verify flow (button click)

1. MetaMask account request (`eth_requestAccounts`).
2. If chain ≠ configured `31337`, switch/add chain (MetaMask popup).
3. `POST /wallets/challenge` → message with userId + nonce + expiry.
4. MetaMask **personal_sign** of that message.
5. `POST /wallets/verify` with `{ walletAddress, signature }`.
6. Backend recovers signer, matches address, stores lowercase `users.walletAddress`.
7. `GET /auth/me` refreshes UI.

**Mongo:** `walletChallenges` + `users.walletAddress`.  
**Does not** set account to ACTIVE by itself.  
**Blockchain:** none during link (signature is off-chain).

### Common errors

| Symptom | Likely cause |
|---------|--------------|
| MetaMask not detected | Extension missing / wrong browser profile |
| Wrong network | Not on ChainVerify Local 31337 |
| You rejected the MetaMask request | User cancelled popup |
| Recovered address does not match | Different account signed than submitted |
| Wallet already linked to another account | Address uniqueness conflict |

---

## 6. Participant management (`/app/admin/participants`)

**Sidebar label:** Participants  

### Purpose

Move applicants from `PENDING_APPROVAL` → `APPROVED_PENDING_CHAIN` → (after MetaMask) `ACTIVE`, or `REJECTED`.

### What you see

- Table (desktop) or cards (mobile) of users: name, email, requested role, wallet (shortened), status, actions.
- Detail panel when selected: email, full wallet, on-chain auth button when prepared.

### Actions — step by step

#### A) Details

1. Click **Details**.
2. Selected user panel opens (no API write).

#### B) Approve

**When:** `PENDING_APPROVAL` and wallet already linked.

1. Click **Approve**.
2. `POST /participants/:id/approve`.
3. Backend requires `walletAddress`; sets `accountStatus = APPROVED_PENDING_CHAIN`.
4. Returns `nextStep` for contract call `authorizeParticipant` with args `{ participant, role }` (`ON_CHAIN_ROLE` map: MANUFACTURER=2, DISTRIBUTOR=3, RETAILER=4).
5. UI message: approved in database; complete on-chain next.

**Mongo:** yes (`users`). **Blockchain:** not yet. **MetaMask:** not yet.

**If wallet not linked:** backend error — participant must link wallet first.

#### C) Reject

1. Click **Reject** → confirmation dialog (**Cancel** / **Confirm**).
2. Confirm → `POST /participants/:id/reject` with reason (UI uses `'Rejected by admin'`).
3. Sets `REJECTED` + `rejectionReason`.

**Mongo:** yes. **Chain:** no. **MetaMask:** no.

#### D) Prepare on-chain auth

**When:** `APPROVED_PENDING_CHAIN`.

1. Click **Prepare on-chain auth** (calls approve endpoint again to refresh `nextStep`).
2. Click **Sign authorizeParticipant in MetaMask**.
3. MetaMask sends `authorizeParticipant(participant, role)` from admin wallet.
4. After mine: `POST /participants/:id/confirm-onchain` with `{ txHash, adminWallet }`.
5. Backend verifies receipt + `ParticipantAuthorized` event + on-chain authorization; sets `ACTIVE` and `onChainAuthorizeTxHash`; records `blockchainTransactions`.

**Mongo:** yes. **Blockchain:** yes. **MetaMask:** yes.

### Expected success

Participant status **ACTIVE**; they can perform ACTIVE-gated product/transfer APIs.

### Common errors

| Error / UI | Meaning |
|------------|---------|
| Must link wallet before approval | No `walletAddress` |
| Wrong network / NotAuthorized | Admin MetaMask not contract owner / wrong chain |
| Tx rejected | User cancelled MetaMask |
| Event mismatch / verification fail | Wrong tx or contract; Hardhat restarted without redeploy sync |

---

## 7. Participant directory (used inside product transfers)

Admin does not have a dedicated “Directory” page. Directory API `GET /participants/directory` powers the **ParticipantSelector** when an owner initiates a transfer on product detail.

**Filters in API:** ACTIVE, has wallet, not ADMIN, not self. Used by manufacturers/distributors/retailers who own a product.

---

## 8. Product management (`/app/admin/products`)

**Sidebar:** All products  

- Grid of every product from `GET /products` (mode `all`).
- Click card → `/app/products/:publicProductId`.
- Admin can read metadata, history, transfers list, QR if `REGISTERED`.
- Admin typically **does not** see transfer initiate UI unless they are `currentOwnerUserId` and ACTIVE.

**Mongo:** read. **MetaMask:** only if admin triggers a transfer as owner (unusual).

---

## 9. Transfer management (`/app/admin/transfers`)

**Sidebar:** Transfers  

- Aggregates transfers by listing all products then `GET /products/:id/transfers` for each.
- Shows product id, from/to wallets (short), status, initiation/receipt tx shorts.
- Links to product detail.
- **Read-only** — no receive/cancel buttons here.

---

## 10. Transaction monitoring (`/app/admin/transactions`)

**Sidebar:** Tx monitor  

**Purpose:** Inspect backend-verified blockchain receipts stored in `blockchainTransactions`.

**UI:**

- Search (hash/sender), type filter, status filter, **Apply filters**.
- Rows/cards: type, status, sender, block, product id, tx hash (+ Copy), timestamp.
- Pagination Previous / Next.

**API:** `GET /blockchain-transactions?q&type&status&page&limit`  

**Types in filters:** `AUTHORIZE_PARTICIPANT`, `REGISTER_PRODUCT`, `TRANSFER_INITIATE`, `TRANSFER_RECEIVE` (enum also defines revoke/cancel types that may appear if recorded elsewhere).

**Mongo:** reads `blockchainTransactions`. **MetaMask:** none on this page.

---

## 11. Product detail (shared page)

Route: `/app/products/:id` where `:id` is **publicProductId**.

Admin uses this to inspect registration status, metadata hash, wallets, QR, on-chain history timeline, transfer cards.

---

## 12. Recommended Admin operating sequence

1. Ensure Hardhat + contract + backend ready (`/health/ready`).
2. Login as ADMIN; connect MetaMask as **deployer / admin** account on chain 31337.
3. Wait for participants to register + link wallets.
4. Participants → Approve → Sign authorizeParticipant → confirm until ACTIVE.
5. After manufacturers register products and transfers occur, use All products / Transfers / Tx monitor for demos and viva evidence.

---

## 13. Feature checklist for viva

| Feature | Implemented? |
|---------|--------------|
| Approve / reject | Yes |
| On-chain authorize via MetaMask | Yes |
| Tx monitor | Yes |
| Edit participant profile | No |
| Suspend user | No |
| Revoke on-chain from UI | No |
| Cancel pending transfer from UI | No |
