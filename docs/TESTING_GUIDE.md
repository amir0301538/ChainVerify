# Testing Guide (Phase 2)

## Smart contracts

```powershell
cd D:\ChainVerify
npm run compile -w blockchain
npm run test -w blockchain
```

Expected: SmokeTest + SupplyChain suites green (17 tests as of Phase 2).

## Shared hashing

```powershell
npm run build -w shared
npm run test -w shared
```

## Backend unit tests

```powershell
npm run test -w backend
npm run build -w backend
```

## Local end-to-end smoke (Hardhat keys outside API)

```powershell
# terminal 1
npm run node -w blockchain
# terminal 2
npm run deploy:supplychain -w blockchain
npm run seed:admin -w backend
npm run start:dev -w backend
# terminal 3
cd D:\ChainVerify\backend
npx ts-node src/scripts/phase2-local-smoke.ts
```

Smoke signs txs with Hardhat accounts in the **script**, then asks the API to verify receipts — mirroring MetaMask + backend verification.
