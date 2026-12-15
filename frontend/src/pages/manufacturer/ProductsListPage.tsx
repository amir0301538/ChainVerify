import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { productsApi } from '../../api/endpoints';
import { apiErrorMessage } from '../../api/client';
import { useAppSelector } from '../../store';
import {
  EmptyState,
  ErrorState,
  LoadingSpinner,
  PageHeader,
  StatusBadge,
} from '../../components/ui';
import type { Product } from '../../types';

export function ProductsListPage({ mode }: { mode?: 'all' | 'mine' | 'inventory' }) {
  const user = useAppSelector((s) => s.auth.user)!;
  const [rows, setRows] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const all = await productsApi.list();
        const uid = String(user.id || user._id);
        let filtered = all;
        if (mode === 'mine') {
          filtered = all.filter((p) => String(p.manufacturerUserId) === uid);
        } else if (mode === 'inventory') {
          filtered = all.filter((p) => String(p.currentOwnerUserId) === uid);
        }
        setRows(filtered);
      } catch (err) {
        setError(apiErrorMessage(err));
      } finally {
        setLoading(false);
      }
    })();
  }, [user, mode]);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error} />;
  if (!rows.length) {
    return (
      <EmptyState title="No products" message="No products match this view yet." />
    );
  }

  return (
    <div>
      <PageHeader title={mode === 'all' ? 'All products' : mode === 'inventory' ? 'My inventory' : 'My products'} />
      <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
        {rows.map((p) => (
          <Link
            key={p._id}
            to={`/app/products/${p.publicProductId}`}
            className="cv-card block p-4 transition hover:border-[var(--cv-blue)] sm:p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="break-words font-semibold text-[var(--cv-navy)]">
                  {p.metadata.productName}
                </p>
                <p className="break-all text-sm text-slate-500">{p.publicProductId}</p>
              </div>
              <StatusBadge status={p.registrationStatus} />
            </div>
            <p className="mt-3 text-sm text-slate-600">Batch {p.metadata.batchNumber}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
