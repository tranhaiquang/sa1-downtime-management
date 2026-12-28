'use client';

import { useMemo } from 'react';
import { computeAutocutStats } from '../../domain/analytics';
import acCtSeed from '../../domain/acCtSeed.json';
import type { DowntimeRecord } from '../../domain/types';
import type { Translations } from '../../i18n/translations';
import { Card, KpiTile, PageHeader } from '../../components/UiPrimitives';

export function AutocutPage({
  records,
  t,
}: {
  records: DowntimeRecord[];
  t: Translations;
}) {
  const stats = useMemo(() => computeAutocutStats(records, 480, 6.0), [records]);
  const avgOee = useMemo(
    () => (stats.length ? stats.reduce((a, s) => a + s.oee, 0) / stats.length : 0),
    [stats]
  );
  const totalLost = useMemo(() => stats.reduce((a, s) => a + s.pairsLost, 0), [stats]);

  const statusBadge = (status: 'good' | 'warn' | 'bad') => {
    if (status === 'good') return { cls: 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300', label: t.autocut.goodLabel };
    if (status === 'warn') return { cls: 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300', label: t.autocut.warnLabel };
    return { cls: 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300', label: t.autocut.badLabel };
  };

  return (
    <div className="space-y-4">
      <PageHeader title={t.autocut.title} subtitle={t.autocut.subtitle} />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiTile label="Avg OEE" value={`${avgOee.toFixed(1)}%`} sub={t.autocut.oeeFormula} tone={avgOee >= 78 ? 'blue' : avgOee >= 70 ? 'amber' : 'rose'} />
        <KpiTile label={t.common.machine} value={stats.length} tone="neutral" />
        <KpiTile label={t.autocut.pairsLost} value={totalLost.toLocaleString()} unit={t.common.pairs} tone="rose" />
        <KpiTile label={t.autocut.cycleRefTitle} value={(acCtSeed as unknown[]).length} sub="ATOM · EMMA · EM" tone="neutral" />
      </div>

      <Card className="p-4">
        {stats.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">{t.common.noData}</p>
        ) : (
          <div className="overflow-auto max-h-[65dvh]">
            <table className="w-full min-w-[700px] table-fixed text-sm">
              <colgroup>
                <col className="w-[120px]" />
                <col className="w-[80px]" />
                <col className="w-[104px]" />
                <col className="w-[84px]" />
                <col className="w-[84px]" />
                <col className="w-[84px]" />
                <col className="w-[84px]" />
                <col className="w-[96px]" />
              </colgroup>
              <thead className="sticky top-0">
                <tr className="border-b border-slate-200 dark:border-slate-700 text-left text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-3">{t.common.machine}</th>
                  <th className="py-2 pr-3 text-right">OEE</th>
                  <th className="py-2 pr-3">{t.common.status}</th>
                  <th className="py-2 pr-3 text-right">{t.autocut.availability}</th>
                  <th className="py-2 pr-3 text-right">{t.autocut.performance}</th>
                  <th className="py-2 pr-3 text-right">{t.autocut.quality}</th>
                  <th className="py-2 pr-3 text-right">{t.dashboard.unplannedDt}</th>
                  <th className="py-2 text-right">{t.autocut.pairsLost}</th>
                </tr>
              </thead>
              <tbody>
                {stats.map((row) => {
                  const badge = statusBadge(row.status);
                  return (
                    <tr key={row.machine} className="border-b border-slate-100 dark:border-slate-800">
                      <td className="py-2.5 pr-3 font-semibold text-slate-900 dark:text-slate-100">{row.machine}</td>
                      <td className="py-2.5 pr-3 text-right font-bold tabular-nums text-slate-900 dark:text-slate-100">{row.oee.toFixed(1)}%</td>
                      <td className="py-2.5 pr-3">
                        <span className={`inline-flex rounded px-2 py-0.5 text-xs font-semibold ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-right tabular-nums text-slate-700 dark:text-slate-300">{row.availability.toFixed(1)}%</td>
                      <td className="py-2.5 pr-3 text-right tabular-nums text-slate-700 dark:text-slate-300">{row.performance.toFixed(1)}%</td>
                      <td className="py-2.5 pr-3 text-right tabular-nums text-slate-700 dark:text-slate-300">{row.quality.toFixed(1)}%</td>
                      <td className="py-2.5 pr-3 text-right tabular-nums text-slate-700 dark:text-slate-300">{row.unplannedMin}m</td>
                      <td className="py-2.5 text-right tabular-nums font-semibold text-rose-700 dark:text-rose-400">
                        {row.pairsLost.toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
