# System Architecture

## Overview

ChainVerify is an npm workspaces monorepo:

```
D:\ChainVerify
├── frontend/     Vite + React + TypeScript + Tailwind
├── backend/      NestJS + Mongoose + Passport JWT + Ethers.js
├── blockchain/   Hardhat + Solidity SupplyChain + OpenZeppelin Ownable
├── shared/       Deterministic SHA-256 metadata hashing
├── scripts/      PowerShell setup / start / stop / health / sync-deployment
└── docs/         Phase and academic documentation
```

## Runtime topology

```
┌─────────────────────┐     REST/JSON      ┌──────────────────────┐
│  Browser SPA :5173  │ ───────────────►   │  NestJS API :3000    │
│  MetaMask extension │ ◄── EIP-1193 ──┐   │  /api/v1/*           │
└─────────────────────┘                │   └──────────┬───────────┘
                                       │              │
                                       │              ├── MongoDB Atlas (Mongoose)
                                       │              │
                                       ▼              ▼
                              ┌────────────────────────────────┐
                              │  Hardhat JSON-RPC :8545        │
                              │  SupplyChain @ deployment.json │
                              │  Chain ID 31337                │
                              └────────────────────────────────┘
```

## Trust boundaries

1. **Browser:** Holds JWT in `sessionStorage` (Phase 4 residual risk). Never holds private keys—MetaMask does.
2. **API:** Authoritative for auth, RBAC, hashing, and confirming on-chain receipts before updating MongoDB.
3. **Smart contract:** Authoritative for on-chain ownership, pending transfers, and stored metadata hashes.
4. **MongoDB:** Authoritative for user accounts, approval status, product metadata payloads, and workflow state.

## Request patterns

| Action | Who signs? | Who confirms? |
|--------|------------|---------------|
| Register / login | Password → JWT | Nest auth module |
| Link wallet | MetaMask personal_sign | Nest wallets + `ethers.verifyMessage` |
| Authorize participant | MetaMask `authorizeParticipant` | Nest participants `confirm-onchain` |
| Register product | MetaMask `registerProduct` | Nest products `confirm-registration` |
| Transfer / receive | MetaMask contract calls | Nest transfers confirm endpoints |
| Public verify | None (read-only) | Nest products `GET .../verify` + RPC read |

## Synchronization rule

MongoDB product/transfer status advances to success only after the backend:

1. Fetches the transaction receipt from RPC.
2. Validates chain ID, contract address, sender, and expected events.
3. Upserts an idempotent `blockchainTransactions` record.

If the chain is unavailable, write confirmations fail closed; public verify reports inability to confirm authenticity against the chain.

## Frontend route map (actual)

Public: `/`, `/about`, `/how-it-works`, `/verify`, `/verify/:id`, `/login`, `/register`  
App (JWT): `/app`, `/app/wallet`, `/app/profile`, `/app/products/:id`  
Admin: `/app/admin/participants`, `/app/admin/products`, `/app/admin/transfers`, `/app/admin/transactions`  
Manufacturer: `/app/manufacturer/register`, `/app/manufacturer/products`  
Distributor/Retailer/Manufacturer inventory: `/app/inventory`, `/app/incoming`
