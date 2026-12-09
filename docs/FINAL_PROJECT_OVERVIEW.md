# ChainVerify — Final Project Overview

**Project root:** `D:\ChainVerify`  
**Status:** Phase 5 release packaging (university demo / submission)  
**Date:** 2026-12-09 (Asia/Karachi, UTC+5)

> Team name, supervisor, and university submission codes are left as placeholders — fill them in for your institution.

| Field | Value |
|-------|-------|
| Project title | ChainVerify |
| Team / authors | `[Your names]` |
| Supervisor | `[Supervisor name]` |
| Institution | `[University / department]` |

## What ChainVerify does

ChainVerify is a blockchain-assisted supply-chain authenticity platform. Trusted participants (manufacturer → distributor → retailer) register products, transfer ownership with two-step confirmation, and let any customer verify that a product’s metadata matches what was recorded on a local Ethereum-compatible chain—without needing an account.

## Problem it solves

Physical goods can be counterfeited or misrepresented after leaving the factory. Traditional databases alone can be edited by insiders. ChainVerify anchors an immutable **metadata hash** and **ownership trail** on a smart contract while storing searchable product details in MongoDB.

## Why blockchain?

- **Integrity:** Once a product is registered on-chain, changing the stored metadata hash would require a new chain history that the verification API can detect as a mismatch.
- **Shared truth:** Ownership transfers are recorded as contract events; the backend confirms receipts before updating MongoDB.
- **Transparency for customers:** Public verification does not require login.

The project uses a **local Hardhat chain (chain ID 31337)** for development and demos—not a public mainnet.

## Why MongoDB?

MongoDB Atlas stores application data that blockchain is poor at: user accounts, approval workflows, rich product metadata, transfer workflow state, verification logs, and wallet challenges. The chain stores compact hashes and ownership addresses; MongoDB stores the human-readable product fields and JWT-authenticated workflows.

## High-level lifecycle

1. **ADMIN** approves participants and authorizes their wallets on-chain via MetaMask.
2. **MANUFACTURER** registers a product (backend hashes metadata with SHA-256; MetaMask calls `registerProduct`).
3. **DISTRIBUTOR / RETAILER** receive products through two-step transfer (`transferProduct` → `receiveProduct`).
4. **CUSTOMER** opens `/verify` or a QR deep link and sees **AUTHENTIC** when MongoDB and on-chain data agree.

## What is implemented (honest scope)

| Area | Status |
|------|--------|
| React + Vite + TypeScript frontend | Implemented |
| NestJS API + JWT + RBAC | Implemented |
| MongoDB Atlas + Mongoose | Implemented (live health ping) |
| Solidity `SupplyChain` + Hardhat | Implemented |
| MetaMask wallet UX | Implemented in UI |
| QR generate / scan / public verify | Implemented |
| Participant directory + tx monitor | Implemented (Phase 4) |
| Interactive MetaMask browser E2E by agent | **Not run** — manual checklist provided |
| Public mainnet / production hosting | **Out of scope** |

## Key URLs (local)

| Service | URL |
|---------|-----|
| Frontend | `http://127.0.0.1:5173` |
| API | `http://127.0.0.1:3000/api/v1` |
| Swagger | `http://127.0.0.1:3000/api/docs` |
| Hardhat RPC | `http://127.0.0.1:8545` |

## Related documents

- Architecture: `SYSTEM_ARCHITECTURE.md`
- Modules: `PROJECT_MODULES.md`
- Database: `DATABASE_DESIGN.md`
- Contract: `SMART_CONTRACT_EXPLANATION.md`
- Workflows: `COMPLETE_WORKFLOW.md`
- Setup: `FINAL_SETUP_GUIDE.md`
- Demo: `DEMO_GUIDE.md`, `METAMASK_MANUAL_E2E_CHECKLIST.md`
- Acceptance: `FINAL_ACCEPTANCE_REPORT.md`
