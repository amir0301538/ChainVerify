# ChainVerify — Dashboard Navigation Reference

**Source:** `App.tsx`, `AppLayout.tsx`, `PublicLayout`, `ProtectedRoute`, `endpoints.ts`, Nest controllers.  
**API base:** `/api/v1`  
**App shell base:** `/app`

---

## Public / customer

| Menu label | Route | Purpose | Actions | Who | APIs | Mongo | Blockchain |
|------------|-------|---------|---------|-----|------|-------|------------|
| ChainVerify (brand) | `/` | Landing | CTAs to verify/register | Anyone | — | — | — |
| About | `/about` | Static about | Read | Anyone | — | — | — |
| How it works | `/how-it-works` | Static steps | Read | Anyone | — | — | — |
| Verify | `/verify`, `/verify/:id` | Public authenticity | Enter ID, Verify, Scan QR | Anyone | `GET /products/:id/verify` | `products` read; `verificationLogs` write | Read |
| Login | `/login` | Sign in | Sign in | Anyone | `POST /auth/login` | `users` read | — |
| Register | `/register` (also mobile nav) | Sign up | Create account | Anyone (not ADMIN role) | `POST /auth/register` | `users` insert | — |

---

## Common authenticated nav (all roles)

| Menu label | Route | Purpose | Actions | Permissions | APIs | Collections | Chain |
|------------|-------|---------|---------|-------------|------|-------------|-------|
| Dashboard | `/app` | Overview cards | Links | Authenticated | `GET /products`; admin also `GET /participants`; transfers lists for non-admin | products, users, transfers (read) | — |
| Profile | `/app/profile` | View identity | Read-only | Authenticated | session / `GET /auth/me` | users | — |
| Wallet | `/app/wallet` | Link MetaMask | Connect / verify / switch network | Authenticated | `POST /wallets/challenge`, `POST /wallets/verify` | walletChallenges, users | Sign only (off-chain message) |
| *(no nav)* Pending | `/app/pending` | Waiting room | Wallet connect, back | Via `requireActive` redirect | wallet APIs | users | — |
| *(no nav)* Product detail | `/app/products/:publicProductId` | Detail / QR / transfer | View; Transfer via MetaMask if owner+ACTIVE+REGISTERED | Authenticated | products get/history; transfers; directory; confirm-initiation | products, transfers, users | `transferProduct` if initiating |

Header: **Logout** (all roles). Wallet connect button in header.

---

## Admin-only nav

| Menu label | Route | Purpose | Actions | Role | APIs | Collections | Chain / MetaMask |
|------------|-------|---------|---------|------|------|-------------|------------------|
| Participants | `/app/admin/participants` | Approvals | Details, Approve, Reject, Prepare on-chain auth, Sign authorizeParticipant | ADMIN | list, approve, reject, confirm-onchain | users, blockchainTransactions | `authorizeParticipant` |
| All products | `/app/admin/products` | Catalog | Open product cards | ADMIN | `GET /products` | products | — |
| Transfers | `/app/admin/transfers` | All transfers | Open product links | ADMIN | products list + per-product transfers | transfers, products | — |
| Tx monitor | `/app/admin/transactions` | Receipt log | Filter, paginate, copy hash | ADMIN | `GET /blockchain-transactions` | blockchainTransactions | — |

Admin **cannot** see Inventory / Incoming / manufacturer register in sidebar.

---

## Manufacturer nav

| Menu label | Route | Purpose | Actions | Guards | APIs | Collections | Chain / MetaMask |
|------------|-------|---------|---------|--------|------|-------------|------------------|
| My products | `/app/manufacturer/products` | Products you manufactured | Open detail | MANUFACTURER + ACTIVE | `GET /products` (filtered client-side) | products | — |
| Register product | `/app/manufacturer/register` | Create + on-chain register | Form submit Create & register on-chain | MANUFACTURER + ACTIVE | `POST /products`, `POST .../confirm-registration` | products, blockchainTransactions | `registerProduct` |

**Deep-link only (no sidebar):** `/app/inventory`, `/app/incoming` (routes allow MANUFACTURER).

---

## Distributor nav

| Menu label | Route | Purpose | Actions | Role | APIs | Collections | Chain / MetaMask |
|------------|-------|---------|---------|------|------|-------------|------------------|
| Inventory | `/app/inventory` | Owned products | Open detail | DISTRIBUTOR | `GET /products` filtered by owner | products | — |
| Incoming | `/app/incoming` | Pending receipts | Confirm receipt | DISTRIBUTOR | list products/transfers; confirm-receipt; health blockchain | transfers, products, blockchainTransactions | `receiveProduct` |

Outgoing transfer: via **product detail** (not a separate menu).

---

## Retailer nav

Identical structure to Distributor:

| Menu label | Route |
|------------|-------|
| Inventory | `/app/inventory` |
| Incoming | `/app/incoming` |

Same APIs and MetaMask receive/initiate-as-owner behavior.

---

## Route guard matrix

| Route pattern | Auth | Roles | requireActive |
|---------------|------|-------|---------------|
| Public routes | No | — | — |
| `/app/*` shell | Yes | any | — |
| `/app/admin/*` | Yes | ADMIN | — |
| `/app/manufacturer/*` | Yes | MANUFACTURER | Yes |
| `/app/inventory`, `/app/incoming` | Yes | DISTRIBUTOR, RETAILER, MANUFACTURER | No |

Wrong role → `/app`. Inactive + requireActive → `/app/pending` (ADMIN exempt).

---

## Backend collections ↔ menus (quick)

| UI area | Primary collections |
|---------|---------------------|
| Login/Register/Profile | `users` |
| Wallet | `users`, `walletChallenges` |
| Participants admin | `users`, `blockchainTransactions` |
| Products | `products` |
| Transfers UI | `transfers`, `products` |
| Tx monitor | `blockchainTransactions` |
| Public verify | `products`, `verificationLogs` |

---

## Contract functions ↔ UI

| UI action | Solidity function |
|-----------|-------------------|
| Admin authorize | `authorizeParticipant` |
| Register product | `registerProduct` |
| Start transfer | `transferProduct` |
| Confirm receipt | `receiveProduct` |

Not in menus: `revokeParticipant`, `cancelPendingTransfer`.
