# ChainVerify

Blockchain-backed supply-chain verification platform.

**Phase:** 1 (scaffold & environment verification) — Phases 2–6 are not implemented yet.

## Stack

| Layer | Tech | Port |
|-------|------|------|
| Frontend | React + Vite + TypeScript + Tailwind | 5173 |
| Backend | NestJS + Mongoose + Swagger | 3000 |
| Blockchain | Hardhat + Solidity + Ethers v6 | 8545 |
| Shared | SHA-256 metadata hashing utilities | — |

## Quick start (Windows)

```powershell
cd D:\ChainVerify
.\scripts\setup.ps1
.\scripts\start-development.ps1
.\scripts\check-health.ps1
```

Stop with `.\scripts\stop-development.ps1`.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Database](docs/DATABASE.md)
- [Blockchain](docs/BLOCKCHAIN.md)
- [API](docs/API.md)
- [Stack](docs/STACK.md)
- [Environment](docs/ENVIRONMENT.md)
- [Developer guide](docs/DEVELOPER_GUIDE.md)
- [Phase 1 report](docs/PHASE1_REPORT.md)

## Security

Never commit `.env`, `atlas-credentials.env`, private keys, or seed phrases. Use `.env.example` as the template.
