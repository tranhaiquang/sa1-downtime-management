import type { ReactNode } from 'react';

export function Card({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`bg-white border border-slate-200 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${className}`}>
      {children}
    </div>
  );
}

export function KpiTile({
  label,
  value,
  unit,
  sub,
  tone = 'neutral',
}: {
  label: string;
  value: string | number;
  unit?: string;
  sub?: string;
  tone?: 'neutral' | 'teal' | 'amber' | 'rose';
}) {
  const accent =
    tone === 'rose'
      ? 'border-l-rose-500'
      : tone === 'amber'
        ? 'border-l-amber-500'
        : tone === 'teal'
          ? 'border-l-teal-600'
          : 'border-l-slate-300';

  return (
    <Card className={`p-4 border-l-4 ${accent}`}>
      <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</p>
      <div className="mt-1.5 flex items-baseline gap-1.5">
        <span className="text-2xl font-bold text-slate-900 tabular-nums tracking-tight">{value}</span>
        {unit && <span className="text-xs font-medium text-slate-500">{unit}</span>}
      </div>
      {sub && <p className="mt-1 text-xs text-slate-500 tabular-nums">{sub}</p>}
    </Card>
  );
}

export function SkeletonBlock({ className = 'h-48 w-full' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-xl bg-slate-200/70 ${className}`}
    />
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
