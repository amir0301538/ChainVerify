# Phase 3 Testing

## Automated (executed)

```powershell
cd D:\ChainVerify
npm run test -w frontend     # vitest
npm run build -w frontend
npm run test -w backend
npm run test -w blockchain
npm run test -w shared
```

## Manual MetaMask checklist

1. Start Hardhat, deploy SupplyChain, seed admin, start backend + frontend.
2. Register manufacturer → connect/link wallet → admin approve + authorizeParticipant.
3. Manufacturer registers product via UI; confirm REGISTERED only after backend verify.
4. Initiate transfer to ACTIVE distributor; recipient confirms receiveProduct.
5. Open `/verify/{id}` and confirm AUTHENTIC / failure states.
6. Generate/download QR; optional camera scan.

Use Hardhat test keys only.
