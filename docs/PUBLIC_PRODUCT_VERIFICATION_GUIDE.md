# ChainVerify — Public Product Verification Guide

**Audience:** Ordinary customers and viva demonstrators  
**Login required:** No  
**Routes:** `/verify`, `/verify/:id`  
**API:** `GET /api/v1/products/:publicProductId/verify` (`@Public()`)

---

## 1. What verification means (and does not mean)

### What it verifies

- That a **public product ID** exists in MongoDB.
- That registration reached a state where on-chain data can be compared.
- That the **stored metadata hash** matches the **on-chain metadata hash** (when chain is available).
- Additional context: current owner wallet, history events (when returned as AUTHENTIC path), and a row in `verificationLogs`.

### What it does **not** prove

- That the physical item in your hand is genuine or untampered.
- That off-chain Mongo metadata fields were re-hashed at verify time — **implemented verify compares the already-stored `metadataHash` to chain**, it does **not** recompute SHA-256 from metadata fields on each verify (code fact as of this documentation).

Speak carefully in viva: “We verify the **recorded digital identity and custody history**.”

---

## 2. How a customer opens verification

### Option A — Type the product ID

1. Open `/verify` from the public header (**Verify**) or landing CTA **Verify a product**.
2. Enter **Public product ID** (example shape: `CV-1796827946070-db593d`).
3. Click **Verify**.

### Option B — Open a QR link

QR encodes: `{appUrl}/verify/{encodeURIComponent(publicProductId)}`  
Example default: `http://127.0.0.1:5173/verify/CV-…`

Opening the link loads `/verify/:id` and auto-runs verification.

### Option C — Camera scan

1. On `/verify`, click **Scan QR with camera**.
2. Allow camera permission.
3. Point at QR; scanner stops on success and runs verify.
4. **Stop scanner** cancels.

If camera fails: use manual ID entry (error explains allow camera or type ID).

**MetaMask:** never required for public verify.

---

## 3. What the UI shows

### Inputs

- Public product ID field
- Verify button
- QR scanner card

### Loading

“Checking product and blockchain…”

### Success / result card

- Public product ID
- **StatusBadge** with result enum text
- If result is **AUTHENTIC**:
  - Name, manufacturer, batch
  - Metadata hash
  - Current owner wallet
  - **History** timeline (`ProductTimeline`)
- Otherwise: explanation with backend result; may show stored vs on-chain hashes when provided

---

## 4. Verification results (enum)

From backend `VerificationResult`:

| Result | Plain meaning |
|--------|----------------|
| `AUTHENTIC` | Product found; hash comparison / chain checks succeeded per service rules |
| `NOT_FOUND` | No Mongo product for that public id |
| `NOT_REGISTERED` | Product exists but not successfully registered on-chain yet |
| `HASH_MISMATCH` | Stored hash does not match on-chain hash |
| `BLOCKCHAIN_UNAVAILABLE` | RPC/contract read failed so authenticity cannot be confirmed from chain |

Each verify attempt can write **`verificationLogs`** (result, hashes, owner, timestamp).

---

## 5. Backend flow (simplified)

1. Look up product by `publicProductId`.
2. If missing → `NOT_FOUND`.
3. Read on-chain product via blockchain service.
4. Compare **stored** `metadataHash` with on-chain hash.
5. Return result + metadata (for authentic path) + optional history.
6. Persist verification log.

**Mongo:** read `products`; write `verificationLogs`.  
**Blockchain:** read-only views / logs.  
**MetaMask:** no.

---

## 6. Interpreting AUTHENTIC

Means: the system’s stored digital fingerprint for that product ID matches what the smart contract holds for the derived on-chain id, and the service classified the product as authentic under current rules.

It does **not** mean “impossible to counterfeit the box.”

---

## 7. Failure scenarios for demos

| Situation | Likely result / UX |
|-----------|--------------------|
| Typo / unknown ID | `NOT_FOUND` / error banner |
| Product created but MetaMask register not confirmed | `NOT_REGISTERED` |
| Hash differs on chain vs DB | `HASH_MISMATCH` |
| Hardhat stopped / wrong RPC | `BLOCKCHAIN_UNAVAILABLE` or API error |
| QR points to wrong app URL | Scan may open wrong host — fix `VITE_APP_URL` |
| Camera denied | Scanner error; type ID manually |

---

## 8. SHA-256 in the customer story

- At **registration**, manufacturer metadata (+ product id) is SHA-256 hashed; that digest is stored and written on-chain as `bytes32`.
- At **verify**, the app checks consistency of that recorded hash with chain (see §1 for recompute caveat).
- SHA-256 is a **fingerprint**, not encryption, and not a physical authenticity sensor.

---

## 9. Supply-chain history on the public page

When AUTHENTIC, the History section lists on-chain oriented events (names, block numbers, tx hashes, args JSON). Customers can see custody-related events that the backend returns — useful to show manufacturer → distributor → retailer progression in a demo.

---

## 10. Customer journey checklist

1. Buy / receive product with printed QR (from retailer inventory QR download).  
2. Scan or type public product ID on `/verify`.  
3. Read badge: prefer **AUTHENTIC**.  
4. Optionally inspect manufacturer/batch and history.  
5. If not authentic, contact seller — do not assume physical proof from this screen alone.
