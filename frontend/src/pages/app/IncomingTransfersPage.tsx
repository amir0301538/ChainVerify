import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { healthApi, productsApi, transfersApi } from '../../api/endpoints';

import { apiErrorMessage } from '../../api/client';
import { sendContractTx, txErrorMessage } from '../../lib/wallet';
import { setLastTxHash, setTxPending } from '../../store/walletSlice';
import { useAppDispatch, useAppSelector } from '../../store';
import {
  Button,
  EmptyState,
  ErrorState,
  LoadingSpinner,
  PageHeader,
  StatusBadge,
  shorten,
} from '../../components/ui';
import { TransactionStatus } from '../../components/WalletConnectButton';
import type { Transfer } from '../../types';

export function IncomingTransfersPage() {
  const user = useAppSelector((s) => s.auth.user)!;
  const wallet = useAppSelector((s) => s.wallet);
  const dispatch = useAppDispatch();
  const [rows, setRows] = useState<Transfer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const products = await productsApi.list();
      const uid = String(user.id || user._id);
      const lists = await Promise.all(
        products.map((p) => transfersApi.list(p.publicProductId).catch(() => [])),
      );
      setRows(
        lists
          .flat()
          .filter(
            (t) =>
              String(t.recipientUserId) === uid &&
              (t.status === 'AWAITING_RECEIPT' || t.status === 'PENDING_BLOCKCHAIN'),
          ),
      );
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [user]);

  async function confirmReceipt(transfer: Transfer) {
    setError(null);
    setMessage(null);
    try {
      const product = await productsApi.get(transfer.publicProductId);
      // receiveBlockchain args come after initiation; for awaiting receipt we call receiveProduct
      dispatch(setTxPending(true));
      const chain = await healthApi.blockchain();
      if (!chain.contractAddress) throw new Error('Contract address unavailable');
      setMessage('Confirm receiveProduct in MetaMask…');
      const { hash } = await sendContractTx(chain.contractAddress, 'receiveProduct', [
        product.onChainProductId,
      ]);

      dispatch(setLastTxHash(hash));
      await transfersApi.confirmReceipt(transfer._id, hash);
      setMessage('Backend verified receipt. Ownership updated.');
      await load();
    } catch (err) {
      setError(txErrorMessage(err) || apiErrorMessage(err));
    } finally {
      dispatch(setTxPending(false));
    }
  }

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader title="Incoming transfers" subtitle="Confirm receipt with MetaMask" />
      {error ? <ErrorState message={error} /> : null}
      {message ? (
        <div className="cv-card mb-4 border-emerald-200 bg-emerald-50 p-3 text-emerald-900">
          {message}
        </div>
      ) : null}
      <TransactionStatus pending={wallet.txPending} hash={wallet.lastTxHash} />
      {!rows.length ? (
        <EmptyState title="No incoming transfers" message="Nothing awaiting your receipt." />
      ) : (
        <div className="space-y-3">
          {rows.map((t) => (
            <div key={t._id} className="cv-card p-4 sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <Link
                    className="break-all font-semibold text-[var(--cv-blue)]"
                    to={`/app/products/${t.publicProductId}`}
                  >
                    {t.publicProductId}
                  </Link>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                    <span>From {shorten(t.senderWallet)}</span>
                    <StatusBadge status={t.status} />
                  </p>
                </div>
                {t.status === 'AWAITING_RECEIPT' ? (
                  <Button
                    type="button"
                    className="w-full sm:w-auto"
                    disabled={wallet.txPending || user.accountStatus !== 'ACTIVE'}
                    onClick={() => void confirmReceipt(t)}
                  >
                    Confirm receipt
                  </Button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
