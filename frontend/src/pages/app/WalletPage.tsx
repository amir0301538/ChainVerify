import { useEffect } from 'react';
import { config } from '../../config';
import {
  getAddressSafe,
  hasMetaMask,
  switchToLocalNetwork,
  getNetworkState,
} from '../../lib/wallet';
import { setInstalled, setWallet } from '../../store/walletSlice';
import { useAppDispatch, useAppSelector } from '../../store';
import { Button, PageHeader } from '../../components/ui';
import { TransactionStatus, WalletStatus } from '../../components/WalletConnectButton';

export function WalletPage() {
  const dispatch = useAppDispatch();
  const wallet = useAppSelector((s) => s.wallet);

  useEffect(() => {
    dispatch(setInstalled(hasMetaMask()));
    if (!hasMetaMask()) return;
    void getNetworkState()
      .then((s) => dispatch(setWallet({ address: s.address, chainId: s.chainId })))
      .catch(() => undefined);

    const onAccounts = (...args: unknown[]) => {
      const accounts = args[0] as string[];
      // Partial update — do not wipe chainId via a stale closure.
      dispatch(
        setWallet({
          address: accounts?.[0] ? getAddressSafe(accounts[0]) : null,
        }),
      );
    };
    const onChain = (...args: unknown[]) => {
      const chainIdHex = String(args[0]);
      // Partial update — do not wipe connectedAddress via a stale closure.
      dispatch(
        setWallet({
          chainId: Number.parseInt(chainIdHex, 16),
        }),
      );
    };
    window.ethereum?.on?.('accountsChanged', onAccounts);
    window.ethereum?.on?.('chainChanged', onChain);
    return () => {
      window.ethereum?.removeListener?.('accountsChanged', onAccounts);
      window.ethereum?.removeListener?.('chainChanged', onChain);
    };
  }, [dispatch]);

  return (
    <div>
      <PageHeader
        title="Wallet management"
        subtitle={`${config.networkName} · RPC ${config.rpcUrl} · chainId ${config.chainId}`}
      />
      {!wallet.installed ? (
        <div className="cv-card mb-4 border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 sm:p-4">
          MetaMask was not detected. Install the browser extension to continue.
        </div>
      ) : null}
      {wallet.chainId != null && wallet.chainId !== config.chainId ? (
        <div className="cv-card mb-4 border-amber-200 bg-amber-50 p-3 sm:p-4">
          <p className="text-sm text-amber-900 sm:text-base">
            Wrong network. Expected chainId {config.chainId}.
          </p>
          <Button
            className="mt-3 w-full sm:w-auto"
            type="button"
            onClick={() => void switchToLocalNetwork()}
          >
            Switch / add ChainVerify Local
          </Button>
        </div>
      ) : null}
      <WalletStatus />
      <TransactionStatus
        pending={wallet.txPending}
        hash={wallet.lastTxHash}
        message={wallet.linking ? 'Waiting for wallet signature…' : undefined}
      />
    </div>
  );
}
