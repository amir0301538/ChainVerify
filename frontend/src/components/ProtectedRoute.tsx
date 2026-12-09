import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAppSelector } from '../store';
import type { AccountStatus, ParticipantRole } from '../types';
import { LoadingSpinner } from './ui';


export function ProtectedRoute({
  roles,
  requireActive,
}: {
  roles?: ParticipantRole[];
  requireActive?: boolean;
}) {
  const auth = useAppSelector((s) => s.auth);
  const location = useLocation();

  if (auth.status === 'loading') {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <LoadingSpinner label="Checking session…" />
      </div>
    );
  }

  if (auth.status !== 'authenticated' || !auth.user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (roles && !roles.includes(auth.user.role)) {
    return <Navigate to="/app" replace />;
  }

  if (
    requireActive &&
    auth.user.accountStatus !== ('ACTIVE' as AccountStatus) &&
    auth.user.role !== 'ADMIN'
  ) {
    return <Navigate to="/app/pending" replace />;
  }

  return <Outlet />;
}

export function RoleGuard({
  roles,
  children,
}: {
  roles: ParticipantRole[];
  children: ReactNode;
}) {
  const user = useAppSelector((s) => s.auth.user);
  if (!user || !roles.includes(user.role)) return null;
  return children;
}
