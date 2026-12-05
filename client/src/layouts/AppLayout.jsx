import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Map,
  FileText,
  History,
  Download,
  Building2,
  LogOut,
  Menu,
  X,
  Check,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/map', label: 'Lot Map', icon: Map },
  { to: '/properties', label: 'Property Records', icon: FileText },
  { to: '/history', label: 'Activity History', icon: History },
];

function getInitials(name) {
  if (!name) return 'AD';
  const parts = String(name).trim().split(/\s+/);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || 'AD';
}

function SidebarContent({ onNavigate, onClose, showClose }) {
  const [csvState, setCsvState] = useState('idle'); // idle | loading | success | error

  async function handleDownloadCsv() {
    if (csvState === 'loading') return;
    setCsvState('loading');
    try {
      const res = await api.get('/properties/export/csv', {
        responseType: 'blob',
      });
      const blob = res.data;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'subdivision_property_records.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setCsvState('success');
      setTimeout(() => setCsvState('idle'), 3000);
    } catch (err) {
      console.error(
        'CSV download failed:',
        err.response?.status,
        err.response?.data?.message || err.message
      );
      setCsvState('error');
      setTimeout(() => setCsvState('idle'), 4000);
    }
  }

  const csvLabel =
    csvState === 'loading'
      ? 'Downloading…'
      : csvState === 'success'
      ? 'CSV Downloaded'
      : csvState === 'error'
      ? 'Download Failed'
      : 'Download CSV';

  const CsvIcon =
    csvState === 'success'
      ? Check
      : csvState === 'error'
      ? AlertCircle
      : Download;

  const csvStyles =
    csvState === 'success'
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
      : csvState === 'error'
      ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
      : 'bg-slate-800/70 text-emerald-300 border-slate-700/80 hover:bg-slate-800 hover:border-emerald-500/40 hover:text-emerald-200';

  return (
    <>
      {/* Brand Header */}
      <div className="px-6 py-5 border-b border-slate-800/90 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="bg-emerald-500/15 ring-1 ring-emerald-500/30 p-2.5 rounded-xl shrink-0">
            <Building2 className="text-emerald-400" size={20} />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-base tracking-tight text-white leading-tight">
              LotWise
            </div>
            <div className="text-[10px] font-medium uppercase tracking-widest text-slate-400 mt-0.5">
              Subdivision Mgmt
            </div>
          </div>
        </div>
        {showClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-4 py-6 overflow-y-auto">
        <div className="px-3 mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Navigation
        </div>
        <div className="space-y-1.5">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onNavigate}
              className={({ isActive }) =>
                [
                  'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150',
                  isActive
                    ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-950/40'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white',
                ].join(' ')
              }
            >
              <Icon size={18} className="shrink-0" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Export Action Footer */}
      <div className="p-4 border-t border-slate-800/90">
        <button
          type="button"
          onClick={handleDownloadCsv}
          disabled={csvState === 'loading'}
          title={
            csvState === 'error'
              ? 'Download failed. Please try again.'
              : 'Download current property inventory as CSV'
          }
          className={`w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl text-sm font-medium border transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait ${csvStyles}`}
        >
          <CsvIcon size={16} className="shrink-0" />
          <span>{csvLabel}</span>
        </button>
      </div>
    </>
  );
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    function onKey(e) {
      if (e.key === 'Escape') setMobileOpen(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex md:w-64 md:shrink-0 bg-slate-900 text-slate-100 flex-col sticky top-0 h-screen border-r border-slate-800">
        <SidebarContent showClose={false} />
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <>
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-40 md:hidden"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside
            className="fixed inset-y-0 left-0 w-72 max-w-[80vw] bg-slate-900 text-slate-100 z-50 md:hidden flex flex-col shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-label="Main menu"
          >
            <SidebarContent
              onNavigate={() => setMobileOpen(false)}
              onClose={() => setMobileOpen(false)}
              showClose
            />
          </aside>
        </>
      )}

      {/* Main content column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200/80 px-5 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 -ml-2 rounded-lg hover:bg-slate-100 text-slate-700 transition-colors"
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <span className="hidden sm:inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Admin Console
            </span>
            <span className="text-sm font-bold text-slate-900 md:hidden truncate">
              LotWise
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 ring-1 ring-emerald-200 flex items-center justify-center text-xs font-bold shrink-0">
                {getInitials(user?.full_name)}
              </div>
              <div className="text-left leading-tight min-w-0 hidden sm:block">
                <div className="text-sm font-semibold text-slate-800 truncate max-w-[180px]">
                  {user?.full_name || 'Administrator'}
                </div>
                <div className="text-xs text-slate-500 truncate max-w-[180px]">
                  {user?.email || ''}
                </div>
              </div>
            </div>

            <div className="h-6 w-px bg-slate-200 hidden sm:block" />

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium bg-slate-100 hover:bg-slate-200/80 text-slate-700 transition-colors cursor-pointer"
              title="Log out"
            >
              <LogOut size={15} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-7 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}