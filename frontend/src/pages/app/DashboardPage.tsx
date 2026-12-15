import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { participantsApi, productsApi, transfersApi } from '../../api/endpoints';
import { useAppSelector } from '../../store';
import { DashboardCard, LoadingSpinner, PageHeader, StatusBadge } from '../../components/ui';
import type { Product, Transfer, User } from '../../types';

export function DashboardPage() {
  const user = useAppSelector((s) => s.auth.user)!;
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [participants, setParticipants] = useState<User[]>([]);
  const [incoming, setIncoming] = useState<Transfer[]>([]);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      try {
        if (user.role === 'ADMIN') {
          const [p, parts] = await Promise.all([
            productsApi.list(),
            participantsApi.list(),
          ]);
          setProducts(p);
          setParticipants(parts);
        } else {
          const p = await productsApi.list();
          setProducts(p);
          const mine = p.filter(
            (x) =>
              String(x.currentOwnerUserId) === String(user.id || user._id) ||
              String(x.pendingOwnerUserId) === String(user.id || user._id),
          );
          const transferLists = await Promise.all(
            mine.map((x) => transfersApi.list(x.publicProductId).catch(() => [])),
          );
          setIncoming(
            transferLists
              .flat()
              .filter(
                (t) =>
                  String(t.recipientUserId) === String(user.id || user._id) &&
                  t.status === 'AWAITING_RECEIPT',
              ),
          );
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [user]);

  if (loading) return <LoadingSpinner />;

  const pendingApps = participants.filter((p) => p.accountStatus === 'PENDING_APPROVAL');
  const owned = products.filter(
    (p) => String(p.currentOwnerUserId) === String(user.id || user._id),
  );

  return (
    <div>
      <PageHeader
        title={`${user.role} dashboard`}
        subtitle="Live data from ChainVerify APIs"
        actions={<StatusBadge status={user.accountStatus} />}
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        {user.role === 'ADMIN' ? (
          <>
            <DashboardCard title="Participants" value={participants.length} />
            <DashboardCard title="Pending applications" value={pendingApps.length} />
            <DashboardCard title="Products" value={products.length} />
            <DashboardCard
              title="Registered"
              value={products.filter((p) => p.registrationStatus === 'REGISTERED').length}
            />
          </>
        ) : (
          <>
            <DashboardCard title="Owned products" value={owned.length} />
            <DashboardCard title="Incoming transfers" value={incoming.length} />
            <DashboardCard
              title="Wallet linked"
              value={user.walletAddress ? 'Yes' : 'No'}
            />
            <DashboardCard title="Status" value={user.accountStatus.replaceAll('_', ' ')} />
          </>
        )}
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <div className="cv-card p-5">
          <h2 className="font-semibold">Quick links</h2>
          <ul className="mt-3 space-y-2 text-sm text-[var(--cv-blue)]">
            <li>
              <Link to="/app/wallet">Manage wallet</Link>
            </li>
            {user.role === 'ADMIN' ? (
              <li>
                <Link to="/app/admin/participants">Review participants</Link>
              </li>
            ) : null}
            {user.role === 'MANUFACTURER' ? (
              <li>
                <Link to="/app/manufacturer/register">Register product</Link>
              </li>
            ) : null}
            {user.role === 'DISTRIBUTOR' || user.role === 'RETAILER' ? (
              <li>
                <Link to="/app/incoming">Confirm incoming receipts</Link>
              </li>
            ) : null}
          </ul>
        </div>
        <div className="cv-card p-5 text-sm text-slate-600">
          <h2 className="font-semibold text-[var(--cv-navy)]">Status guidance</h2>
          <p className="mt-2">
            Restricted product operations require <strong>ACTIVE</strong> status and a
            backend-verified wallet. Pending users can still connect MetaMask and wait
            for admin approval / on-chain authorization.
          </p>
        </div>
      </div>
    </div>
  );
}
