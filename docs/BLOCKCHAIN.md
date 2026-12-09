# Blockchain (Phase 1)

## Network

| Setting | Value |
|---------|-------|
| Name | ChainVerify Local |
| RPC URL | http://127.0.0.1:8545 |
| Chain ID | 31337 |
| Currency | ETH (test) |

## Contract

`SmokeTest.sol` — minimal deployable contract for compile/node/deploy verification. **Not** the production SupplyChain contract (later phase).

## Commands

```powershell
cd D:\ChainVerify
npm run compile -w blockchain
npm run node -w blockchain
# other terminal:
npm run deploy:local -w blockchain
```

Deploy evidence is written to `blockchain/deployments/localhost.json` (gitignored).

## MetaMask (local)

1. MetaMask → Settings → Networks → Add network
2. Network name: `ChainVerify Local`
3. RPC URL: `http://127.0.0.1:8545`
4. Chain ID: `31337`
5. Currency symbol: `ETH`
6. Import a Hardhat account private key from the Hardhat node console (dev only — never use real funds)

## Crypto notes

See [CRYPTOGRAPHY.md](./CRYPTOGRAPHY.md) for SHA-256 vs Keccak-256 vs bcrypt vs ECDSA.
