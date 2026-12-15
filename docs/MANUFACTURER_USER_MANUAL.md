# ChainVerify — Manufacturer User Manual

**Role:** `MANUFACTURER`  
**Goal:** Register product metadata, record it on the blockchain, generate QR codes, and transfer custody to the next participant.  
**Source:** `RegisterProductPage`, `ProductsListPage`, `ProductDetailPage`, `ProductsService`, `SupplyChain.registerProduct`.

---

## 1. What the Manufacturer can and cannot do

### Can

- Register an account as Manufacturer.
- Log in while pending; link MetaMask wallet; wait for admin approval + on-chain authorization.
- When **ACTIVE**: open **Register product** and **My products**.
- Create product in MongoDB; sign `registerProduct` in MetaMask; confirm registration.
- View product details, QR (after `REGISTERED`), history, transfers.
- Initiate transfer to another ACTIVE participant with a wallet (if still current owner).
- Deep-link to `/app/inventory` or `/app/incoming` (routes allow MANUFACTURER) — **not shown in sidebar**.

### Cannot

- Approve other participants (admin only).
- Register products while not `ACTIVE` (frontend `requireActive` → `/app/pending`; backend also rejects).
- Change metadata after registration (no update API / contract function).
- Force a recipient to accept a transfer (recipient must call `receiveProduct`).

---

## 2. Registration and approval (beginner path)

### Step A — Create account

1. Open `/register`.
2. Enter **Name**, **Email**, **Password** (min 8), **Requested role** = Manufacturer.
3. Click **Create account**.
4. `POST /auth/register` creates user:
   - `role` = `MANUFACTURER`
   - `accountStatus` = `PENDING_APPROVAL`
   - `walletAddress` = null
5. You are logged in and land on `/app`.

**Mongo:** `users` insert. **Chain:** no. **MetaMask:** no.

### Step B — Link wallet

1. Open **Wallet** (`/app/wallet`) or use Connect on header/pending page.
2. Click **Connect MetaMask** → approve account → switch to ChainVerify Local if asked → **sign** the challenge message.
3. Backend stores your wallet on the user document.

**Why required:** Admin cannot approve without a linked wallet; on-chain role is tied to that address.

### Step C — Wait for Admin

Admin must:

1. Approve you → status `APPROVED_PENDING_CHAIN`.
2. Sign `authorizeParticipant` with admin MetaMask → status `ACTIVE`.

Until ACTIVE, **Register product** / **My products** redirect to `/app/pending`.

---

## 3. Login

`/login` → email/password → `POST /auth/login` → JWT → `/app`.

Pending users **can** log in (backend does not block non-ACTIVE logins).

---

## 4. Dashboard (`/app`)

Cards (after load):

- Owned products
- Incoming transfers (count of `AWAITING_RECEIPT` where you are recipient)
- Wallet linked Yes/No
- Status text

Quick links: **Manage wallet**; **Register product** (shown for MANUFACTURER).

**APIs:** `GET /products`, plus transfer lists for owned/pending products.

---

## 5. Profile and wallet

- **Profile** (`/app/profile`): read-only identity fields.
- **Wallet** (`/app/wallet`): same connect/challenge/sign/verify flow as Admin (see Admin manual §5). Button may show **Verified** when MetaMask matches backend-linked address.

---

## 6. Product registration (complete detail)

**Route:** `/app/manufacturer/register`  
**Nav label:** Register product  
**Guards:** MANUFACTURER + ACTIVE  

### Fields the form requires

| Field | User enters | Validation |
|-------|-------------|------------|
| Product name | Free text | min 2 chars |
| Manufacturer | Free text (company name string) | min 2 |
| Batch number | Free text | min 1 |
| Manufacturing date | Date input | must match `YYYY-MM-DD…` |
| Description | Textarea | min 2 |

Click **Create & register on-chain**.

### What happens (exact pipeline)

#### 1) Backend create — `POST /products`

Backend (`ProductsService.create`) checks ACTIVE manufacturer + wallet, then:

1. Generates **`publicProductId`** = `CV-{Date.now()}-{randomBytes(3).toString('hex')}`.
2. Builds metadata object including that product id.
3. Computes **SHA-256** over canonical JSON (sorted keys, trimmed fields, normalized date) via `@chainverify/shared` `hashProductMetadata`.
4. Converts hash to **`metadataHash`** = `0x` + 64 hex (`metadataHashToBytes32`).
5. Derives **`onChainProductId`** = `ethers.id(publicProductId)` (**keccak256**, not SHA-256).
6. Inserts Mongo `products` with:
   - metadata fields
   - `metadataHash`, `onChainProductId`, `publicProductId`
   - manufacturer/current owner = you + your wallet
   - `registrationStatus` = `PENDING_BLOCKCHAIN`
7. Returns contract call info: `registerProduct(onChainProductId, metadataHash)`.

