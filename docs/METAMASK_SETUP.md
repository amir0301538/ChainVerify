# MetaMask Setup (Phase 3)

## Local network

| Setting | Value |
|---------|-------|
| Network name | ChainVerify Local |
| RPC URL | http://127.0.0.1:8545 |
| Chain ID | 31337 |
| Currency | ETH |

The UI can call `wallet_addEthereumChain` / `wallet_switchEthereumChain` automatically.

## Contract address

Prefer live value from `GET /api/v1/health/blockchain` (`contractAddress`).  
Fallback: `frontend/src/abi/deployment.json` and `VITE_CONTRACT_ADDRESS`.

After restarting Hardhat, redeploy (`npm run deploy:supplychain -w blockchain`) and refresh env/ABI copies.

## Wallet linking

1. Login
2. Wallet page → Connect MetaMask
3. Frontend requests `/wallets/challenge`
4. MetaMask signs message
5. `/wallets/verify` stores linked address

Connected ≠ linked until backend verification succeeds.

## Disposable Hardhat accounts (manual)

Import Hardhat account private keys from the Hardhat node console into MetaMask **for local testing only**. Never use mainnet keys or real funds.

Admin seed wallet should match Hardhat account #0 if using default deploy.
