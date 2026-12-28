'use client';

import type { ReactNode } from 'react';

export function Card({
  children,
  className = '',
  id,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section
      id={id}
      data-glass-card="1"
      className={`scroll-mt-32 ${className}`}
    >
      {children}
    </section>
  );
}

const TONE_VALUE: Record<string, string> = {
  rose: 'text-[#b42318]',
  amber: 'text-[#b45309]',
  blue: 'text-brand',
  neutral: 'text-[#18181b]',
};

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
  tone?: 'neutral' | 'blue' | 'amber' | 'rose';
}) {
  return (
    <div
      data-glass-card="1"
      className="p-4 min-w-0"
    >
      <p className="text-[13px] font-medium text-slate-600 leading-snug">{label}</p>
      <div className="mt-1 flex items-baseline gap-1.5">
        <span className={`text-2xl md:text-[30px] font-bold leading-tight tabular-nums ${TONE_VALUE[tone]}`}>{value}</span>
        {unit && <span className="text-xs font-medium text-[#71717a]">{unit}</span>}
      </div>
      {sub && <p className="mt-0.5 text-xs text-[#71717a] tabular-nums truncate" title={sub}>{sub}</p>}
    </div>
  );
}

export function SkeletonBlock({ className = 'h-48 w-full' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-[24px] bg-white/50 ${className}`}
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
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-col gap-1">
        <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-[#18181b]">{title}</h1>
        {subtitle && <p className="text-sm text-slate-600 max-w-[76ch]">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
