import { Loader2 } from 'lucide-react';

export default function LoadingState({ message = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-3 py-12 text-slate-600">
      <Loader2 className="animate-spin" size={20} />
      <span>{message}</span>
    </div>
  );
}