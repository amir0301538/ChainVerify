import { useEffect, useState } from 'react';
import { productsApi, transfersApi, healthApi } from '../../api/endpoints';
import { apiErrorMessage } from '../../api/client';
import {
  EmptyState,
  ErrorState,
  LoadingSpinner,
  PageHeader,
  shorten,
} from '../../components/ui';

interface TxRow {
  hash: string;
  type: string;
  related: string;
}

export function TransactionsMonitorPage() {
  const [rows, setRows] = useState<TxRow[]>([]);
  const [contract, setContract] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const chain = await healthApi.blockchain();
        setContract(chain.contractAddress || '');
        const products = await productsApi.list();
        const txs: TxRow[] = [];
        for (const p of products) {
          if (p.registrationTxHash) {
            txs.push({
              hash: p.registrationTxHash,
              type: 'REGISTER_PRODUCT',
              related: p.publicProductId,
            });
          }
          const transfers = await transfersApi.list(p.publicProductId).catch(() => []);
          for (const t of transfers) {
            if (t.initiationTxHash) {
              txs.push({
                hash: t.initiationTxHash,
                type: 'TRANSFER_INITIATE',
                related: t.publicProductId,
              });
            }
            if (t.receiptTxHash) {
              txs.push({
                hash: t.receiptTxHash,
                type: 'TRANSFER_RECEIVE',
                related: t.publicProductId,
              });
            }
          }
        }
        setRows(txs);
      } catch (err) {
        setError(apiErrorMessage(err));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error} />;

  return (
    <div>
      <PageHeader
        title="Blockchain transaction monitor"
        subtitle={`Derived from product/transfer records (no dedicated block explorer configured). Contract ${shorten(contract, 6)}`}
      />
      <div className="cv-card mb-4 border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
        Gap: Phase 2 does not expose a `GET /blockchain-transactions` list API. This page
        aggregates known hashes from products and transfers instead of inventing explorer links.
      </div>
      {!rows.length ? (
        <EmptyState title="No transactions yet" message="Register products or run transfers first." />
      ) : (
        <div className="cv-card overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Related product</th>
                <th className="px-4 py-3">Tx hash</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={`${r.type}-${r.hash}`} className="border-t border-slate-100">
                  <td className="px-4 py-3">{r.type}</td>
                  <td className="px-4 py-3">{r.related}</td>
                  <td className="px-4 py-3">
                    <code className="break-all text-xs">{r.hash}</code>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      className="text-[var(--cv-blue)] underline"
                      type="button"
                      onClick={() => navigator.clipboard.writeText(r.hash)}
                    >
                      Copy
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
