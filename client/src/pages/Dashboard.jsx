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
  AlertCircle,
  Activity,
  PieChart,
} from 'lucide-react';
import api from '../services/api';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';

const ACTION_META = {
  created: {
    icon: PlusCircle,
    label: 'Created',
    chip: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  },
  updated: {
    icon: Pencil,
    label: 'Updated',
    chip: 'text-slate-700 bg-slate-50 border-slate-200',
    badge: 'bg-slate-100 text-slate-700 ring-slate-600/20',
  },
  status_changed: {
    icon: ArrowRightLeft,
    label: 'Status changed',
    chip: 'text-amber-700 bg-amber-50 border-amber-200',
    badge: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  },
  deleted: {
    icon: Trash2,
    label: 'Deleted',
    chip: 'text-rose-700 bg-rose-50 border-rose-200',
    badge: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  },
};

const ACCENTS = {
  slate: {
    topBar: 'bg-slate-800',
    iconBg: 'bg-slate-100 text-slate-700 ring-slate-200/80',
    pill: 'bg-slate-100 text-slate-700',
  },
  emerald: {
    topBar: 'bg-emerald-500',
    iconBg: 'bg-emerald-50 text-emerald-600 ring-emerald-200/70',
    pill: 'bg-emerald-50 text-emerald-700',
  },
  amber: {
    topBar: 'bg-amber-400',
    iconBg: 'bg-amber-50 text-amber-600 ring-amber-200/70',
    pill: 'bg-amber-50 text-amber-700',
  },
  rose: {
    topBar: 'bg-rose-500',
    iconBg: 'bg-rose-50 text-rose-600 ring-rose-200/70',
    pill: 'bg-rose-50 text-rose-700',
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

function formatTimeOnly(date) {
  if (!date) return '';
  return date.toLocaleTimeString('en-PH', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getInitials(name) {
  if (!name) return '?';
  const parts = String(name).trim().split(/\s+/);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || '?';
}

function StatCard({ icon: Icon, label, value, helper, badge, accent = 'slate' }) {
  const styles = ACCENTS[accent] || ACCENTS.slate;

  return (
    <div className="relative overflow-hidden bg-white border border-slate-200/90 rounded-xl p-5 shadow-xs hover:shadow-md hover:border-slate-300/80 transition-all duration-200">
      <div className={`absolute inset-x-0 top-0 h-1 ${styles.topBar}`} />
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {label}
          </p>
          <div className="mt-2.5 flex items-baseline gap-2.5">
            <span className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              {value}
            </span>
            {badge && (
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold tabular-nums ${styles.pill}`}
              >
                {badge}
              </span>
            )}
          </div>
        </div>
        <div className={`p-2.5 rounded-lg ring-1 ${styles.iconBg}`}>
          <Icon size={20} />
        </div>
      </div>
      {helper && (
        <p className="mt-3 text-xs text-slate-500 border-t border-slate-100 pt-2.5">
          {helper}
        </p>
      )}
    </div>
  );
}

function InventoryDonut({ total, available, reserved, sold }) {
  const radius = 54;
  const strokeWidth = 14;
  const circumference = 2 * Math.PI * radius;

  const availLen = total > 0 ? (available / total) * circumference : 0;
  const resLen = total > 0 ? (reserved / total) * circumference : 0;
  const soldLen = total > 0 ? (sold / total) * circumference : 0;

  return (
    <div className="relative flex items-center justify-center w-36 h-36 shrink-0">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 140 140">
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="#f1f5f9"
          strokeWidth={strokeWidth}
        />
        {available > 0 && (
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="#10b981"
            strokeWidth={strokeWidth}
            strokeDasharray={`${availLen} ${circumference}`}
            strokeDashoffset={0}
            className="transition-all duration-500"
          />
        )}
        {reserved > 0 && (
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="#fbbf24"
            strokeWidth={strokeWidth}
            strokeDasharray={`${resLen} ${circumference}`}
            strokeDashoffset={-availLen}
            className="transition-all duration-500"
          />
        )}
        {sold > 0 && (
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="#f43f5e"
            strokeWidth={strokeWidth}
            strokeDasharray={`${soldLen} ${circumference}`}
            strokeDashoffset={-(availLen + resLen)}
            className="transition-all duration-500"
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl font-bold text-slate-900 tabular-nums leading-none">
          {total}
        </span>
        <span className="mt-1 text-[11px] font-medium uppercase tracking-wide text-slate-500">
          Units
        </span>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [lastUpdated, setLastUpdated] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get('/dashboard/summary');
        if (!cancelled) {
          setSummary(res.data);
          setLastUpdated(new Date());
        }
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
  const committedPct = pct(reserved + sold);

  const breakdownRows = [
    {
      label: 'Available',
      count: available,
      bar: 'bg-emerald-500',
      dot: 'bg-emerald-500',
      text: 'text-emerald-700',
      bg: 'bg-emerald-50',
    },
    {
      label: 'Reserved',
      count: reserved,
      bar: 'bg-amber-400',
      dot: 'bg-amber-400',
      text: 'text-amber-700',
      bg: 'bg-amber-50',
    },
    {
      label: 'Sold',
      count: sold,
      bar: 'bg-rose-500',
      dot: 'bg-rose-500',
      text: 'text-rose-700',
      bg: 'bg-rose-50',
    },
  ];

  return (
    <section className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Dashboard
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Live{lastUpdated ? ` · ${formatTimeOnly(lastUpdated)}` : ''}
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Live inventory overview and recent audit trail for the subdivision.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/properties"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors"
          >
            <Building2 size={15} />
            Manage Properties
          </Link>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300 text-slate-700 shadow-xs transition-colors disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Inline refresh error banner */}
      {error && summary && (
        <div className="flex items-center gap-2.5 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          icon={Building2}
          label="Total Properties"
          value={total}
          helper="All lots and houses in subdivision"
          accent="slate"
        />
        <StatCard
          icon={CheckCircle2}
          label="Available"
          value={available}
          badge={`${pct(available)}%`}
          helper="Ready for reservation or purchase"
          accent="emerald"
        />
        <StatCard
          icon={Clock}
          label="Reserved"
          value={reserved}
          badge={`${pct(reserved)}%`}
          helper="Currently held under reservation"
          accent="amber"
        />
        <StatCard
          icon={BadgeCheck}
          label="Sold"
          value={sold}
          badge={`${pct(sold)}%`}
          helper="Completed and closed units"
          accent="rose"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Availability Breakdown */}
        <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-slate-100 text-slate-600">
                <PieChart size={16} />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Availability Breakdown
                </h2>
                <p className="text-xs text-slate-500">
                  Share of current inventory by status
                </p>
              </div>
            </div>
          </div>

          <div className="p-5">
            {total === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm text-slate-500">
                  No properties in inventory yet.
                </p>
                <Link
                  to="/properties"
                  className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:text-emerald-800"
                >
                  Add your first property
                  <ArrowRight size={14} />
                </Link>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Donut + Quick Summary */}
                <div className="flex flex-col sm:flex-row items-center gap-6">
                  <InventoryDonut
                    total={total}
                    available={available}
                    reserved={reserved}
                    sold={sold}
                  />
                  <div className="flex-1 w-full space-y-2.5">
                    <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-3">
                      <p className="text-xs font-medium text-slate-500">
                        Committed Inventory
                      </p>
                      <div className="mt-1 flex items-baseline justify-between">
                        <span className="text-xl font-bold text-slate-900 tabular-nums">
                          {committedPct}%
                        </span>
                        <span className="text-xs text-slate-500 tabular-nums">
                          {reserved + sold} of {total} units
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400">
                        Combined reserved &amp; sold share
                      </p>
                    </div>
                  </div>
                </div>

                {/* Stacked Bar */}
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex gap-0.5">
                  {available > 0 && (
                    <div
                      className="bg-emerald-500 transition-all duration-500"
                      style={{ width: `${(available / total) * 100}%` }}
                      title={`Available: ${available}`}
                    />
                  )}
                  {reserved > 0 && (
                    <div
                      className="bg-amber-400 transition-all duration-500"
                      style={{ width: `${(reserved / total) * 100}%` }}
                      title={`Reserved: ${reserved}`}
                    />
                  )}
                  {sold > 0 && (
                    <div
                      className="bg-rose-500 transition-all duration-500"
                      style={{ width: `${(sold / total) * 100}%` }}
                      title={`Sold: ${sold}`}
                    />
                  )}
                </div>

                {/* Status Rows */}
                <div className="space-y-3.5">
                  {breakdownRows.map((row) => (
                    <div key={row.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <span className={`w-2.5 h-2.5 rounded-full ${row.dot}`} />
                          <span className="font-medium text-slate-700">
                            {row.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 tabular-nums">
                          <span className="font-semibold text-slate-900">
                            {row.count}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-xs font-medium ${row.bg} ${row.text}`}
                          >
                            {pct(row.count)}%
                          </span>
                        </div>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${row.bar} transition-all duration-500`}
                          style={{ width: `${(row.count / total) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity Feed */}
        <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-xl shadow-xs overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-slate-100 text-slate-600">
                <Activity size={16} />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Recent Activity
                </h2>
                <p className="text-xs text-slate-500">
                  Five most recent inventory audit events
                </p>
              </div>
            </div>
            <Link
              to="/history"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 hover:bg-emerald-50 transition-colors whitespace-nowrap"
            >
              View all
              <ArrowRight size={14} />
            </Link>
          </div>

          {recentActivities.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No activity yet. Create a property to see audit events here.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentActivities.map((a) => {
                const meta = ACTION_META[a.action] || {
                  icon: Pencil,
                  label: a.action,
                  chip: 'text-slate-700 bg-slate-50 border-slate-200',
                  badge: 'bg-slate-100 text-slate-700 ring-slate-600/20',
                };
                const Icon = meta.icon;
                const actorName = a.actor_name_snapshot || 'Unknown administrator';

                return (
                  <li
                    key={a.id}
                    className="px-5 py-3.5 hover:bg-slate-50/80 transition-colors"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className={`mt-0.5 p-2 rounded-lg border shrink-0 ${meta.chip}`}>
                        <Icon size={15} />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200/80">
                              {a.property_code}
                            </span>
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ring-1 ring-inset ${meta.badge}`}
                            >
                              {meta.label}
                            </span>
                          </div>
                          <time className="text-xs text-slate-400 whitespace-nowrap tabular-nums">
                            {formatDateTime(a.created_at)}
                          </time>
                        </div>

                        <p className="text-sm text-slate-700 mt-1.5 leading-snug">
                          {a.summary}
                        </p>

                        <div className="mt-2 flex items-center gap-1.5">
                          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-slate-200/80 text-[10px] font-semibold text-slate-700">
                            {getInitials(actorName)}
                          </span>
                          <span className="text-xs text-slate-500">
                            {actorName}
                          </span>
                        </div>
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