# Blockchain Workflow (Phase 2)

Backend uses a **read-only** `JsonRpcProvider`. Users/admins sign with MetaMask (Phase 3 UI). Local smoke uses Hardhat keys **outside** the API.

## Participant activation

1. Register → `PENDING_APPROVAL`
2. `POST /wallets/challenge` + `POST /wallets/verify` (signature)
3. Admin `POST /participants/:id/approve` → `APPROVED_PENDING_CHAIN`
4. Admin MetaMask: `authorizeParticipant`
5. `POST /participants/:id/confirm-onchain` verifies receipt + `ParticipantAuthorized` → `ACTIVE`

## Product registration

1. ACTIVE manufacturer `POST /products` → pending DB row + `registerProduct` args
2. MetaMask `registerProduct(productId, metadataHash)`
3. `POST /products/:id/confirm-registration` verifies `ProductRegistered` + on-chain state → `REGISTERED`

## Transfer

1. Owner `POST /products/:id/transfers`
2. MetaMask `transferProduct` → confirm-initiation (`ProductTransferInitiated`)
3. Recipient MetaMask `receiveProduct` → confirm-receipt (`ProductReceived`)
4. Mongo ownership updates only after verified receipt

## Hashing

- **SHA-256**: immutable product metadata → `bytes32` metadataHash
- **Keccak-256** (`ethers.id`): public product ID → on-chain `bytes32` productId
