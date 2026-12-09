# Project Modules

## `shared/` — `@chainverify/shared`

Deterministic product metadata serialization and SHA-256 hashing used by the backend (and tested in Node). Ensures key order does not change the hash; mutable ownership fields are excluded from the hash input.

## `blockchain/`

| Piece | Role |
|-------|------|
| `contracts/SupplyChain.sol` | Participant roles, product registry, two-step transfers |
| Hardhat config | Local network chain ID `31337` |
| Deploy scripts | Write `deployment.json` with contract address |
| Tests | 17 Hardhat tests covering access control and transfers |

## `backend/` — NestJS modules

| Module | Responsibility |
|--------|----------------|
| `auth` | Register, login, JWT, `/auth/me` |
| `users` | User schema (email, passwordHash, role, accountStatus, wallet) |
| `wallets` | Challenge + signature verify; replay `used` flag |
| `participants` | Admin approve/reject; on-chain confirm; **directory** listing |
| `products` | Create, list, history, confirm registration, **public verify** |
| `transfers` | Initiate, confirm initiation, confirm receipt |
| `blockchain` | RPC client, receipt verification, tx listing API |
| `health` | `/health`, `/health/database`, `/health/blockchain`, `/health/ready` |
| `verification` | Verification log schema for public audits |

API prefix: `/api/v1`. Swagger: `/api/docs`.

### Important endpoints

- `POST /auth/register`, `POST /auth/login`, `GET /auth/me`
- `POST /wallets/challenge`, `POST /wallets/verify`
- `GET /participants/directory`, `GET /participants`, `POST /participants/:id/approve|reject|confirm-onchain`
- `POST /products`, `GET /products`, `GET /products/:id`, `GET /products/:id/history`, `GET /products/:id/verify`, `POST /products/:id/confirm-registration`
- `POST /products/:id/transfers`, `GET /products/:id/transfers`, `POST /transfers/:id/confirm-initiation|confirm-receipt`
- `GET /blockchain-transactions` (ADMIN)

## `frontend/`

| Area | Contents |
|------|----------|
| Public pages | Landing, about, how-it-works, login, register, verify |
| App shell | Dashboard, profile, wallet |
| Admin | Participants, products, transfers overview, transactions monitor |
| Manufacturer | Register product, product list |
| Shared app | Product detail (QR, transfer via `ParticipantSelector`), incoming transfers |
| Wallet | MetaMask connect, network switch, contract writes via Ethers v6 |
| E2E | Playwright public UI tests (`frontend/e2e/public.spec.ts`) |

## `scripts/`

| Script | Purpose |
|--------|---------|
| `setup.ps1` | Initial install/setup helpers |
| `start-development.ps1` | Start local services (PID tracking) |
| `stop-development.ps1` | Stop tracked PIDs |
| `check-health.ps1` | Probe services |
| `sync-deployment.ps1` | Copy ABI/address into backend, frontend, env files after deploy |

## Seed scripts (backend)

- `npm run seed:admin -w backend` — creates/updates local ADMIN (password from env; hashed with bcrypt).
- `npm run seed:demo -w backend` — idempotent PENDING demo manufacturer/distributor/retailer (no fake on-chain products).
