import { useAppSelector } from '../../store';
import { PageHeader, StatusBadge, shorten } from '../../components/ui';

export function ProfilePage() {
  const user = useAppSelector((s) => s.auth.user)!;
  return (
    <div>
      <PageHeader title="My profile" subtitle="Current authenticated participant" />
      <div className="cv-card grid gap-3 p-4 text-sm sm:grid-cols-2 sm:p-6">
        <p className="min-w-0 break-words">
          <strong>Name:</strong> {user.name}
        </p>
        <p className="min-w-0 break-all">
          <strong>Email:</strong> {user.email}
        </p>
        <p>
          <strong>Role:</strong> {user.role}
        </p>
        <p>
          <strong>Requested role:</strong> {user.requestedRole}
        </p>
        <p>
          <strong>Status:</strong> <StatusBadge status={user.accountStatus} />
        </p>
        <p>
          <strong>Wallet:</strong> {shorten(user.walletAddress, 6)}
        </p>
      </div>
    </div>
  );
}
