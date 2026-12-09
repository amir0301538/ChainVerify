# Developer guide (Phase 1)

## One-time setup

```powershell
cd D:\ChainVerify
.\scripts\setup.ps1
```

Fill `.env` with Atlas URI when ready for live DB checks.

## Daily loop

```powershell
.\scripts\start-development.ps1
.\scripts\check-health.ps1
# ... work ...
.\scripts\stop-development.ps1
```

## Useful npm scripts

```powershell
npm run build -w shared
npm run test -w shared
npm run build -w backend
npm run build -w frontend
npm run compile -w blockchain
npm run test -w blockchain
npm run mongo:probe -w backend
```

## Safety

- `stop-development.ps1` only kills PIDs recorded under `scripts/.pids/`
- Never commit `.env`, `atlas-credentials.env`, or private keys
