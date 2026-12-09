# Database Design

ChainVerify uses **MongoDB Atlas** with **Mongoose**. Database name defaults to `chainverify`.

Blockchain is **not** a substitute for this database. MongoDB holds accounts, rich metadata, and workflow state; the chain holds hashes and ownership addresses.

## Collections

### `users`

| Field | Notes |
|-------|-------|
| `name`, `email` | Email unique |
| `passwordHash` | bcrypt cost 12 — never plaintext |
| `requestedRole`, `role` | ADMIN / MANUFACTURER / DISTRIBUTOR / RETAILER |
| `accountStatus` | PENDING_APPROVAL → APPROVED_PENDING_CHAIN → ACTIVE (or REJECTED / SUSPENDED) |
| `walletAddress` | Partial unique index when set |
| `onChainAuthorizeTxHash` | Set after admin on-chain authorization confirmation |

### `products`

| Field | Notes |
|-------|-------|
| `publicProductId` | Human/QR-facing ID (unique) |
| `onChainProductId` | bytes32-style id used on contract (unique) |
| `metadata` | Product fields used for hashing |
| `metadataHash` | SHA-256 hex from `@chainverify/shared` |
| Owners | Manufacturer / current / pending refs + wallet addresses |
| `registrationStatus` | Advances after MetaMask tx + backend confirm |
| `registrationTxHash` | Confirmed registration transaction |

### `transfers`

Tracks two-step ownership moves: initiation and receipt statuses, sender/recipient, sparse-unique initiation/receipt tx hashes.

### `blockchainTransactions`

Verified receipts recorded by the backend. Unique `txHash`. Indexed for admin listing by type, status, sender, timestamp. Fields include type, sender, contract address, chain ID, block number, status, related product/transfer, timestamp.

### `verificationLogs`

Audit rows for public verification attempts (result, hashes, owner snapshot, time).

### `walletChallenges`

Nonce + message + expiry. TTL index on `expiresAt`. Marked `used` before wallet link to prevent replay.

## Integrity rules

1. Unique indexes prevent duplicate emails, wallets, product IDs, and tx hashes.
2. Confirmations are **idempotent**—replaying the same successful tx hash does not create conflicting records.
3. Product ownership in MongoDB is updated only after on-chain receipt verification.
4. Directory API returns only ACTIVE users with wallets and never password hashes or secrets.
5. Do **not** wipe Atlas in demos; use isolated test emails or demo seed accounts.

## Why not store everything on-chain?

On-chain storage is expensive and awkward for searchable text, passwords, and admin workflows. Hashing + ownership on-chain plus metadata off-chain is the intentional hybrid design.
