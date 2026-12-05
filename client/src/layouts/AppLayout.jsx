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
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/map', label: 'Lot Map', icon: Map },
  { to: '/properties', label: 'Property Records', icon: FileText },
  { to: '/history', label: 'Activity History', icon: History },
];

// Reusable sidebar content: renders the brand, primary navigation, and the
// Download CSV button. Used by BOTH the desktop sidebar and the mobile drawer
// so the two stay in sync automatically.
function SidebarContent({ onNavigate, onClose, showClose }) {
  const [csvState, setCsvState] = useState('idle'); // idle | loading | success | error

  async function handleDownloadCsv() {
    if (csvState === 'loading') return;
    setCsvState('loading');
    try {
      // responseType 'blob' preserves the CSV bytes (including the UTF-8 BOM
      // from Part 14) and lets us hand a File object straight to the browser.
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
      // Log the real reason server-side / in DevTools; show only a short
      // status on the button, since this is a sidebar action not a page.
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
      ? 'Downloaded'
      : csvState === 'error'
      ? 'Download failed'
      : 'Download CSV';

  return (
    <>
      <div className="px-6 py-5 border-b border-slate-800 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="bg-emerald-600/20 p-2 rounded-md flex-shrink-0">
            <Building2 className="text-emerald-400" size={22} />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-lg leading-tight">LotWise</div>
            <div className="text-[11px] uppercase tracking-wide text-slate-400">
              Subdivision Management
            </div>
          </div>
        </div>
        {showClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-slate-800 text-slate-300"
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        )}
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              [
                'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition',
                isActive
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white',
              ].join(' ')
            }
          >
            <Icon size={18} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="px-3 py-4 border-t border-slate-800">
        <button
          type="button"
          onClick={handleDownloadCsv}
          disabled={csvState === 'loading'}
          title={
            csvState === 'error'
              ? 'Download failed. Please try again.'
              : 'Download current property inventory as CSV'
          }
          className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-emerald-300 hover:bg-slate-800 hover:text-emerald-200 transition disabled:opacity-60 disabled:cursor-wait"
        >
          <Download size={18} />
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
      {/* Desktop sidebar: hidden below the md breakpoint (768 px). */}
      <aside className="hidden md:flex md:w-64 md:flex-shrink-0 bg-slate-900 text-slate-100 flex-col">
        <SidebarContent showClose={false} />
      </aside>

      {/* Mobile drawer: overlay + slide-in panel, only rendered when open. */}
      {mobileOpen && (
        <>
          <div
            className="fixed inset-0 bg-slate-900/50 z-40 md:hidden"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside
            className="fixed inset-y-0 left-0 w-72 max-w-[80vw] bg-slate-900 text-slate-100 z-40 md:hidden flex flex-col shadow-xl"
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

      {/* Main column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 -ml-2 rounded-md hover:bg-slate-100 text-slate-700"
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <div className="text-sm text-slate-500 hidden sm:block">
              Admin Console
            </div>
            <div className="text-sm font-semibold text-slate-900 md:hidden truncate">
              LotWise
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500 flex-shrink-0" />
              <div className="text-right leading-tight min-w-0">
                <div className="text-sm font-medium text-slate-800 truncate max-w-[120px] sm:max-w-[180px]">
                  {user?.full_name || 'Administrator'}
                </div>
                <div className="text-xs text-slate-500 truncate max-w-[120px] sm:max-w-[180px] hidden sm:block">
                  {user?.email || ''}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-md text-sm bg-slate-100 hover:bg-slate-200 text-slate-700"
              title="Log out"
            >
              <LogOut size={16} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}