# Database Schema (Phase 2)

MongoDB Atlas database `chainverify` (Mongoose).

## Collections

### users
Unique: `email`, partial unique `walletAddress`  
Fields: name, email, passwordHash, requestedRole, role, accountStatus, walletAddress, rejectionReason, onChainAuthorizeTxHash, timestamps

### products
Unique: `publicProductId`, `onChainProductId`  
Fields: metadata{}, metadataHash, manufacturer/current/pending owner refs + wallets, registrationStatus, registrationTxHash

### transfers
Sparse unique: initiation/receipt tx hashes  
Fields: product refs, sender/recipient, status, tx hashes

### blockchainTransactions
Unique: `txHash`  
Verified receipts/events recorded by backend

### verificationLogs
Public verify audits: result, hashes, owner, timestamp

### walletChallenges
TTL index on `expiresAt` (expireAfterSeconds: 0)

## Account statuses

`PENDING_APPROVAL` → `APPROVED_PENDING_CHAIN` → `ACTIVE` (or `REJECTED` / `SUSPENDED`)
