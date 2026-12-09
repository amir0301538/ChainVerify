# API Documentation (Phase 2)

Base: `http://127.0.0.1:3000/api/v1`  
Swagger: `http://127.0.0.1:3000/api/docs`  
Auth: `Authorization: Bearer <jwt>`

## Health (public)

- `GET /health`
- `GET /health/database`
- `GET /health/blockchain`
- `GET /health/ready`

## Auth

- `POST /auth/register` — requestedRole cannot be ADMIN
- `POST /auth/login`
- `GET /auth/me`

## Wallets

- `POST /wallets/challenge`
- `POST /wallets/verify` `{ walletAddress, signature }`

## Participants (ADMIN)

- `GET /participants?status=`
- `GET /participants/:id`
- `POST /participants/:id/approve`
- `POST /participants/:id/reject`
- `POST /participants/:id/confirm-onchain` `{ txHash, adminWallet }`

## Products

- `POST /products` — ACTIVE MANUFACTURER
- `GET /products`
- `GET /products/:id`
- `GET /products/:id/history`
- `GET /products/:id/verify` — **public**
- `POST /products/:id/confirm-registration` `{ txHash }`

## Transfers

- `POST /products/:id/transfers` `{ recipientUserId }`
- `GET /products/:id/transfers`
- `POST /transfers/:id/confirm-initiation` `{ txHash }`
- `POST /transfers/:id/confirm-receipt` `{ txHash }`
