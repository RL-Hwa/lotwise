import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  Clock,
  BadgeCheck,
  RefreshCw,
  PlusCircle,
  Pencil,
  ArrowRightLeft,
  Trash2,
  ArrowRight,
} from 'lucide-react';
import api from '../services/api';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';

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
    label: 'Status changed',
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

const ACCENTS = {
  slate: 'bg-slate-100 text-slate-700',
  emerald: 'bg-emerald-100 text-emerald-700',
  amber: 'bg-amber-100 text-amber-700',
  rose: 'bg-rose-100 text-rose-700',
};

function StatCard({ icon: Icon, label, value, helper, accent = 'slate' }) {
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4">
      <div className="flex items-center justify-between">
        <div className="text-sm font-medium text-slate-600">{label}</div>
        <div className={`p-2 rounded-md ${ACCENTS[accent]}`}>
          <Icon size={18} />
        </div>
      </div>
      <div className="mt-3 text-3xl font-semibold text-slate-900">{value}</div>
      {helper && <div className="mt-1 text-xs text-slate-500">{helper}</div>}
    </div>
  );
}

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get('/dashboard/summary');
        if (!cancelled) setSummary(res.data);
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message || 'Failed to load dashboard.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  function handleRefresh() {
    setReloadKey((k) => k + 1);
  }

  // First-load states. After the first successful load, subsequent refresh
  // errors appear as an inline banner without hiding the previous data.
  if (!summary && loading) {
    return <LoadingState message="Loading dashboard…" />;
  }
  if (!summary && error) {
    return <ErrorState message={error} onRetry={handleRefresh} />;
  }
  if (!summary) return null;

  const total = summary.totalProperties ?? 0;
  const available = summary.availableProperties ?? 0;
  const reserved = summary.reservedProperties ?? 0;
  const sold = summary.soldProperties ?? 0;
  const recentActivities = summary.recentActivities || [];

  // Guard against division by zero when the properties table is empty.
  const pct = (n) => (total > 0 ? Math.round((n / total) * 100) : 0);

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">
            Live inventory overview for the subdivision.
          </p>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-60"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      {error && summary && (
        <div className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Building2}
          label="Total Properties"
          value={total}
          helper="Lots and houses in inventory"
          accent="slate"
        />
        <StatCard
          icon={CheckCircle2}
          label="Available"
          value={available}
          helper={`${pct(available)}% of inventory`}
          accent="emerald"
        />
        <StatCard
          icon={Clock}
          label="Reserved"
          value={reserved}
          helper={`${pct(reserved)}% of inventory`}
          accent="amber"
        />
        <StatCard
          icon={BadgeCheck}
          label="Sold"
          value={sold}
          helper={`${pct(sold)}% of inventory`}
          accent="rose"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h2 className="text-base font-semibold text-slate-900">
            Availability Breakdown
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Share of current inventory by status.
          </p>

          {total === 0 ? (
            <div className="mt-4 text-sm text-slate-500">
              No properties in inventory yet. Add one from{' '}
              <Link to="/properties" className="text-emerald-700 underline">
                Property Records
              </Link>
              .
            </div>
          ) : (
            <>
              <div className="mt-4 h-3 w-full rounded-full bg-slate-100 overflow-hidden flex">
                {available > 0 && (
                  <div
                    className="bg-emerald-500"
                    style={{ width: `${pct(available)}%` }}
                    title={`Available: ${available}`}
                  />
                )}
                {reserved > 0 && (
                  <div
                    className="bg-amber-400"
                    style={{ width: `${pct(reserved)}%` }}
                    title={`Reserved: ${reserved}`}
                  />
                )}
                {sold > 0 && (
                  <div
                    className="bg-rose-500"
                    style={{ width: `${pct(sold)}%` }}
                    title={`Sold: ${sold}`}
                  />
                )}
              </div>

              <div className="mt-5 space-y-3">
                {[
                  { label: 'Available', count: available, color: 'bg-emerald-500' },
                  { label: 'Reserved', count: reserved, color: 'bg-amber-400' },
                  { label: 'Sold', count: sold, color: 'bg-rose-500' },
                ].map((row) => (
                  <div key={row.label}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-700">{row.label}</span>
                      <span className="text-slate-500">
                        {row.count} ({pct(row.count)}%)
                      </span>
                    </div>
                    <div className="mt-1 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full ${row.color}`}
                        style={{ width: `${pct(row.count)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Recent Activity
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Five most recent audit events.
              </p>
            </div>
            <Link
              to="/history"
              className="inline-flex items-center gap-1 text-sm font-medium text-emerald-700 hover:underline whitespace-nowrap"
            >
              View all
              <ArrowRight size={14} />
            </Link>
          </div>

          {recentActivities.length === 0 ? (
            <div className="p-5 text-sm text-slate-500">
              No activity yet. Create a property to see events here.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentActivities.map((a) => {
                const meta = ACTION_META[a.action] || {
                  icon: Pencil,
                  label: a.action,
                  chip: 'text-slate-700 bg-slate-50 border-slate-200',
                };
                const Icon = meta.icon;
                return (
                  <li key={a.id} className="px-5 py-3">
                    <div className="flex items-start gap-3">
                      <div className={`p-1.5 rounded-md border ${meta.chip}`}>
                        <Icon size={14} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-sm font-medium text-slate-900 truncate">
                            {a.property_code} — {meta.label}
                          </div>
                          <div className="text-xs text-slate-500 whitespace-nowrap">
                            {formatDateTime(a.created_at)}
                          </div>
                        </div>
                        <p className="text-sm text-slate-600 mt-0.5">
                          {a.summary}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {a.actor_name_snapshot || 'Unknown administrator'}
                        </p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}