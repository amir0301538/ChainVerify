# Demo Guide (University)

## Start stack

```powershell
cd D:\ChainVerify
$env:Path = "C:\WINDOWS\system32;C:\WINDOWS;C:\Program Files\nodejs;C:\Program Files\Git\cmd;" + $env:Path

npm run node -w blockchain
# new terminal
npm run deploy:supplychain -w blockchain
.\scripts\sync-deployment.ps1
npm run seed:admin -w backend
npm run seed:demo -w backend   # optional PENDING demo users
npm run start:dev -w backend
npm run dev -w frontend
```

Or: `.\scripts\start-development.ps1` then `.\scripts\check-health.ps1`

URLs: Frontend `http://127.0.0.1:5173` · API `http://127.0.0.1:3000/api/docs`

## Accounts

| Role | How |
|------|-----|
| ADMIN | `admin@chainverify.local` from `seed:admin` (password via `ADMIN_PASSWORD` / default local only) |
| Demo users | `demo.manufacturer@…`, `demo.distributor@…`, `demo.retailer@…` from `seed:demo` (PENDING until wallets + approve + on-chain) |

Import Hardhat private keys into MetaMask for local ETH only.

## Demo script

1. Admin login → Connect MetaMask (Hardhat #0) → Participants → approve manufacturer/distributor/retailer after they link wallets → MetaMask `authorizeParticipant` → confirm on-chain.
2. Manufacturer login → Wallet link → Register product → MetaMask `registerProduct` → wait until REGISTERED → show QR.
3. Transfer to distributor via searchable directory → MetaMask `transferProduct`.
4. Distributor Incoming → MetaMask `receiveProduct`.
5. Transfer to retailer → retailer confirms receipt.
6. Customer opens `/verify/{publicProductId}` or scans QR → AUTHENTIC + history.
7. Admin → Tx monitor shows verified receipt rows (copyable hashes).
