# Wallet “Reconnect / Re-verify” investigation

**Date:** 2026-12-10 (Asia/Karachi)  
**Branch:** `cursor/wallet-reverify-ui-b69e`  
**Push:** none (per assignment)

## Verdict

Backend link/verify was already correct for the reported state (connected `0x5B6f…6d0D` ≡ linked `0x5b6f…6d0d` on chain 31337). The button label was a **UI bug**: it never inspected backend-linked status.

## Exact UI condition (before fix)

In `WalletConnectButton`:

- `busy || wallet.linking` → **Connecting…**
- else if `wallet.connectedAddress` → **Reconnect / Re-verify**
- else → **Connect MetaMask**

So any MetaMask session with an account always showed **Reconnect / Re-verify**, even after a successful `/wallets/verify` and matching `user.walletAddress`.

## Flow traced

1. **Connect** — `connectWallet()` → `eth_requestAccounts`, checksum address, `chainId`
2. **Network** — if ≠ `config.chainId` (31337), `switchToLocalNetwork()` then reconnect
3. **Challenge** — `POST /wallets/challenge` (auth required)
4. **Sign** — MetaMask `personal_sign` of challenge message
5. **Verify** — `POST /wallets/verify` → recover signer, match address (lowercase), set `user.walletAddress`, consume nonce
6. **Persist** — Mongo `users.walletAddress` (lowercase)
7. **UI refresh** — `refreshMe()` → Redux `auth.user.walletAddress`

Address casing (EIP-55 vs lowercase) is intentional and not a mismatch.

## Fixes

1. Button shows **Verified** when connected address matches backend-linked (case-insensitive) on the expected chain; otherwise keep **Reconnect / Re-verify** / **Connect MetaMask**.
2. Wallet card adds an explicit **Status** line (verified / mismatch / unlinked / wrong network).
3. `setWallet` supports partial updates so `accountsChanged` / `chainChanged` listeners do not wipe the other field via a stale closure.
4. Clear error if MetaMask connects while the user is not signed in (link step skipped).
5. Unit tests for `addressesMatch` / `getAddressSafe`.

## Files touched

- `frontend/src/components/WalletConnectButton.tsx`
- `frontend/src/pages/app/WalletPage.tsx`
- `frontend/src/store/walletSlice.ts`
- `frontend/src/lib/wallet.ts`
- `frontend/src/lib/walletAddress.test.ts`
- `docs/WALLET_REVERIFY_UI_FIX.md`

## MetaMask

No live MetaMask popup was required for this diagnosis or fix. Reload Wallet Management after pulling the branch to see **Verified**.
