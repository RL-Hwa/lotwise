// Always renders the written status text, in addition to a color cue.
// Colors: Available = green, Reserved = amber, Sold = rose/red.
// Unknown values fall back to neutral gray so the UI never breaks.

const STYLES = {
  Available: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Reserved: 'bg-amber-100 text-amber-800 border-amber-200',
  Sold: 'bg-rose-100 text-rose-800 border-rose-200',
};

const FALLBACK = 'bg-slate-100 text-slate-700 border-slate-200';

export default function StatusBadge({ status }) {
  const cls = STYLES[status] || FALLBACK;
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${cls}`}
    >
      {status}
    </span>
  );
}