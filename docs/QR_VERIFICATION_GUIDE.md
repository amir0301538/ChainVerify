# QR Verification Guide (Phase 3)

## Encoding

QR payload = `{VITE_APP_URL}/verify/{publicProductId}`  
Example: `http://127.0.0.1:5173/verify/CV-…`

Generated on product detail pages only when `registrationStatus === REGISTERED`.

## Features

- Canvas QR via `qrcode`
- Download PNG
- Print
- Camera scan via `html5-qrcode`
- Manual product ID entry fallback
- Public verify page consumes `GET /products/:id/verify`

## Camera denial

Scanner shows an error and users can still type the product ID.
