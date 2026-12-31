import { Building2, FilePlus2, FileText, LayoutDashboard, LogOut, Menu, Palette, Users, X, type LucideIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { formatSerial } from '../lib/receiptNumber';
import { signOut, useStore } from '../lib/store';
import { ErrorBoundary } from './ErrorBoundary';
import { OrgLogo, Wordmark } from './brand';
import { attempt } from './toast';
import { cx } from './ui';

const NAV: [string, string, LucideIcon][] = [
  ['/', 'Dashboard', LayoutDashboard], ['/donations/new', 'New donation', FilePlus2], ['/studio', 'Receipt studio', Palette],
  ['/receipts', 'Receipts', FileText], ['/donors', 'Donors', Users], ['/settings', 'Organisation settings', Building2],
];

export function Layout() {
  const { org, signedIn, lastSerial } = useStore();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const nav = useNavigate();
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [loc.pathname]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open]);
  if (!signedIn) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;

  const current = NAV.find(([to]) => (to === '/' ? loc.pathname === '/' : loc.pathname.startsWith(to)))?.[1] ?? '';

  return (
    <div className="min-h-dvh lg:pl-64">
      {open && <div className="fixed inset-0 z-30 bg-slate-900/60 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={cx('fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-slate-900 transition-transform duration-200 lg:visible lg:translate-x-0', open ? 'visible translate-x-0' : 'invisible -translate-x-full')}>
        <div className="flex items-center justify-between px-5 pt-6 pb-5">
          <Wordmark />
          <button type="button" aria-label="Close menu" className="rounded p-1.5 text-slate-300 hover:bg-slate-800 lg:hidden" onClick={() => setOpen(false)}><X size={20} /></button>
        </div>
        <div className="mx-4 mb-4 flex items-center gap-2.5 rounded-full bg-slate-800 py-1.5 pr-4 pl-2">
          <OrgLogo org={org} size={26} />
          <span className="truncate text-[13px] font-medium text-slate-200">{org.name}</span>
        </div>
        <nav aria-label="Main" className="flex-1 space-y-1 overflow-y-auto px-3">
          {NAV.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => cx('group flex h-11 items-center gap-3 rounded-md px-3 text-[15px] font-medium transition-colors', isActive ? 'bg-teal-600 text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white')}>
              {({ isActive }) => <><Icon size={19} aria-hidden className={isActive ? '' : 'text-slate-400 group-hover:text-slate-200'} />{label}</>}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-slate-800 p-4">
          <p className="px-1 text-[13px] text-slate-400">Next serial, any bank or category</p>
          <p className="px-1 font-display text-3xl leading-tight font-semibold text-white tabular-nums">{formatSerial(lastSerial + 1)}</p>
          <button type="button" onClick={() => attempt(() => { signOut(); nav('/login'); })} className="mt-3 flex h-10 w-full items-center gap-3 rounded-md px-1 text-sm font-medium text-slate-300 hover:text-white">
            <LogOut size={17} aria-hidden />Leave demo
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="flex h-15 items-center gap-3 px-4 sm:px-6">
          <button type="button" aria-label="Open menu" className="-ml-1.5 rounded p-2 text-slate-700 hover:bg-slate-100 lg:hidden" onClick={() => setOpen(true)}><Menu size={22} /></button>
          <span className="min-w-0 flex-1 truncate font-display text-lg font-semibold lg:hidden">{current}</span>
          <span className="hidden text-sm text-slate-500 lg:block">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
          {loc.pathname !== '/donations/new' && (
            <Link to="/donations/new" className="ml-auto inline-flex h-10 shrink-0 items-center gap-2 rounded-md bg-teal-600 px-3.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700">
              <FilePlus2 size={17} aria-hidden />New donation
            </Link>
          )}
        </div>
        <p className="border-t border-amber-200 bg-amber-50 px-4 py-1.5 text-[13px] leading-snug text-amber-700 sm:px-6">
          <strong className="font-semibold">Demo with synthetic data.</strong> Records and serials live in this browser only. This is not multi-user concurrency protection.
        </p>
      </header>
      <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:py-8"><ErrorBoundary key={loc.pathname.split('/')[1]}><Outlet /></ErrorBoundary></main>
    </div>
  );
}
