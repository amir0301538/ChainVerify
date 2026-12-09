# Demo Screenshot Checklist

Do **not** fabricate images. Capture these from a running local stack.

| # | Shot | Open | What should be visible |
|---|------|------|------------------------|
| 1 | Landing | `/` | ChainVerify brand, primary CTA to verify/login |
| 2 | Login | `/login` | Email/password form |
| 3 | Registration | `/register` | Role request fields |
| 4 | Admin dashboard | `/app` as ADMIN | Role-appropriate nav |
| 5 | Participant approval | `/app/admin/participants` | Pending/approved list; no password hashes |
| 6 | MetaMask connection | `/app/wallet` | Connected address (Hardhat) |
| 7 | On-chain authorize | Participants + MetaMask confirm | Tx submitted; user becomes ACTIVE |
| 8 | Manufacturer dashboard | `/app` as MANUFACTURER | Manufacturer links |
| 9 | Product registration form | `/app/manufacturer/register` | Metadata fields |
| 10 | Product registered | Product detail after confirm | REGISTERED status + tx hash |
| 11 | Distributor incoming | `/app/incoming` | Pending receipt |
| 12 | Receipt confirmation | Incoming + MetaMask | Ownership updated |
| 13 | Retailer inventory | `/app/inventory` | Received product |
| 14 | QR code | Product detail | QR for public product ID |
| 15 | Public AUTHENTIC | `/verify/{id}` logged out | AUTHENTIC badge/result |
| 16 | Product history | Same verify or detail history | Transfer events |
| 17 | Admin tx monitor | `/app/admin/transactions` | Real rows; copyable hashes |

Store captured files under a local folder of your choosing (for example `docs/media/` if you add it later). Do not commit secrets visible in DevTools Network panels.
