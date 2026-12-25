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
  blue: 'text-[#0f766e]',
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
      className="p-4 min-w-0 !rounded-[18px]"
    >
      <p className="text-xs font-medium text-[#71717a] leading-snug">{label}</p>
      <div className="mt-1 flex items-baseline gap-1.5">
        <span className={`text-[22px] font-semibold leading-tight tabular-nums tracking-tight ${TONE_VALUE[tone]}`}>{value}</span>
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
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between pb-3 border-b border-black/[0.06]">
      <div className="flex flex-col gap-1">
        <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-[#18181b]">{title}</h1>
        {subtitle && <p className="text-[13px] text-[#71717a]">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
