import { useState } from 'react';
import { walletsApi } from '../api/endpoints';
import { apiErrorMessage } from '../api/client';
import {
  addressesMatch,
  connectWallet,
  hasMetaMask,
  signMessage,
  switchToLocalNetwork,
  txErrorMessage,
} from '../lib/wallet';
import { config } from '../config';
import { refreshMe } from '../store/authSlice';
import {
  setInstalled,
  setLastTxHash,
  setLinking,
  setWallet,
  setWalletError,
} from '../store/walletSlice';
import { useAppDispatch, useAppSelector } from '../store';
import { Button, shorten } from './ui';

function walletLinkStatus(
  connectedAddress: string | null,
  linkedAddress: string | null | undefined,
  chainId: number | null,
): 'verified' | 'mismatch' | 'connected_unlinked' | 'wrong_network' | 'disconnected' {
  if (!connectedAddress) return 'disconnected';
  if (chainId != null && chainId !== config.chainId) return 'wrong_network';
  if (!linkedAddress) return 'connected_unlinked';
  if (addressesMatch(connectedAddress, linkedAddress)) return 'verified';
  return 'mismatch';
}

export function WalletStatus() {
  const wallet = useAppSelector((s) => s.wallet);
  const user = useAppSelector((s) => s.auth.user);
  const status = walletLinkStatus(
    wallet.connectedAddress,
    user?.walletAddress,
    wallet.chainId,
  );
  const wrongNetwork = status === 'wrong_network';

  const statusLabel =
    status === 'verified'
      ? 'Verified (MetaMask matches backend-linked wallet)'
      : status === 'mismatch'
        ? 'Mismatch — connected wallet differs from backend-linked'
        : status === 'connected_unlinked'
          ? 'Connected but not linked — sign to verify'
          : status === 'wrong_network'
            ? 'Wrong network'
            : 'Not connected';

  return (
    <div className="cv-card flex flex-col gap-2 p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-[var(--cv-navy)]">Wallet</span>
        <WalletConnectButton />
      </div>
      <p>
        Status:{' '}
        <span
          className={
            status === 'verified'
              ? 'font-medium text-emerald-800'
              : wrongNetwork || status === 'mismatch'
                ? 'font-medium text-amber-800'
                : 'text-slate-700'
          }
        >
          {statusLabel}
        </span>
      </p>
      <p>
        Connected:{' '}
        <code>{shorten(wallet.connectedAddress)}</code>
      </p>
      <p>
        Network chainId: {wallet.chainId ?? '—'}
        {wrongNetwork ? (
          <span className="ml-2 text-amber-700">Wrong network</span>
        ) : null}
      </p>
      <p>
        Backend-linked:{' '}
        <code>{shorten(user?.walletAddress)}</code>
      </p>
      {wallet.error ? <p className="text-red-600">{wallet.error}</p> : null}
      {wallet.lastTxHash ? (
        <p className="break-all text-xs text-slate-500">
          Last tx: {wallet.lastTxHash}
        </p>
      ) : null}
    </div>
  );
}

export function WalletConnectButton() {
  const dispatch = useAppDispatch();
  const wallet = useAppSelector((s) => s.wallet);
  const auth = useAppSelector((s) => s.auth);
  const [busy, setBusy] = useState(false);

  const linkStatus = walletLinkStatus(
    wallet.connectedAddress,
    auth.user?.walletAddress,
    wallet.chainId,
  );

  async function onConnectAndLink() {
    setBusy(true);
    dispatch(setWalletError(null));
    try {
      if (!hasMetaMask()) {
        dispatch(setInstalled(false));
        throw new Error('MetaMask is not installed in this browser.');
      }
      dispatch(setInstalled(true));
      let connected = await connectWallet();
      if (connected.chainId !== config.chainId) {
        await switchToLocalNetwork();
        connected = await connectWallet();
      }
      dispatch(
        setWallet({ address: connected.address, chainId: connected.chainId }),
      );

      if (auth.status === 'authenticated') {
        dispatch(setLinking(true));
        const challenge = await walletsApi.challenge();
        const signature = await signMessage(challenge.message);
        await walletsApi.verify({
          walletAddress: connected.address,
          signature,
        });
        await dispatch(refreshMe());
      } else {
        dispatch(
          setWalletError(
            'Wallet connected, but you must be signed in to link it to your account.',
          ),
        );
      }
    } catch (err) {
      dispatch(setWalletError(txErrorMessage(err) || apiErrorMessage(err)));
    } finally {
      dispatch(setLinking(false));
      setBusy(false);
    }
  }

  const label =
    busy || wallet.linking
      ? 'Connecting…'
      : linkStatus === 'verified'
        ? 'Verified'
        : wallet.connectedAddress
          ? 'Reconnect / Re-verify'
          : 'Connect MetaMask';

  return (
    <Button
      variant="teal"
      className="w-full sm:w-auto"
      onClick={onConnectAndLink}
      disabled={busy || wallet.linking}
      title={
        linkStatus === 'verified'
          ? 'Wallet already verified. Click to re-verify with MetaMask.'
          : undefined
      }
    >
      {label}
    </Button>
  );
}

export function TransactionStatus({
  pending,
  hash,
  message,
}: {
  pending?: boolean;
  hash?: string | null;
  message?: string;
}) {
  if (!pending && !hash && !message) return null;
  return (
    <div className="cv-card mt-3 border-sky-200 bg-sky-50 p-3 text-sm text-sky-900">
      {pending ? <p>Transaction pending in MetaMask / network…</p> : null}
      {message ? <p>{message}</p> : null}
      {hash ? (
        <p className="mt-1 break-all">
          Tx hash: <code>{hash}</code>
          <button
            className="ml-2 text-[var(--cv-blue)] underline"
            type="button"
            onClick={() => navigator.clipboard.writeText(hash)}
          >
            Copy
          </button>
        </p>
      ) : null}
      <p className="mt-1 text-xs text-sky-700">
        Application success requires backend verification of this hash.
      </p>
    </div>
  );
}

// silence unused import warning in some bundlers
void setLastTxHash;
