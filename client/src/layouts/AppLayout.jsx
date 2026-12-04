import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Map,
  FileText,
  History,
  Download,
  Building2,
} from 'lucide-react';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/map', label: 'Lot Map', icon: Map },
  { to: '/properties', label: 'Property Records', icon: FileText },
  { to: '/history', label: 'Activity History', icon: History },
];

export default function AppLayout() {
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
          <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            Administrator
          </div>
        </header>
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}