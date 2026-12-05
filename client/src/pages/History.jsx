import { useEffect, useState } from 'react';
import {
  Search,
  X,
  PlusCircle,
  Pencil,
  ArrowRightLeft,
  Trash2,
} from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';

// Display label + value are kept separate on purpose:
//   - value: exact string the backend expects in ?action=
//   - label: readable text shown in the dropdown
// If you change one, keep the other consistent.
const ACTIONS = [
  { value: 'created', label: 'Created' },
  { value: 'updated', label: 'Updated' },
  { value: 'status_changed', label: 'Status Changed' },
  { value: 'deleted', label: 'Deleted' },
];

// Chip styling per action. Same colors as the dashboard for consistency.
const ACTION_META = {
  created: {
    icon: PlusCircle,
    label: 'Created',
    chip: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  },
  updated: {
    icon: Pencil,
    label: 'Updated',
    chip: 'text-slate-700 bg-slate-50 border-slate-200',
  },
  status_changed: {
    icon: ArrowRightLeft,
    label: 'Status Changed',
    chip: 'text-amber-700 bg-amber-50 border-amber-200',
  },
  deleted: {
    icon: Trash2,
    label: 'Deleted',
    chip: 'text-rose-700 bg-rose-50 border-rose-200',
  },
};

function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function History() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  // Filters (controlled)
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('');

  // Debounced fetch on filter change and after retry.
  useEffect(() => {
    let cancelled = false;
    const timeoutId = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const params = {};
        if (search.trim()) params.search = search.trim();
        if (action) params.action = action;
        const res = await api.get('/history', { params });
        if (!cancelled) setHistory(res.data.history || []);
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message || 'Failed to load activity history.'
          );
          setHistory([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, [search, action, reloadKey]);

  const hasFilters = Boolean(search || action);

  function handleClear() {
    setSearch('');
    setAction('');
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Activity History
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Every property event, newest first. Records are preserved even
            after a property is deleted.
          </p>
        </div>
        {hasFilters && (
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-sm bg-slate-100 hover:bg-slate-200 text-slate-700"
          >
            <X size={14} />
            Clear Filters
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="relative">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            size={16}
          />
          <input
            type="text"
            placeholder="Search property code or summary"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <select
          value={action}
          onChange={(e) => setAction(e.target.value)}
          className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="">All Actions</option>
          {ACTIONS.map((a) => (
            <option key={a.value} value={a.value}>
              {a.label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingState message="Loading activity history…" />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      ) : history.length === 0 ? (
        <EmptyState
          title="No activity recorded"
          description={
            hasFilters
              ? 'No events match your search or filter.'
              : 'Create a property to start an audit trail.'
          }
          action={
            hasFilters ? (
              <button
                type="button"
                onClick={handleClear}
                className="px-4 py-2 text-sm font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800"
              >
                Clear filters
              </button>
            ) : null
          }
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="text-left px-4 py-3 font-medium whitespace-nowrap">
                    Date / Time
                  </th>
                  <th className="text-left px-4 py-3 font-medium whitespace-nowrap">
                    Property
                  </th>
                  <th className="text-left px-4 py-3 font-medium whitespace-nowrap">
                    Action
                  </th>
                  <th className="text-left px-4 py-3 font-medium">Summary</th>
                  <th className="text-left px-4 py-3 font-medium whitespace-nowrap">
                    Old Status
                  </th>
                  <th className="text-left px-4 py-3 font-medium whitespace-nowrap">
                    New Status
                  </th>
                  <th className="text-left px-4 py-3 font-medium">Actor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((h) => {
                  const meta = ACTION_META[h.action] || {
                    icon: Pencil,
                    label: h.action,
                    chip: 'text-slate-700 bg-slate-50 border-slate-200',
                  };
                  const Icon = meta.icon;
                  return (
                    <tr key={h.id} className="hover:bg-slate-50 align-top">
                      <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                        {formatDateTime(h.created_at)}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                        {h.property_code}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${meta.chip}`}
                        >
                          <Icon size={12} />
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-700 max-w-xs">
                        {h.summary}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {h.old_status ? (
                          <StatusBadge status={h.old_status} />
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {h.new_status ? (
                          <StatusBadge status={h.new_status} />
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-slate-800">
                          {h.actor_name_snapshot || '—'}
                        </div>
                        {h.actor_email_snapshot && (
                          <div className="text-xs text-slate-500">
                            {h.actor_email_snapshot}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}