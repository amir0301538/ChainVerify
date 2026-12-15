# ChainVerify — Retailer User Manual

**Role:** `RETAILER`  
**Goal:** Receive finished custody of products for retail, hold inventory, and support customer verification via QR / public product ID.  
**Source:** Same app shell as Distributor (`inventory`, `incoming`, `ProductDetailPage`); role guards treat RETAILER like DISTRIBUTOR for routes.

---

## 1. What the Retailer can and cannot do

### Can

- Register as Retailer; link wallet; become `ACTIVE` after admin approval + on-chain authorization.
- Use Dashboard, Profile, Wallet, Inventory, Incoming.
- Confirm incoming transfers (`receiveProduct` + backend).
- View product details, QR codes (when `REGISTERED`), and history.
- **Initiate a further transfer** if still the current owner (UI is ownership-gated; **not** blocked by retailer role).
- Log out.

### Cannot

- Register new products (manufacturer API only).
- Access Admin pages or manufacturer register/my-products routes.
- Receive while not `ACTIVE`.
- Edit product metadata.
- Verify products “as retailer-only magic” — verification is the **public** `/verify` flow (no login required for customers).

**Important for viva:** Retailer is often the **last recorded supply-chain owner** before a customer scans the QR. That is an operational convention. The code still allows a retailer-owner to transfer again.

---

## 2. Registration, approval, login

1. `/register` → Requested role **Retailer** → account `PENDING_APPROVAL`.
2. Login works even while pending.
3. **Wallet** → Connect MetaMask → sign challenge → backend links wallet.
4. Admin **Approve** → `APPROVED_PENDING_CHAIN`.
5. Admin MetaMask **authorizeParticipant** → `ACTIVE`.
6. Use `/login` thereafter for JWT sessions.

---

## 3. Dashboard (`/app`)

Same non-admin cards: owned products, incoming count, wallet linked, status.  
Quick link **Confirm incoming receipts** → `/app/incoming`.

---

## 4. Profile and wallet

- Profile read-only.
- Wallet management identical to other roles. Use the same address admin authorized on-chain.

---

## 5. Incoming transfers — becoming the owner

**Nav:** Incoming → `/app/incoming`

1. Find transfer with your product id and sender wallet.
2. Optionally open product detail to inspect metadata / history before accepting.
3. When status is `AWAITING_RECEIPT` and you are ACTIVE, click **Confirm receipt**.
4. MetaMask: `receiveProduct`.
5. Backend: `POST /transfers/:id/confirm-receipt` → transfer `COMPLETED`, you become `currentOwnerUserId` / `currentOwnerWallet`.

Until you confirm, the previous owner still holds current ownership on-chain; you are only `pendingOwner`.

---

## 6. Inventory and product details

**Nav:** Inventory → `/app/inventory`  

Lists products you own. Open a product:

- See metadata, hashes, registration tx.
- **Product QR** (Download PNG / Print) — customers will scan this.
- History and transfer list.

QR URL form: `{appUrl}/verify/{publicProductId}`.

---

## 7. Product verification (customer-facing)

Retailer does **not** need a special “verify” menu item inside `/app`. For demos:

- Open public site `/verify`, or
- Scan the product QR (lands on `/verify/:id`).

See **`PUBLIC_PRODUCT_VERIFICATION_GUIDE.md`**.

Retailer role does not change verification math; anyone can call the public verify API.

---

## 8. Outgoing transfer (optional)

If the retailer still owns the product and is ACTIVE:

1. Product detail → Initiate transfer → pick directory recipient → **Transfer via MetaMask**.
2. Recipient must confirm on Incoming.

There is no dedicated “sell to customer on-chain” checkout — customers are **public verifiers**, not blockchain participants in this app.

---

## 9. Transaction history

- Per-product transfer cards + timeline on product detail.
- Admin Tx monitor shows system-wide confirmed txs (retailer cannot open that page).

---

## 10. Logout

Header **Logout**.

---

## 11. Retailer as “final participant” (conceptual)

In the academic story:

1. Manufacturer registers and transfers.
2. Distributor receives and transfers.
3. Retailer receives — last **authorized role** holding ownership.
4. Customer scans QR — **no account**, verifies digital record.

Clarify in viva: blockchain proves custody among **authorized wallets**, and metadata hash integrity — not that the physical box is unforgeable.

---

## 12. Common retailer issues

| Symptom | Fix |
|---------|-----|
| Incoming empty | Upstream never initiated or confirm-initiation failed |
| Confirm disabled | Account not ACTIVE |
| NotPendingOwner | Wrong MetaMask account |
| QR missing | Product not REGISTERED |
| Inventory empty after receive fail | Backend confirm did not run — check error banner / MetaMask rejection |
