import type { HistoryEvent } from '../types';
import { EmptyState } from './ui';

export function ProductTimeline({ events }: { events: HistoryEvent[] }) {
  if (!events?.length) {
    return (
      <EmptyState
        title="No on-chain history yet"
        message="Verified blockchain events will appear here after registration and transfers."
      />
    );
  }

  return (
    <ol className="relative space-y-4 border-l-2 border-slate-200 pl-5 sm:pl-6">
      {events.map((ev) => (
        <li key={`${ev.txHash}-${ev.name}-${ev.blockNumber}`} className="relative min-w-0">
          <span className="absolute -left-[1.45rem] top-1 h-3 w-3 rounded-full bg-[var(--cv-teal)] sm:-left-[1.7rem]" />
          <p className="font-semibold text-[var(--cv-navy)]">{ev.name}</p>
          <p className="cv-mono-clip text-xs text-slate-500">
            Block {ev.blockNumber} · {ev.txHash}
          </p>
          <pre className="cv-table-scroll mt-2 max-w-full rounded bg-slate-50 p-2 text-xs text-slate-700">
            {JSON.stringify(ev.args, null, 2)}
          </pre>
        </li>
      ))}
    </ol>
  );
}
