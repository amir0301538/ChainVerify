# ChainVerify — Complete Product Lifecycle

**Purpose:** One end-to-end story tying roles, dashboards, APIs, MongoDB, MetaMask, and blockchain.  
**Illustrative product (fiction):** Samsung Galaxy Smartphone  
**Illustrative orgs:** ABC Manufacturing → XYZ Distribution → City Electronics → ordinary customer  

> **Labeling:** Org names and the phone model are **examples for teaching**. IDs, hashes, and tx hashes in a real run will differ. Behaviors below match the **implemented** code.

---

## Actors and prep

| Actor | Role in app | Needs |
|-------|-------------|-------|
| ChainVerify Admin | `ADMIN` | Seeded account; MetaMask = contract owner on 31337 |
| ABC Manufacturing | `MANUFACTURER` | Registered user + linked wallet → ACTIVE |
| XYZ Distribution | `DISTRIBUTOR` | Same |
| City Electronics | `RETAILER` | Same |
| Customer | Public | Browser only |

Assume Hardhat node running, `SupplyChain` deployed, backend + frontend up, health ready.

---

## Step 1 — Admin ensures participants can work

### 1a. Participants register

Each of ABC / XYZ / City:

- Page: `/register`
- Enter name, email, password, role
- API: `POST /auth/register`
- Mongo: `users` with `PENDING_APPROVAL`
- MetaMask: no
- Chain: no

### 1b. Participants link wallets

- Page: `/app/wallet`
- Button: **Connect MetaMask** → sign challenge
- APIs: `POST /wallets/challenge`, `POST /wallets/verify`
- Mongo: `walletChallenges`, `users.walletAddress`
- MetaMask: connect + sign
- Chain: no

### 1c. Admin approves

- Page: `/app/admin/participants`
- Button: **Approve**
- API: `POST /participants/:id/approve`
- Mongo: `accountStatus = APPROVED_PENDING_CHAIN`
- MetaMask: no
- Chain: no

### 1d. Admin authorizes on-chain

- Same page: **Sign authorizeParticipant in MetaMask**
- Contract: `authorizeParticipant(wallet, role)`
- API: `POST /participants/:id/confirm-onchain`
- Mongo: `ACTIVE`, `onChainAuthorizeTxHash`; `blockchainTransactions`
- MetaMask: yes (admin)
- Chain: yes — role stored in `_roles`

**Next participant sees:** status ACTIVE; manufacturer can open Register product.

---

## Step 2 — Manufacturer registers “Samsung Galaxy Smartphone”

### Who / page

ABC Manufacturing → `/app/manufacturer/register`

### Data entered (example)

- Product name: `Samsung Galaxy Smartphone`
- Manufacturer: `ABC Manufacturing`
- Batch: `BATCH-2026-01`
- Date: `2026-12-01`
- Description: `Demo handset for ChainVerify lifecycle`

### Click **Create & register on-chain**

#### Backend create

- API: `POST /products`
- Generates `publicProductId` e.g. `CV-1733…-a1b2c3`
- SHA-256 metadata → `metadataHash` (`0x`…)
- `onChainProductId` = keccak(`publicProductId`) via `ethers.id`
- Mongo product `PENDING_BLOCKCHAIN`
- Returns MetaMask args

#### MetaMask

- `registerProduct(onChainProductId, metadataHash)`
- Chain stores product; event `ProductRegistered`

#### Backend confirm

- API: `POST /products/:publicProductId/confirm-registration` `{ txHash }`
- Mongo: `REGISTERED` + `registrationTxHash`
- Tx monitor row type `REGISTER_PRODUCT`

**QR becomes available** on product detail.

**Next:** ABC owns the product digitally.

---

## Step 3 — Manufacturer transfers to distributor

### Who / page

ABC → `/app/products/{publicProductId}` → Initiate transfer  
Select XYZ from directory → **Transfer via MetaMask**

| Layer | What happens |
|-------|----------------|
| API initiate | `POST /products/:id/transfers` `{ recipientUserId }` → transfer `PENDING_BLOCKCHAIN` |
| MetaMask | `transferProduct(productId, xyzWallet)` → `pendingOwner = XYZ` |
| API confirm | `POST /transfers/:mongoId/confirm-initiation` → `AWAITING_RECEIPT`; product pending fields |
| Mongo | `transfers`, `products`, `blockchainTransactions` |
| Chain | Pending transfer; **currentOwner still ABC** |

**XYZ sees:** Incoming card for that product.

---

## Step 4 — Distributor receives

### Who / page

XYZ → `/app/incoming` → **Confirm receipt**

| Layer | What happens |
|-------|----------------|
| MetaMask | `receiveProduct(onChainProductId)` |
| API | `POST /transfers/:id/confirm-receipt` |
| Mongo | transfer `COMPLETED`; owner = XYZ |
| Chain | `currentOwner = XYZ`; pending cleared; `ProductReceived` |

**XYZ Inventory** now lists the phone. ABC no longer current owner.

---

## Step 5 — Distributor transfers to retailer

Same pattern as Step 3, XYZ → City Electronics:

- Product detail → initiate → MetaMask `transferProduct` → confirm-initiation  
- City sees Incoming `AWAITING_RECEIPT`

---

## Step 6 — Retailer receives

Same as Step 4 for City Electronics.

City is now **currentOwner** — typical “final participant” before customer verify.

---

## Step 7 — Customer verifies

### Who / page

Customer → scan QR or `/verify` → enter public product ID → **Verify**

| Layer | What happens |
|-------|----------------|
| API | `GET /products/:id/verify` (public) |
| Mongo | read product; write `verificationLogs` |
| Chain | read hash / registration state |
| MetaMask | no |
| UI | Prefer badge **AUTHENTIC** + metadata + history |

Customer interprets digital authenticity of the **recorded** product identity and custody history.

---

## Lifecycle diagram (logical)

```
Register users → Link wallets → Admin approve → Admin authorizeParticipant
        ↓
Manufacturer POST /products → registerProduct → confirm-registration (REGISTERED + QR)
        ↓
transferProduct (M→D) → receiveProduct (D)
        ↓
transferProduct (D→R) → receiveProduct (R)
        ↓
Public GET /verify → AUTHENTIC?
```

---

## Per-step cheat sheet

| Step | Actor | Page | MetaMask? | Mongo writes? | Chain write? |
|------|-------|------|-----------|---------------|--------------|
| Register | M/D/R | `/register` | No | users | No |
| Link wallet | M/D/R | `/app/wallet` | Sign | users, challenges | No |
| Approve | Admin | participants | No | users status | No |
| Authorize | Admin | participants | Yes | users, txs | Yes |
| Create product | M | register | Then yes | products | After confirm |
| Transfer init | Owner | product detail | Yes | transfers, products | Yes pending |
| Receive | Recipient | incoming | Yes | transfers, products | Yes ownership |
| Verify | Public | `/verify` | No | verificationLogs | Read |

---

## Distinguishing example vs implementation

- Phone brand/names: **illustrative**.
- Exact button labels, routes, API paths, statuses, contract function names: **from code**.
- `SUSPENDED`, UI revoke/cancel: **not implemented** even if mentioned in older narratives.
