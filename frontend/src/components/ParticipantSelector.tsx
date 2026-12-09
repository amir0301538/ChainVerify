import { useEffect, useState } from 'react';
import { participantsApi, type DirectoryItem } from '../api/endpoints';
import { apiErrorMessage } from '../api/client';
import { ErrorState, LoadingSpinner, shorten } from './ui';

export function ParticipantSelector({
  value,
  onChange,
  roleFilter,
}: {
  value: string;
  onChange: (id: string) => void;
  roleFilter?: string;
}) {
  const [q, setQ] = useState('');
  const [items, setItems] = useState<DirectoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      void (async () => {
        setLoading(true);
        setError(null);
        try {
          const res = await participantsApi.directory({
            q: q || undefined,
            role: roleFilter,
            limit: 50,
          });
          setItems(res.items);
        } catch (err) {
          setError(apiErrorMessage(err));
        } finally {
          setLoading(false);
        }
      })();
    }, 250);
    return () => window.clearTimeout(handle);
  }, [q, roleFilter]);

  return (
    <div className="space-y-2">
      <input
        className="cv-input"
        placeholder="Search eligible participants…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {loading ? <LoadingSpinner label="Loading directory…" /> : null}
      {error ? <ErrorState message={error} /> : null}
      <select
        className="cv-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">Select ACTIVE recipient</option>
        {items.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name} · {item.role} · {shorten(item.walletAddress)}
          </option>
        ))}
      </select>
      {!loading && !items.length ? (
        <p className="text-xs text-slate-500">No eligible participants found.</p>
      ) : null}
    </div>
  );
}
