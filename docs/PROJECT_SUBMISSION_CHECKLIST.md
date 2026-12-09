# Project Submission Checklist

Fill institutional fields before packaging your submission ZIP/PDF.

| Item | Value |
|------|-------|
| Team | `[names]` |
| Supervisor | `[name]` |
| Submission deadline | `[date]` |
| Required deliverables | `[per course outline]` |

## Source integrity

- [ ] Working tree builds from `D:\ChainVerify`
- [ ] Phase 4 baseline commit present: `891789e`
- [ ] Phase 5 docs committed locally
- [ ] **No** `.env`, `atlas-credentials.env`, private keys, or seed phrases in Git
- [ ] Only `.env.example` templates tracked
- [ ] `.gitignore` covers env, keys, coverage, `node_modules`

## Required project areas present

- [ ] `frontend/`, `backend/`, `blockchain/`, `shared/`, `scripts/`, `docs/`
- [ ] `blockchain/contracts/SupplyChain.sol`
- [ ] Nest modules for auth, wallets, participants, products, transfers, blockchain, health
- [ ] Frontend public verify + role dashboards
- [ ] PowerShell start/stop/health/sync scripts

## Documentation present

- [ ] `FINAL_PROJECT_OVERVIEW.md`
- [ ] `SYSTEM_ARCHITECTURE.md`
- [ ] `PROJECT_MODULES.md`
- [ ] `DATABASE_DESIGN.md`
- [ ] `SMART_CONTRACT_EXPLANATION.md`
- [ ] `COMPLETE_WORKFLOW.md`
- [ ] `FINAL_SETUP_GUIDE.md`
- [ ] `DEMO_GUIDE.md`
- [ ] `METAMASK_SETUP.md`
- [ ] `METAMASK_MANUAL_E2E_CHECKLIST.md`
- [ ] `DEMO_SCREENSHOT_CHECKLIST.md`
- [ ] `FINAL_PRESENTATION_OUTLINE.md`
- [ ] `VIVA_QUESTIONS_AND_ANSWERS.md`
- [ ] `FINAL_ACCEPTANCE_REPORT.md`
- [ ] `SECURITY_AUDIT.md` (+ Phase 5 notes in acceptance report)
- [ ] Phase 1–4 reports retained

## Verification before submit

- [ ] Automated tests re-run (see acceptance report counts)
- [ ] Health ready with live Mongo + local chain
- [ ] Manual MetaMask checklist completed **or** explicitly marked NOT RUN
- [ ] Screenshots captured per checklist (manual)
- [ ] Demo accounts passwords known to the presenter only (not in repo)

## Do not include

- Real mainnet keys or seed phrases
- Production Atlas passwords in docs
- Claims of MetaMask E2E success without evidence
- Public blockchain deployment artifacts as “production”
