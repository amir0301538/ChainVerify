import { NavLink, Outlet } from 'react-router-dom';
import {
  Boxes,
  LayoutDashboard,
  LogOut,
  Package,
  Shield,
  Truck,
  UserRound,
  Wallet,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../store';
import { logout } from '../store/authSlice';
import { resetWallet } from '../store/walletSlice';
import { StatusBadge } from './ui';
import { WalletConnectButton } from './WalletConnectButton';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium ${
    isActive
      ? 'bg-[var(--cv-blue)] text-white'
      : 'text-slate-200 hover:bg-white/10'
  }`;

export function AppLayout() {
  const user = useAppSelector((s) => s.auth.user);
  const dispatch = useAppDispatch();
  const role = user?.role;

  const nav = [
    { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/app/profile', label: 'Profile', icon: UserRound },
    { to: '/app/wallet', label: 'Wallet', icon: Wallet },
    ...(role === 'ADMIN'
      ? [
          { to: '/app/admin/participants', label: 'Participants', icon: Shield },
          { to: '/app/admin/products', label: 'All products', icon: Package },
          { to: '/app/admin/transfers', label: 'Transfers', icon: Truck },
          { to: '/app/admin/transactions', label: 'Tx monitor', icon: Boxes },
        ]
      : []),
    ...(role === 'MANUFACTURER'
      ? [
          { to: '/app/manufacturer/products', label: 'My products', icon: Package },
          { to: '/app/manufacturer/register', label: 'Register product', icon: Boxes },
        ]
      : []),
    ...(role === 'DISTRIBUTOR' || role === 'RETAILER'
      ? [
          { to: '/app/inventory', label: 'Inventory', icon: Package },
          { to: '/app/incoming', label: 'Incoming', icon: Truck },
        ]
      : []),
  ];

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="bg-[var(--cv-navy)] text-white">
        <div className="border-b border-white/10 px-5 py-5">
          <p className="text-lg font-semibold tracking-tight">ChainVerify</p>
          <p className="mt-1 text-xs text-slate-300">Supply chain authenticity</p>
        </div>
        <nav className="flex flex-col gap-1 p-3">
          {nav.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
              <item.icon size={16} />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="flex min-h-screen flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <div>
            <p className="font-semibold text-[var(--cv-navy)]">{user?.name}</p>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>{user?.role}</span>
              {user ? <StatusBadge status={user.accountStatus} /> : null}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <WalletConnectButton />
            <button
              className="cv-btn cv-btn-ghost"
              type="button"
              onClick={() => {
                dispatch(logout());
                dispatch(resetWallet());
              }}
            >
              <LogOut size={16} /> Logout
            </button>
          </div>
        </header>
        <main className="flex-1 px-4 py-6 sm:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export function PublicLayout() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <NavLink to="/" className="text-lg font-semibold text-[var(--cv-navy)]">
            ChainVerify
          </NavLink>
          <nav className="flex items-center gap-4 text-sm font-medium text-slate-700">
            <NavLink to="/about">About</NavLink>
            <NavLink to="/how-it-works">How it works</NavLink>
            <NavLink to="/verify">Verify</NavLink>
            <NavLink to="/login" className="cv-btn cv-btn-primary">
              Login
            </NavLink>
          </nav>
        </div>
      </header>
      <Outlet />
    </div>
  );
}
