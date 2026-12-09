import { Link } from 'react-router-dom';
import { useAppSelector } from '../../store';
import { StatusBadge } from '../../components/ui';
import { WalletStatus } from '../../components/WalletConnectButton';

export function PendingPage() {
  const user = useAppSelector((s) => s.auth.user)!;
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-semibold text-[var(--cv-navy)]">Account not active yet</h1>
      <div className="mt-3">
        <StatusBadge status={user.accountStatus} />
      </div>
      <p className="mt-4 text-slate-600">
        You can link your MetaMask wallet while waiting. Active supply-chain operations
        unlock after admin approval and on-chain authorization.
      </p>
      {user.rejectionReason ? (
        <p className="mt-3 text-red-700">Reason: {user.rejectionReason}</p>
      ) : null}
      <div className="mt-6">
        <WalletStatus />
      </div>
      <Link className="mt-6 inline-block text-[var(--cv-blue)]" to="/app">
        Back to dashboard
      </Link>
    </div>
  );
}
