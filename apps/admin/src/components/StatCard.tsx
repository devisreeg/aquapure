import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';

interface StatCardProps {
  label: string;
  value: number | string;
  helper: string;
  icon: LucideIcon;
  accentClass?: string;
  to?: string;
  loading?: boolean;
}

export function StatCard({
  label,
  value,
  helper,
  icon: Icon,
  accentClass = 'bg-cyan-50 text-cyan-700',
  to,
  loading = false,
}: StatCardProps) {
  const cardBody = (
    <div className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:border-cyan-200 hover:shadow">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          {label}
        </p>
        {loading ? (
          <div className="mt-2 h-8 w-16 animate-pulse rounded-lg bg-slate-100" />
        ) : (
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
        )}
        <p className="mt-1.5 text-xs text-slate-500">{helper}</p>
      </div>
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${accentClass}`}
      >
        <Icon className="h-5 w-5" />
      </div>
    </div>
  );

  if (to) {
    return (
      <Link to={to} className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 rounded-2xl">
        {cardBody}
      </Link>
    );
  }

  return cardBody;
}
