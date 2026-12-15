# ChainVerify — Distributor User Manual

**Role:** `DISTRIBUTOR`  
**Goal:** Receive products from upstream owners and transfer them downstream (typically to a retailer).  
**Source:** `IncomingTransfersPage`, `ProductsListPage` (inventory), `ProductDetailPage`, `TransfersService`, contract `transferProduct` / `receiveProduct`.

---

## 1. What the Distributor can and cannot do

### Can

- Register as Distributor; link wallet; become ACTIVE after admin approve + on-chain authorize.
- Use Dashboard, Profile, Wallet.
- View **Inventory** (products where you are `currentOwnerUserId`).
- View **Incoming** transfers addressed to you; **Confirm receipt** when `AWAITING_RECEIPT` and ACTIVE.
- Open product details; view QR if REGISTERED; view history.
- **Initiate transfer** to another ACTIVE participant while you are current owner (ownership-gated).

### Cannot

- Register new products (manufacturer-only API/routes).
- Access admin pages.
- Complete a receive while not ACTIVE (button disabled; API `@RequireActive`).
- Cancel a pending transfer from the UI (**NOT IMPLEMENTED**).
- Force ownership without MetaMask `receiveProduct` + backend confirm.

---

## 2. Registration → approval → login

Same pattern as Manufacturer:

1. `/register` → role Distributor → `PENDING_APPROVAL`.
2. `/app/wallet` → Connect MetaMask → sign challenge → wallet linked.
3. Admin Approves → `APPROVED_PENDING_CHAIN` → Admin MetaMask `authorizeParticipant` → `ACTIVE`.
4. `/login` anytime with email/password (JWT). Pending users may log in to finish wallet linking.

---

## 3. Dashboard (`/app`)

Cards: Owned products, Incoming transfers count, Wallet linked, Status.  
Quick link: **Confirm incoming receipts** → `/app/incoming`.

---

## 4. Profile and wallet

- Profile: read-only.
- Wallet: connect / verify / wrong-network switch — identical shared component. Prefer the same Hardhat/test account that admin authorized on-chain.

---

## 5. Receiving a product (Incoming)

**Route / nav:** Incoming → `/app/incoming`

### Difference: receive vs initiate

| | **Receive** | **Initiate transfer** |
|--|-------------|------------------------|
| Who | You are **recipient** | You are **current owner** |
| Page | Incoming | Product detail |
| On-chain | `receiveProduct` | `transferProduct` |
| Result | You become `currentOwner` | Sets `pendingOwner` only |

### How to identify the sender

On each incoming card:

- Product link (`publicProductId`)
- **From** shortened `senderWallet`
- Status badge (`AWAITING_RECEIPT` or `PENDING_BLOCKCHAIN`)

Click the product id to open detail for full metadata, hash, history.

### Confirm receipt — step by step

1. Ensure ACTIVE + correct MetaMask account (your authorized wallet) on chain 31337.
2. On Incoming, click **Confirm receipt**.
3. Frontend loads product + contract address (`GET /health/blockchain`).
4. MetaMask opens for `receiveProduct(onChainProductId)`.
5. After mined: `POST /transfers/:transferMongoId/confirm-receipt` `{ txHash }`.
6. Backend checks `ProductReceived`, on-chain owner matches you; sets transfer `COMPLETED`; updates product ownership; clears pending fields; records blockchain tx.

**Mongo:** `transfers`, `products`, `blockchainTransactions`.  
**Blockchain:** ownership moves.  
**Expected UI:** “Backend verified receipt. Ownership updated.”

### If you do not receive a pending transfer

- Transfer remains `AWAITING_RECEIPT` in Mongo.
- On-chain `pendingOwner` stays set; previous owner cannot start another transfer until cleared (contract `TransferPending`).
- UI cancel is **NOT IMPLEMENTED**; contract supports `cancelPendingTransfer` for owner/admin only via other tooling.

### Common receive errors

| Issue | Cause |
|-------|-------|
| Button disabled | Not ACTIVE |
| NotPendingOwner | Wrong MetaMask account |
| Transfer not listed | Still PENDING_BLOCKCHAIN (sender failed confirm) or not addressed to you |
| Backend verification fail | Wrong tx / RPC / restarted chain without matching DB |

---

## 6. Inventory (`/app/inventory`)

**Nav:** Inventory  

Shows products you currently own (`currentOwnerUserId`). Cards link to product detail.

After a successful receive, the product should appear here.

---

## 7. Outgoing transfer to retailer (or any eligible participant)

1. Open product from Inventory → detail.
2. If owner + REGISTERED + ACTIVE, use **Initiate transfer**.
3. Search directory; pick ACTIVE retailer (or other eligible user).
4. **Transfer via MetaMask** → approve `transferProduct`.
5. Backend confirm-initiation → recipient sees Incoming.

There is **no separate “Outgoing transfers” page** — status is on product detail transfer list and admin Transfers overview.

ParticipantSelector does **not** force role=RETAILER; any eligible ACTIVE non-admin directory entry can be chosen (implementation fact).

---

## 8. Product traceability

On product detail:

- Metadata + metadata hash
- Registration tx
- On-chain history timeline
- Transfer list with statuses and wallets

Public customers use `/verify` (no login). Distributors use authenticated history for richer internal view.

---

## 9. Transaction status meanings (transfers)

| Status | Meaning |
|--------|---------|
| `PENDING_BLOCKCHAIN` | Mongo transfer created; initiation tx not yet backend-confirmed |
| `AWAITING_RECEIPT` | On-chain pending owner set; waiting for recipient |
| `COMPLETED` | Receipt confirmed; ownership updated |
| `FAILED` / `CANCELLED` | Enum exists; cancel path not wired in UI |

---

## 10. Logout

Header **Logout**.

---

## 11. Practical demo sequence (Distributor)

1. Become ACTIVE with authorized wallet.  
2. Wait for manufacturer transfer.  
3. Incoming → Confirm receipt.  
4. Inventory → open product → transfer to retailer.  
5. Wait for retailer receive.  
6. Confirm you no longer own the product in Inventory.
