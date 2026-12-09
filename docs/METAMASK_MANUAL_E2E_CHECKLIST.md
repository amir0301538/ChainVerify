# MetaMask Manual E2E Checklist

**Status: NOT RUN by the Phase 5 agent**  
Interactive MetaMask popups require a human in a real browser. Do **not** treat scripted Hardhat smoke as MetaMask E2E.

Use **only disposable Hardhat accounts**. Never import real seed phrases or funded mainnet keys.

## Prerequisites

- [ ] Hardhat node running (`npm run node -w blockchain`)
- [ ] Contract freshly deployed + `.\scripts\sync-deployment.ps1`
- [ ] Backend + frontend running; `/api/v1/health/ready` → `ready: true`
- [ ] MetaMask network: name `ChainVerify Local`, RPC `http://127.0.0.1:8545`, Chain ID `31337`, currency ETH
- [ ] Hardhat accounts imported (admin ≈ account #0, manufacturer #1, distributor #2, retailer #3)

## Step log template

For each step below, fill: **Expected / Actual / Pass|Fail / Tx hash / Notes**

| # | Step | Expected | Actual | Result | Tx hash |
|---|------|----------|--------|--------|---------|
| 1 | Start Hardhat | RPC responds on 8545 | | | |
| 2 | Deploy + sync | Frontend/backend/health share same `contractAddress` | | | |
| 3 | MetaMask network correct | Chain ID 31337 | | | |
| 4 | Import Hardhat accounts | Balances show local ETH | | | |
| 5 | Admin login | Dashboard loads | | | |
| 6 | Admin connect wallet | Address matches Hardhat #0 | | | |
| 7 | Approve manufacturer (after wallet linked) | Status APPROVED_PENDING_CHAIN | | | |
| 8 | Authorize manufacturer on-chain | **Approve MetaMask popup** → ACTIVE | | | |
| 9 | Repeat approve+authorize for distributor & retailer | Both ACTIVE | | | |
| 10 | Manufacturer login + wallet verify | Linked wallet shown | | | |
| 11 | Register product in UI | Draft/pending registration created | | | |
| 12 | Confirm MetaMask `registerProduct` | **Approve popup** | | | |
| 13 | Backend confirm registration | Product REGISTERED; tx recorded | | | |
| 14 | Transfer to distributor via directory | Initiation pending | | | |
| 15 | MetaMask `transferProduct` | **Approve popup** | | | |
| 16 | Distributor receive + MetaMask `receiveProduct` | **Approve popup**; ownership updates | | | |
| 17 | Transfer to retailer + receive | Ownership → retailer | | | |
| 18 | Logout; open `/verify/{id}` or scan QR | No login required | | | |
| 19 | Public result | **AUTHENTIC** + history length matches transfers | | |

## Human action required

Whenever MetaMask shows a signature or transaction popup, **you** must click Approve/Confirm. The agent cannot click it and will not claim success without your recorded evidence (tx hashes + AUTHENTIC screenshot).

## After Hardhat restart

Redeploy + sync before continuing—old addresses and balances are gone.
