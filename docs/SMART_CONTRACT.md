# Smart Contract — SupplyChain (Phase 2)

## Contract

`blockchain/contracts/SupplyChain.sol` (Solidity 0.8.28, OpenZeppelin `Ownable`)

Deployer is initial `ADMIN` and `owner()`.

## Roles (`ParticipantRole`)

`NONE`, `ADMIN`, `MANUFACTURER`, `DISTRIBUTOR`, `RETAILER`

## Functions

| Function | Access | Notes |
|----------|--------|-------|
| `authorizeParticipant(address, ParticipantRole)` | owner | Rejects zero address / `NONE` |
| `revokeParticipant(address)` | owner | Cannot revoke owner |
| `isParticipantAuthorized(address)` | view | |
| `getParticipantRole(address)` | view | |
| `registerProduct(bytes32, bytes32)` | MANUFACTURER | Unique productId; non-zero metadataHash |
| `transferProduct(bytes32, address)` | current owner | Sets pending owner |
| `receiveProduct(bytes32)` | pending owner | Completes transfer |
| `cancelPendingTransfer(bytes32)` | owner or current owner | Clears pending |
| `getProduct(bytes32)` | view | |
| `verifyProduct(bytes32)` | view | |

## Events

`ParticipantAuthorized`, `ParticipantRevoked`, `ProductRegistered`, `ProductTransferInitiated`, `ProductReceived`, `ProductTransferCancelled`

## Local deploy

```powershell
cd D:\ChainVerify
npm run node -w blockchain
npm run deploy:supplychain -w blockchain
```

Artifacts:

- `blockchain/deployments/supplychain-localhost.json`
- `backend/src/blockchain/abi/SupplyChain.json`
- `backend/src/blockchain/abi/deployment.json`
