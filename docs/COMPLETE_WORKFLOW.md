# Complete Workflow

End-to-end lifecycle as implemented in ChainVerify.

## 1. Bootstrap local stack

1. Start Hardhat: `npm run node -w blockchain`
2. Deploy: `npm run deploy:supplychain -w blockchain`
3. Sync address/ABI: `.\scripts\sync-deployment.ps1`
4. Seed admin: `npm run seed:admin -w backend`
5. Optional demo users: `npm run seed:demo -w backend`
6. Backend: `npm run start:dev -w backend`
7. Frontend: `npm run dev -w frontend`
8. MetaMask: network `31337`, RPC `http://127.0.0.1:8545`, import Hardhat test accounts only

## 2. ADMIN path

1. Login at `/login` as admin.
2. `/app/wallet` — connect MetaMask (typically Hardhat account #0 matching deployer).
3. Participants register with requested roles (PENDING_APPROVAL).
4. Each participant links a wallet (challenge → MetaMask sign → verify).
5. Admin approves in `/app/admin/participants` → status APPROVED_PENDING_CHAIN.
6. Admin MetaMask calls `authorizeParticipant` → frontend/backend `confirm-onchain` verifies receipt → ACTIVE.
7. Admin can monitor confirmed txs at `/app/admin/transactions`.

## 3. MANUFACTURER path

1. Login as ACTIVE manufacturer; wallet linked and authorized on-chain.
2. `/app/manufacturer/register` — enter product metadata.
3. Backend creates product row and SHA-256 `metadataHash`.
4. MetaMask `registerProduct(onChainProductId, metadataHash)`.
5. Backend `POST /products/:id/confirm-registration` verifies receipt → REGISTERED.
6. Product detail shows QR for `publicProductId`.

## 4. DISTRIBUTOR path

1. Manufacturer opens product detail → searchable **participant directory** → select distributor → initiate transfer.
2. Backend checks recipient ACTIVE + on-chain authorized; MetaMask `transferProduct`.
3. Confirm initiation with backend.
4. Distributor `/app/incoming` → MetaMask `receiveProduct` → backend confirm-receipt.
5. MongoDB current owner and on-chain `currentOwner` must agree.

## 5. RETAILER path

Same two-step transfer from distributor → retailer (initiate + receive + confirm).

## 6. CUSTOMER path (no login)

1. Open `/verify` or `/verify/{publicProductId}` (from QR).
2. Optional camera scan or manual ID entry.
3. `GET /api/v1/products/:id/verify` compares metadata hash and on-chain registration/ownership.
4. UI shows **AUTHENTIC** when checks pass, plus ownership/transfer history from `GET .../history`.

## Failure behaviors (expected)

| Situation | Expected |
|-----------|----------|
| Unauthorized role tries to register | API/contract reject |
| Transfer to self / inactive / unauthorized wallet | Rejected |
| Duplicate product ID | Rejected |
| Reused wallet challenge | Rejected (`used`) |
| Wrong MetaMask network | UI/network guard; txs fail |
| User rejects MetaMask popup | No success recorded |
| Hash mismatch after metadata edit | Verify ≠ AUTHENTIC |
| Hardhat restarted without redeploy | Wrong contract / failed RPC ops |

## Scripted evidence (non-MetaMask)

`backend` script `phase2-local-smoke.ts` exercises the same API + Hardhat key signing path and has produced `AUTHENTIC` with three history events in Phase 4/5 automation. That is **not** a substitute for interactive MetaMask UI E2E.
