import { useEffect, useId, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Boxes,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Shield,
  Truck,
  UserRound,
  Wallet,
  X,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../store';
import { logout } from '../store/authSlice';
import { resetWallet } from '../store/walletSlice';
import { StatusBadge } from './ui';
import { WalletConnectButton } from './WalletConnectButton';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium ${
    isActive
      ? 'bg-[var(--cv-blue)] text-white'
      : 'text-slate-200 hover:bg-white/10'
  }`;

export function AppLayout() {
  const user = useAppSelector((s) => s.auth.user);
  const dispatch = useAppDispatch();
  const role = user?.role;
  const location = useLocation();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const navId = useId();

  useEffect(() => {
    setMobileNavOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileNavOpen(false);
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [mobileNavOpen]);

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

  function NavItems({ onNavigate }: { onNavigate?: () => void }) {
    return (
      <nav className="flex flex-col gap-1 p-3" aria-label="App">
        {nav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={linkClass}
            onClick={onNavigate}
          >
            <item.icon size={16} aria-hidden />
            {item.label}
          </NavLink>
        ))}
      </nav>
    );
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      {/* Desktop sidebar */}
      <aside className="hidden bg-[var(--cv-navy)] text-white lg:block">
        <div className="border-b border-white/10 px-5 py-5">
          <p className="text-lg font-semibold tracking-tight">ChainVerify</p>
          <p className="mt-1 text-xs text-slate-300">Supply chain authenticity</p>
        </div>
        <NavItems />
      </aside>

      {/* Mobile drawer */}
      {mobileNavOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <button
            type="button"
            className="absolute inset-0 bg-slate-900/50"
            aria-label="Close navigation"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside
            id={navId}
            className="absolute inset-y-0 left-0 flex w-[min(18rem,88vw)] max-w-full flex-col bg-[var(--cv-navy)] text-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
              <div>
                <p className="text-lg font-semibold tracking-tight">ChainVerify</p>
                <p className="mt-0.5 text-xs text-slate-300">Supply chain authenticity</p>
              </div>
              <button
                type="button"
                className="rounded-md p-2 text-white hover:bg-white/10"
                aria-label="Close menu"
                onClick={() => setMobileNavOpen(false)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <NavItems onNavigate={() => setMobileNavOpen(false)} />
            </div>
          </aside>
        </div>
      ) : null}

      <div className="flex min-h-screen min-w-0 flex-col">
        <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="flex items-center gap-3 px-3 py-3 sm:px-6">
            <button
              type="button"
              className="inline-flex shrink-0 items-center justify-center rounded-md border border-slate-200 p-2 text-[var(--cv-navy)] hover:bg-slate-50 lg:hidden"
              aria-label="Open navigation"
              aria-expanded={mobileNavOpen}
              aria-controls={navId}
              onClick={() => setMobileNavOpen(true)}
            >
              <Menu size={20} />
            </button>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-[var(--cv-navy)]">{user?.name}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>{user?.role}</span>
                {user ? <StatusBadge status={user.accountStatus} /> : null}
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
              <div className="hidden sm:block">
                <WalletConnectButton />
              </div>
              <button
                className="cv-btn cv-btn-ghost px-2.5 sm:px-4"
                type="button"
                onClick={() => {
                  dispatch(logout());
                  dispatch(resetWallet());
                }}
              >
                <LogOut size={16} />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
          <div className="border-t border-slate-100 px-3 py-2 sm:hidden">
            <WalletConnectButton />
          </div>
        </header>
        <main className="min-w-0 flex-1 px-3 py-5 sm:px-6 sm:py-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export function PublicLayout() {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const menuId = useId();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  const publicLinks = [
    { to: '/about', label: 'About' },
    { to: '/how-it-works', label: 'How it works' },
    { to: '/verify', label: 'Verify' },
  ];

  return (
    <div className="min-h-screen min-w-0">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:py-4">
          <NavLink to="/" className="shrink-0 text-lg font-semibold text-[var(--cv-navy)]">
            ChainVerify
          </NavLink>

          <nav className="hidden items-center gap-5 text-sm font-medium text-slate-700 md:flex">
            {publicLinks.map((l) => (
              <NavLink key={l.to} to={l.to} className="hover:text-[var(--cv-blue)]">
                {l.label}
              </NavLink>
            ))}
            <NavLink to="/login" className="cv-btn cv-btn-primary">
              Login
            </NavLink>
          </nav>

          <button
            type="button"
            className="inline-flex items-center justify-center rounded-md border border-slate-200 p-2 text-[var(--cv-navy)] hover:bg-slate-50 md:hidden"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls={menuId}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {open ? (
          <div
            id={menuId}
            className="border-t border-slate-200 bg-white px-4 py-3 md:hidden"
          >
            <nav className="flex flex-col gap-1" aria-label="Public">
              {publicLinks.map((l) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  className="rounded-md px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  onClick={() => setOpen(false)}
                >
                  {l.label}
                </NavLink>
              ))}
              <NavLink
                to="/login"
                className="cv-btn cv-btn-primary mt-2 w-full"
                onClick={() => setOpen(false)}
              >
                Login
              </NavLink>
              <NavLink
                to="/register"
                className="cv-btn cv-btn-ghost mt-2 w-full"
                onClick={() => setOpen(false)}
              >
                Register
              </NavLink>
            </nav>
          </div>
        ) : null}
      </header>
      <Outlet />
    </div>
  );
}
