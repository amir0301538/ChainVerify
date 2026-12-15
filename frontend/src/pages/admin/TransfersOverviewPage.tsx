import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { productsApi, transfersApi } from '../../api/endpoints';
import { apiErrorMessage } from '../../api/client';
import {
  EmptyState,
  ErrorState,
  LoadingSpinner,
  PageHeader,
  ResponsiveDataView,
  StatusBadge,
  shorten,
} from '../../components/ui';
import type { Transfer } from '../../types';

export function TransfersOverviewPage() {
  const [rows, setRows] = useState<Transfer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const products = await productsApi.list();
        const lists = await Promise.all(
          products.map((p) => transfersApi.list(p.publicProductId).catch(() => [])),
        );
        setRows(lists.flat());
      } catch (err) {
        setError(apiErrorMessage(err));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error} />;
  if (!rows.length) {
    return <EmptyState title="No transfers" message="No transfer records yet." />;
  }

  return (
    <div>
      <PageHeader title="Transfer overview" />
      <ResponsiveDataView
        desktop={
          <table className="min-w-[720px] w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">From</th>
                <th className="px-4 py-3">To</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Initiation tx</th>
                <th className="px-4 py-3">Receipt tx</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t._id} className="border-t border-slate-100">
                  <td className="px-4 py-3">
                    <Link
                      className="text-[var(--cv-blue)]"
                      to={`/app/products/${t.publicProductId}`}
                    >
                      {t.publicProductId}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{shorten(t.senderWallet)}</td>
                  <td className="px-4 py-3">{shorten(t.recipientWallet)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={t.status} />
                  </td>
                  <td className="px-4 py-3">{shorten(t.initiationTxHash, 6)}</td>
                  <td className="px-4 py-3">{shorten(t.receiptTxHash, 6)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        }
        mobile={rows.map((t) => (
          <div key={t._id} className="cv-card space-y-2 p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link
                className="font-semibold text-[var(--cv-blue)]"
                to={`/app/products/${t.publicProductId}`}
              >
                {t.publicProductId}
              </Link>
              <StatusBadge status={t.status} />
            </div>
            <p className="text-slate-600">
              {shorten(t.senderWallet)} → {shorten(t.recipientWallet)}
            </p>
            <p className="text-xs text-slate-500">
              Init {shorten(t.initiationTxHash, 6)} · Receipt {shorten(t.receiptTxHash, 6)}
            </p>
          </div>
        ))}
      />
    </div>
  );
}
