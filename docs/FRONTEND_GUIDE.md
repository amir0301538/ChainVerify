# Frontend Guide (Phase 3)

## Stack

React + Vite + TypeScript + Tailwind 4 + React Router + Redux Toolkit + Axios + RHF/Zod + Ethers v6 + Lucide + qrcode + html5-qrcode

## Routes

### Public
- `/` landing
- `/about`, `/how-it-works`
- `/verify`, `/verify/:id`
- `/login`, `/register`

### Authenticated (`/app`)
- Dashboard, profile, wallet, pending
- `/app/products/:id` product details + history + QR + transfer
- Admin: participants, products, transfers, tx monitor
- Manufacturer: register, my products
- Distributor/Retailer: inventory, incoming receipts

## Auth

JWT access token in `sessionStorage` (`cv_access_token`). Backend does not issue httpOnly cookies in Phase 2; this is documented as a limitation.

## API client

`src/api/client.ts` + `src/api/endpoints.ts` — base URL from `VITE_API_BASE_URL`.

## Known API gap

`GET /participants` is ADMIN-only. Non-admin owners initiating transfers may paste a recipient Mongo user id on the product page. Do not invent a fake participant directory.
