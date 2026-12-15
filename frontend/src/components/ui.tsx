import type { ButtonHTMLAttributes, PropsWithChildren, ReactNode } from 'react';

export function LoadingSpinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 text-slate-600" role="status">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-[var(--cv-blue)]" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', message }: { title?: string; message: string }) {
  return (
    <div className="cv-card border-[color-mix(in_srgb,var(--cv-danger)_30%,white)] bg-red-50 p-4 text-red-800">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-sm">{message}</p>
    </div>
  );
}

export function EmptyState({ title, message }: { title: string; message: string }) {
  return (
    <div className="cv-card p-5 text-center text-slate-600 sm:p-8">
      <p className="text-base font-semibold text-[var(--cv-navy)] sm:text-lg">{title}</p>
      <p className="mt-2 text-sm">{message}</p>
    </div>
  );
}

export function DashboardCard({
  title,
  value,
  hint,
}: {
  title: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="cv-card p-4 sm:p-5">
      <p className="text-sm font-medium text-slate-500">{title}</p>
      <p className="mt-2 break-words text-2xl font-semibold text-[var(--cv-navy)] sm:text-3xl">
        {value}
      </p>
      {hint ? <p className="mt-2 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

/** Desktop table + mobile stacked cards. Children: desktop table body; mobile: card list. */
export function ResponsiveDataView({
  desktop,
  mobile,
}: {
  desktop: ReactNode;
  mobile: ReactNode;
}) {
  return (
    <>
      <div className="cv-card cv-table-scroll hidden md:block">{desktop}</div>
      <div className="space-y-3 md:hidden">{mobile}</div>
    </>
  );
}

export function StatusBadge({
  status,
}: {
  status: string;
}) {
  const map: Record<string, string> = {
    ACTIVE: 'bg-emerald-100 text-emerald-800',
    PENDING_APPROVAL: 'bg-amber-100 text-amber-800',
    APPROVED_PENDING_CHAIN: 'bg-sky-100 text-sky-800',
    REJECTED: 'bg-red-100 text-red-800',
    SUSPENDED: 'bg-slate-200 text-slate-700',
    REGISTERED: 'bg-emerald-100 text-emerald-800',
    PENDING_BLOCKCHAIN: 'bg-amber-100 text-amber-800',
    AWAITING_RECEIPT: 'bg-sky-100 text-sky-800',
    COMPLETED: 'bg-emerald-100 text-emerald-800',
    CANCELLED: 'bg-slate-200 text-slate-700',
    FAILED: 'bg-red-100 text-red-800',
    AUTHENTIC: 'bg-emerald-100 text-emerald-800',
    NOT_FOUND: 'bg-slate-200 text-slate-700',
    NOT_REGISTERED: 'bg-amber-100 text-amber-800',
    HASH_MISMATCH: 'bg-red-100 text-red-800',
    BLOCKCHAIN_UNAVAILABLE: 'bg-orange-100 text-orange-800',
  };
  return (
    <span
      className={`inline-flex rounded-md px-2.5 py-1 text-xs font-semibold ${map[status] || 'bg-slate-100 text-slate-700'}`}
    >
      {status.replaceAll('_', ' ')}
    </span>
  );
}

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'teal' | 'ghost';
}) {
  const styles =
    variant === 'teal'
      ? 'cv-btn cv-btn-teal'
      : variant === 'ghost'
        ? 'cv-btn cv-btn-ghost'
        : 'cv-btn cv-btn-primary';
  return <button className={`${styles} ${className}`} {...props} />;
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1
          className="font-semibold text-[var(--cv-navy)]"
          style={{ fontSize: 'var(--cv-text-title)' }}
        >
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-1 break-words text-sm text-slate-600 sm:text-base">{subtitle}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function FormField({
  label,
  children,
  error,
}: PropsWithChildren<{ label: string; error?: string }>) {
  return (
    <label className="block">
      <span className="cv-label">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-sm text-red-600">{error}</span> : null}
    </label>
  );
}

export function ConfirmationDialog({
  open,
  title,
  message,
  onConfirm,
  onCancel,
  confirming,
}: {
  open: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  confirming?: boolean;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-3 sm:items-center sm:p-4">
      <div className="cv-card max-h-[min(90dvh,36rem)] w-full max-w-md overflow-y-auto p-5 sm:p-6">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="mt-2 text-sm text-slate-600">{message}</p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" className="w-full sm:w-auto" onClick={onCancel} disabled={confirming}>
            Cancel
          </Button>
          <Button className="w-full sm:w-auto" onClick={onConfirm} disabled={confirming}>
            {confirming ? 'Working…' : 'Confirm'}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function shorten(addr?: string | null, size = 4) {
  if (!addr) return '—';
  return `${addr.slice(0, 2 + size)}…${addr.slice(-size)}`;
}
