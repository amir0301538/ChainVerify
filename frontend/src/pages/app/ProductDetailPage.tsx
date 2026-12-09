import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { participantsApi, productsApi, transfersApi } from '../../api/endpoints';
import { apiErrorMessage } from '../../api/client';
import { sendContractTx, txErrorMessage } from '../../lib/wallet';
import { setLastTxHash, setTxPending } from '../../store/walletSlice';
import { useAppDispatch, useAppSelector } from '../../store';
import { QRCodeDisplay } from '../../components/QRCodeDisplay';
import { ProductTimeline } from '../../components/ProductTimeline';
import {
  Button,
  ErrorState,
  LoadingSpinner,
  PageHeader,
  StatusBadge,
  shorten,
} from '../../components/ui';
import { TransactionStatus } from '../../components/WalletConnectButton';
import type { HistoryEvent, Product, Transfer, User } from '../../types';

export function ProductDetailPage() {
  const { id = '' } = useParams();
  const user = useAppSelector((s) => s.auth.user)!;
  const wallet = useAppSelector((s) => s.wallet);
  const dispatch = useAppDispatch();
  const [product, setProduct] = useState<Product | null>(null);
  const [history, setHistory] = useState<HistoryEvent[]>([]);
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [recipients, setRecipients] = useState<User[]>([]);
  const [recipientId, setRecipientId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const uid = String(user.id || user._id);
  const isOwner = product && String(product.currentOwnerUserId) === uid;

  async function reload() {
    const [p, h, t] = await Promise.all([
      productsApi.get(id),
      productsApi.history(id),
      transfersApi.list(id),
    ]);
    setProduct(p);
    setHistory(h.timeline || []);
    setTransfers(t);
  }

  useEffect(() => {
    void (async () => {
      setLoading(true);
      try {
        await reload();
        if (user.role === 'ADMIN') {
          setRecipients(
            (await participantsApi.list('ACTIVE')).filter((r) => r.role !== 'ADMIN'),
          );
        } else {
          // Non-admins: list ACTIVE users via products' counterparties isn't available;
          // use participants endpoint only if ADMIN. For manufacturers/distributors,
          // fetch all products' owners is insufficient — use admin-less approach:
          // recipients must be selected from ACTIVE participants. Backend requires
          // recipientUserId; manufacturers need a list. Phase 2 only exposes
          // /participants to ADMIN. Documented gap fallback: ask for Mongo user id.
          setRecipients([]);
        }
      } catch (err) {
        setError(apiErrorMessage(err));
      } finally {
        setLoading(false);
      }
    })();
  }, [id, user.role]);

  const eligibleRecipients = useMemo(() => {
    return recipients.filter(
      (r) =>
        r.walletAddress &&
        String(r._id || r.id) !== uid &&
        r.accountStatus === 'ACTIVE',
    );
  }, [recipients, uid]);

  async function initiateTransfer() {
    if (!product || !recipientId) return;
    setError(null);
    setMessage(null);
    try {
      const initiated = await transfersApi.initiate(product.publicProductId, recipientId);
      setMessage('Transfer record created. Confirm transferProduct in MetaMask…');
      dispatch(setTxPending(true));
      const { hash } = await sendContractTx(
        initiated.blockchain.contractAddress,
        'transferProduct',
        [initiated.blockchain.args.productId, initiated.blockchain.args.newOwner],
      );
      dispatch(setLastTxHash(hash));
      await transfersApi.confirmInitiation(initiated.transfer._id, hash);
      setMessage('Backend verified transfer initiation. Waiting for recipient.');
      await reload();
    } catch (err) {
      setError(txErrorMessage(err) || apiErrorMessage(err));
    } finally {
      dispatch(setTxPending(false));
    }
  }

  if (loading) return <LoadingSpinner />;
  if (!product) return <ErrorState message={error || 'Product not found'} />;

  return (
    <div>
      <PageHeader
        title={product.metadata.productName}
        subtitle={product.publicProductId}
        actions={<StatusBadge status={product.registrationStatus} />}
      />
      {error ? <ErrorState message={error} /> : null}
      {message ? (
        <div className="cv-card mb-4 border-emerald-200 bg-emerald-50 p-3 text-emerald-900">
          {message}
        </div>
      ) : null}
      <TransactionStatus pending={wallet.txPending} hash={wallet.lastTxHash} />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_0.8fr]">
        <div className="cv-card space-y-2 p-5 text-sm">
          <p>
            <strong>Description:</strong> {product.metadata.productDescription}
          </p>
          <p>
            <strong>Batch:</strong> {product.metadata.batchNumber}
          </p>
          <p>
            <strong>Manufactured:</strong> {product.metadata.manufacturingDate}
          </p>
          <p>
            <strong>Manufacturer wallet:</strong> {shorten(product.manufacturerWallet, 6)}
          </p>
          <p>
            <strong>Current owner wallet:</strong> {shorten(product.currentOwnerWallet, 6)}
          </p>
          <p>
            <strong>Metadata hash:</strong>{' '}
            <code className="break-all">{product.metadataHash}</code>
          </p>
          <p>
            <strong>Registration tx:</strong>{' '}
            <code className="break-all">{product.registrationTxHash || '—'}</code>
          </p>
        </div>
        {product.registrationStatus === 'REGISTERED' ? (
          <QRCodeDisplay publicProductId={product.publicProductId} />
        ) : (
          <div className="cv-card p-5 text-sm text-slate-600">
            QR codes are available after REGISTERED status.
          </div>
        )}
      </div>

      {isOwner && product.registrationStatus === 'REGISTERED' && user.accountStatus === 'ACTIVE' ? (
        <div className="cv-card mt-6 p-5">
          <h2 className="font-semibold">Initiate transfer</h2>
          {user.role === 'ADMIN' || eligibleRecipients.length ? (
            <select
              className="cv-input mt-3"
              value={recipientId}
              onChange={(e) => setRecipientId(e.target.value)}
            >
              <option value="">Select ACTIVE recipient</option>
              {eligibleRecipients.map((r) => (
                <option key={String(r._id)} value={String(r._id)}>
                  {r.name} · {r.role} · {shorten(r.walletAddress)}
                </option>
              ))}
            </select>
          ) : (
            <div className="mt-3">
              <p className="text-sm text-slate-600">
                Recipient list API is admin-only in Phase 2. Paste the recipient Mongo user id
                (from admin) to initiate a transfer.
              </p>
              <input
                className="cv-input mt-2"
                placeholder="Recipient user id"
                value={recipientId}
                onChange={(e) => setRecipientId(e.target.value)}
              />
            </div>
          )}
          <Button
            className="mt-3"
            type="button"
            disabled={!recipientId || wallet.txPending}
            onClick={() => void initiateTransfer()}
          >
            Transfer via MetaMask
          </Button>
        </div>
      ) : null}

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="mb-3 font-semibold">On-chain history</h2>
          <ProductTimeline events={history} />
        </div>
        <div>
          <h2 className="mb-3 font-semibold">Transfers</h2>
          <div className="space-y-3">
            {transfers.map((t) => (
              <div key={t._id} className="cv-card p-4 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <StatusBadge status={t.status} />
                  <span className="text-xs text-slate-500">{t._id}</span>
                </div>
                <p className="mt-2">
                  {shorten(t.senderWallet)} → {shorten(t.recipientWallet)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
