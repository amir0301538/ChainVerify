import { useEffect, useState } from 'react';
import { blockchainTxApi } from '../../api/endpoints';
import { apiErrorMessage } from '../../api/client';
import {
  Button,
  EmptyState,
  ErrorState,
  LoadingSpinner,
  PageHeader,
  ResponsiveDataView,
  StatusBadge,
  shorten,
} from '../../components/ui';

export function TransactionsMonitorPage() {
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [items, setItems] = useState<
    Awaited<ReturnType<typeof blockchainTxApi.list>>['items']
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const limit = 20;

  async function load(nextPage = page) {
    setLoading(true);
    setError(null);
    try {
      const res = await blockchainTxApi.list({
        q: q || undefined,
        type: type || undefined,
        status: status || undefined,
        page: nextPage,
        limit,
      });
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load(1);
  }, []);

  const pages = Math.max(1, Math.ceil(total / limit));

  return (
    <div>
      <PageHeader
        title="Blockchain transaction monitor"
        subtitle="Live records from blockchainTransactions (backend-verified receipts)"
      />
      <div className="cv-card mb-4 grid gap-3 p-3 sm:grid-cols-2 sm:p-4 lg:grid-cols-4">
        <input
          className="cv-input"
          placeholder="Search hash/sender…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select className="cv-input" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All types</option>
          <option value="AUTHORIZE_PARTICIPANT">AUTHORIZE_PARTICIPANT</option>
          <option value="REGISTER_PRODUCT">REGISTER_PRODUCT</option>
          <option value="TRANSFER_INITIATE">TRANSFER_INITIATE</option>
          <option value="TRANSFER_RECEIVE">TRANSFER_RECEIVE</option>
        </select>
        <select
          className="cv-input"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">All statuses</option>
          <option value="CONFIRMED">CONFIRMED</option>
          <option value="PENDING">PENDING</option>
          <option value="FAILED">FAILED</option>
        </select>
        <Button type="button" className="w-full" onClick={() => void load(1)}>
          Apply filters
        </Button>
      </div>

      {error ? <ErrorState message={error} /> : null}
      {loading ? <LoadingSpinner /> : null}

      {!loading && !items.length ? (
        <EmptyState
          title="No transactions recorded"
          message="Verified receipts appear here after on-chain confirmations."
        />
      ) : null}

      {!loading && items.length ? (
        <ResponsiveDataView
          desktop={
            <table className="min-w-[900px] w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Sender</th>
                  <th className="px-4 py-3">Block</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Tx hash</th>
                  <th className="px-4 py-3">When</th>
                </tr>
              </thead>
              <tbody>
                {items.map((r) => (
                  <tr key={r.id} className="border-t border-slate-100">
                    <td className="px-4 py-3">{r.type}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-4 py-3">{shorten(r.sender)}</td>
                    <td className="px-4 py-3">{r.blockNumber}</td>
                    <td className="px-4 py-3">
                      {(r.product as { publicProductId?: string } | null)?.publicProductId ||
                        '—'}
                    </td>
                    <td className="px-4 py-3">
                      <code className="break-all text-xs">{r.txHash}</code>
                      <button
                        className="ml-2 text-[var(--cv-blue)] underline"
                        type="button"
                        onClick={() => navigator.clipboard.writeText(r.txHash)}
                      >
                        Copy
                      </button>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {r.createdAt ? new Date(r.createdAt).toLocaleString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          }
          mobile={items.map((r) => (
            <div key={r.id} className="cv-card space-y-2 p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[var(--cv-navy)]">{r.type}</span>
                <StatusBadge status={r.status} />
              </div>
              <p className="text-slate-600">
                Sender {shorten(r.sender)} · Block {r.blockNumber}
              </p>
              <p className="text-slate-600">
                Product{' '}
                {(r.product as { publicProductId?: string } | null)?.publicProductId || '—'}
              </p>
              <div className="flex items-center justify-between gap-2">
                <code className="text-xs text-slate-700" title={r.txHash}>
                  {shorten(r.txHash, 6)}
                </code>
                <button
                  className="shrink-0 text-sm text-[var(--cv-blue)] underline"
                  type="button"
                  onClick={() => navigator.clipboard.writeText(r.txHash)}
                >
                  Copy hash
                </button>
              </div>
              <p className="text-xs text-slate-500">
                {r.createdAt ? new Date(r.createdAt).toLocaleString() : '—'}
              </p>
            </div>
          ))}
        />
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button
          variant="ghost"
          type="button"
          disabled={page <= 1}
          onClick={() => void load(page - 1)}
        >
          Previous
        </Button>
        <span className="text-sm text-slate-600">
          Page {page} / {pages} ({total} total)
        </span>
        <Button
          variant="ghost"
          type="button"
          disabled={page >= pages}
          onClick={() => void load(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
