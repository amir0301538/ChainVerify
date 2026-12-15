import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { productsApi, transfersApi } from '../../api/endpoints';
import { apiErrorMessage } from '../../api/client';
import { sendContractTx, txErrorMessage } from '../../lib/wallet';
import { setLastTxHash, setTxPending } from '../../store/walletSlice';
import { useAppDispatch, useAppSelector } from '../../store';
import { QRCodeDisplay } from '../../components/QRCodeDisplay';
import { ProductTimeline } from '../../components/ProductTimeline';
import { ParticipantSelector } from '../../components/ParticipantSelector';
import {
  Button,
  ErrorState,
  LoadingSpinner,
  PageHeader,
  StatusBadge,
  shorten,
} from '../../components/ui';
import { TransactionStatus } from '../../components/WalletConnectButton';
import type { HistoryEvent, Product, Transfer } from '../../types';

export function ProductDetailPage() {
  const { id = '' } = useParams();
  const user = useAppSelector((s) => s.auth.user)!;
  const wallet = useAppSelector((s) => s.wallet);
  const dispatch = useAppDispatch();
  const [product, setProduct] = useState<Product | null>(null);
  const [history, setHistory] = useState<HistoryEvent[]>([]);
  const [transfers, setTransfers] = useState<Transfer[]>([]);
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
      } catch (err) {
        setError(apiErrorMessage(err));
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  async function initiateTransfer() {
    if (!product || !recipientId) return;
    setError(null);
    setMessage(null);
    try {
      const initiated = await transfersApi.initiate(
        product.publicProductId,
        recipientId,
      );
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

      {isOwner &&
      product.registrationStatus === 'REGISTERED' &&
      user.accountStatus === 'ACTIVE' ? (
        <div className="cv-card mt-6 p-5">
          <h2 className="font-semibold">Initiate transfer</h2>
          <p className="mt-1 text-sm text-slate-600">
            Search ACTIVE participants from the secure directory (excludes you and ADMIN).
          </p>
          <div className="mt-3">
            <ParticipantSelector value={recipientId} onChange={setRecipientId} />
          </div>
          <Button
            className="mt-3 w-full sm:w-auto"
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
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusBadge status={t.status} />
                  <span className="cv-mono-clip max-w-full text-xs text-slate-500">{t._id}</span>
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
