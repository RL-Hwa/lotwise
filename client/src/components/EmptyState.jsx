import { Inbox } from 'lucide-react';

export default function EmptyState({
  title = 'Nothing here yet',
  description = '',
  action = null,
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
      <Inbox className="text-slate-400" size={28} />
      <p className="text-slate-700 font-medium">{title}</p>
      {description && (
        <p className="text-sm text-slate-500 max-w-md">{description}</p>
      )}
      {action}
    </div>
  );
}