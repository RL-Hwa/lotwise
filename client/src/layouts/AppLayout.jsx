import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Map,
  FileText,
  History,
  Download,
  Building2,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/map', label: 'Lot Map', icon: Map },
  { to: '/properties', label: 'Property Records', icon: FileText },
  { to: '/history', label: 'Activity History', icon: History },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }
  
  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside className="w-64 flex-shrink-0 bg-slate-900 text-slate-100 flex flex-col">
        {/* Brand */}
        <div className="px-6 py-5 border-b border-slate-800 flex items-center gap-3">
          <div className="bg-emerald-600/20 p-2 rounded-md">
            <Building2 className="text-emerald-400" size={22} />
          </div>
          <div>
            <div className="font-bold text-lg leading-tight">LotWise</div>
            <div className="text-[11px] uppercase tracking-wide text-slate-400">
              Subdivision Management
            </div>
          </div>
        </div>

        {/* Primary navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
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

        {/* Secondary action: Download CSV */}
        <div className="px-3 py-4 border-t border-slate-800">
          <a
            href="http://localhost:5000/api/properties/export/csv"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-emerald-300 hover:bg-slate-800 hover:text-emerald-200 transition"
            title="Live CSV export (authentication will be wired in a later part)"
          >
            <Download size={18} />
            <span>Download CSV</span>
          </a>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex-1 flex flex-col min-w-0">
                <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <div className="text-sm text-slate-500">Admin Console</div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              <div className="text-right leading-tight">
                <div className="text-sm font-medium text-slate-800 truncate max-w-[180px]">
                  {user?.full_name || 'Administrator'}
                </div>
                <div className="text-xs text-slate-500 truncate max-w-[180px]">
                  {user?.email || ''}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1 px-3 py-1.5 rounded-md text-sm bg-slate-100 hover:bg-slate-200 text-slate-700"
            >
              <LogOut size={16} />
              <span>Logout</span>
            </button>
          </div>
        </header>
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}