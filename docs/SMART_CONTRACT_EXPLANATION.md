# Smart Contract Explanation — `SupplyChain.sol`

**Path:** `blockchain/contracts/SupplyChain.sol`  
**Solidity:** `^0.8.28`  
**Base:** OpenZeppelin `Ownable` (deployer = contract owner / admin)

## Purpose

The contract is the on-chain source of truth for:

1. Which addresses are authorized supply-chain participants and their roles.
2. Which products exist, their metadata hash, manufacturer, current owner, and pending owner.
3. Two-step ownership transfer (initiate → receive).

It does **not** store full product descriptions, passwords, or JWT sessions.

## Roles (`ParticipantRole`)

`NONE`, `ADMIN`, `MANUFACTURER`, `DISTRIBUTOR`, `RETAILER`

- Constructor sets `msg.sender` as `ADMIN`.
- `authorizeParticipant(address, role)` — **onlyOwner**.
- `revokeParticipant(address)` — **onlyOwner** (cannot revoke the owner itself).

## Product registration

`registerProduct(bytes32 productId, bytes32 metadataHash)`

- Caller must be an authorized **MANUFACTURER**.
- Metadata hash must be non-zero.
- Product ID must not already exist.
- Sets manufacturer and currentOwner to the caller; emits `ProductRegistered`.

The backend computes a **SHA-256** hash of normalized product metadata off-chain, then packs it as `bytes32` for the contract. The product ID is a separate on-chain identifier (not the same as the human public product ID string used in URLs/QR).

## Ownership transfer

1. **`transferProduct(productId, newOwner)`** — current owner initiates; sets `pendingOwner`; rejects self-transfer, unauthorized recipient, or if a transfer is already pending.
2. **`receiveProduct(productId)`** — only the pending owner can accept; swaps `currentOwner` and clears pending.
3. **`cancelPendingTransfer(productId)`** — current owner or admin can cancel.

## Read helpers

- `getProduct` — full product struct fields.
- `verifyProduct` — returns `(registered, metadataHash, currentOwner)`.
- `isParticipantAuthorized` / `getParticipantRole`.

## Events (used by backend verification)

`ParticipantAuthorized`, `ParticipantRevoked`, `ProductRegistered`, `ProductTransferInitiated`, `ProductReceived`, `ProductTransferCancelled`

## What happens if metadata is modified off-chain?

If someone changes MongoDB product fields that are part of the hash input, recomputed SHA-256 will **not** match the on-chain `metadataHash`. Public verification treats that as **not authentic** (mismatch), even if the product ID still exists.

## What happens if the blockchain is unavailable?

Contract writes cannot be confirmed. Backend confirmation endpoints fail. Public verification cannot trustably compare against chain state and must not claim success based on MongoDB alone.

## Local deployment note

Hardhat’s in-memory chain resets when the node process stops. Always redeploy and run `scripts/sync-deployment.ps1` so frontend and backend use the **current** contract address.