**Mongo:** yes. **Blockchain:** not yet. **MetaMask:** next.

#### 2) MetaMask — `registerProduct`

Frontend `sendContractTx(contract, 'registerProduct', [productId, metadataHash])`.

You approve gas on ChainVerify Local. Contract requires caller authorized **and** role MANUFACTURER; stores product with manufacturer = currentOwner = msg.sender.

#### 3) Backend confirm — `POST /products/:publicProductId/confirm-registration`

Body: `{ txHash }`.

Backend verifies receipt + `ProductRegistered` event + on-chain hash/owner; sets:

- `registrationStatus` = `REGISTERED`
- `registrationTxHash` = hash  
Also upserts `blockchainTransactions`.

UI: “Backend verified registration. Product is REGISTERED.”  
Optional **Open product details**.

### What SHA-256 covers

Included in the hashed canonical payload: **public product id** + productName + manufacturer + batchNumber + manufacturingDate + productDescription.

**SHA-256 does not** encrypt data, hide metadata, or prove a physical phone is genuine. It fingerprints the **digital metadata** so later on-chain comparison can detect mismatch of the stored hash vs chain.

### What is on blockchain

- `bytes32` product id (keccak of public id)
- `bytes32` metadataHash (SHA-256 bytes32)
- manufacturer address, currentOwner, timestamps/flags inside contract struct
- Event `ProductRegistered`

Plaintext metadata lives in **Mongo**, not in the contract.

---

## 7. My products (`/app/manufacturer/products`)

**Nav:** My products  

Lists products where `manufacturerUserId` = you (from full `GET /products` filtered in UI).

**Note:** After you transfer ownership away, the product may **disappear from this list** (filter is manufacturer id — wait: mode `mine` filters `manufacturerUserId`, so manufactured products still show even if ownership transferred). Confirmed from frontend docs: `mine` → manufacturerUserId. So My products = products you manufactured, not necessarily currently own.

Inventory (current owner) is `/app/inventory` — no nav for manufacturer.

Click a card → product detail.

---

## 8. Product detail, QR, history

**Route:** `/app/products/:publicProductId`

Shows description, batch, dates, manufacturer/owner wallets (short), metadata hash, registration tx, status badge.

**QR:** only if `REGISTERED`. Encodes  
`{appUrl}/verify/{encodeURIComponent(publicProductId)}`  
Buttons: **Download PNG**, **Print**.

**History:** `GET /products/:id/history` → timeline of on-chain events.  
**Transfers:** `GET /products/:id/transfers`.

---

## 9. Transfer initiation (outgoing)

**When UI shows:** you are `currentOwnerUserId` AND `REGISTERED` AND your `accountStatus === ACTIVE`.

1. Open product detail.
2. Under **Initiate transfer**, search recipient via ParticipantSelector (`GET /participants/directory`).
3. Select ACTIVE recipient (not admin, not yourself).
4. Click **Transfer via MetaMask**.

### Pipeline

1. `POST /products/:publicProductId/transfers` `{ recipientUserId }`  
   - Creates `transfers` row `PENDING_BLOCKCHAIN`  
   - Returns `transferProduct` args
2. MetaMask `transferProduct(onChainProductId, newOwnerWallet)` → sets **pendingOwner** on-chain (ownership not final yet).
3. `POST /transfers/:mongoTransferId/confirm-initiation` `{ txHash }`  
   - Expects `ProductTransferInitiated`  
   - Transfer → `AWAITING_RECEIPT`  
   - Product pending owner fields set

**Recipient** must complete Incoming → Confirm receipt.

If they never receive: transfer stays awaiting; on-chain `pendingOwner` remains until receive or cancel. **Cancel from UI is NOT IMPLEMENTED** (contract has `cancelPendingTransfer`).

---

## 10. Incoming transfers

Manufacturer can receive products (e.g. returns) via `/app/incoming` if deep-linked. Same **Confirm receipt** flow as Distributor (MetaMask `receiveProduct` + backend confirm). Not linked in manufacturer sidebar.

---

## 11. Logout

Header **Logout** clears session.

---

## 12. Common manufacturer errors

| Problem | Cause / fix |
|---------|-------------|
| Redirected to Pending | Not ACTIVE yet |
| Create product 403 | Not ACTIVE / wrong role / no wallet |
| MetaMask NotManufacturer / NotAuthorized | Wallet not authorized on-chain or wrong account |
| Registration stuck PENDING_BLOCKCHAIN | Confirm step failed or tx wrong — check backend logs / tx monitor (admin) |
| Cannot see QR | Status not REGISTERED |
| Directory empty | No other ACTIVE wallet-linked non-admin users |

---

## 13. Success checklist

1. ACTIVE + Verified wallet matching authorized address.  
2. Product REGISTERED with QR.  
3. Transfer shows AWAITING_RECEIPT for recipient.  
4. After they receive, you are no longer current owner; history shows transfer events.
