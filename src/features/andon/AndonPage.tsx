'use client';

import { useMemo } from 'react';
import { BellRing } from 'lucide-react';
import { calcDurationMinutes, parseAndonTag } from '../../domain/duration';
import type { DowntimeRecord } from '../../domain/types';
import type { Translations } from '../../i18n/translations';
import { Card, KpiTile, PageHeader } from '../../components/UiPrimitives';

export function AndonPage({
  records,
  t,
}: {
  records: DowntimeRecord[];
  t: Translations;
}) {
  const andonRows = useMemo(() => {
    return records
      .filter((r) => !r.deletedAt)
      .map((r) => {
        const legacy = parseAndonTag(r.n || '');
        const call = r.andonCall || legacy.call || '';
        const arrive = r.andonArrive || legacy.arrive || '';
        const repair = r.andonRepair || legacy.repair || '';
        if (!call) return null;
        return {
          ...r,
          call,
          arrive,
          repair,
          responseMin: arrive ? calcDurationMinutes(call, arrive) : null,
          repairMin: arrive && repair ? calcDurationMinutes(arrive, repair) : null,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [records]);

  const avgResponse = useMemo(() => {
    const vals = andonRows.map((r) => r.responseMin).filter((v): v is number => v !== null);
    return vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : '—';
  }, [andonRows]);

  const avgRepair = useMemo(() => {
    const vals = andonRows.map((r) => r.repairMin).filter((v): v is number => v !== null);
    return vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : '—';
  }, [andonRows]);

  return (
    <div className="space-y-4">
      <PageHeader title={t.andon.title} subtitle={t.andon.subtitle} />

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-sm:[&>div:first-child]:col-span-2">
        <KpiTile label={t.andon.totalCalls} value={andonRows.length} tone="blue" />
        <KpiTile label={t.andon.avgResponse} value={avgResponse} unit={t.common.minutes} tone="amber" />
        <KpiTile label={t.andon.avgRepair} value={avgRepair} unit={t.common.minutes} tone="rose" />
      </div>

      <Card className="p-4">
        {andonRows.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400 flex flex-col items-center gap-2">
            <BellRing className="w-6 h-6 text-slate-400" aria-hidden="true" />
            <p>{t.andon.empty}</p>
          </div>
        ) : (
          <div className="overflow-auto max-h-[65dvh]">
            <table className="w-full min-w-[680px] table-fixed text-sm">
              <colgroup>
                <col className="w-[104px]" />
                <col className="w-[72px]" />
                <col className="w-[96px]" />
                <col className="w-[76px]" />
                <col className="w-[76px]" />
                <col className="w-[76px]" />
                <col className="w-[92px]" />
                <col className="w-[92px]" />
              </colgroup>
              <thead className="sticky top-0">
                <tr className="border-b border-slate-200 dark:border-slate-700 text-left text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-3">{t.common.date}</th>
                  <th className="py-2 pr-3">{t.common.line}</th>
                  <th className="py-2 pr-3">{t.common.machine}</th>
                  <th className="py-2 pr-3">{t.andon.callTime}</th>
                  <th className="py-2 pr-3">{t.andon.arriveTime}</th>
                  <th className="py-2 pr-3">{t.andon.repairTime}</th>
                  <th className="py-2 pr-3 text-right">{t.andon.responseMin}</th>
                  <th className="py-2 text-right">{t.andon.repairMin}</th>
                </tr>
              </thead>
              <tbody>
                {andonRows.map((r) => (
                  <tr key={r.id} className="border-b border-slate-100 dark:border-slate-800">
                    <td className="py-2 pr-3 tabular-nums">{r.d}</td>
                    <td className="py-2 pr-3 font-medium">{r.l}</td>
                    <td className="py-2 pr-3">{r.m}</td>
                    <td className="py-2 pr-3 tabular-nums">{r.call}</td>
                    <td className="py-2 pr-3 tabular-nums">{r.arrive || '—'}</td>
                    <td className="py-2 pr-3 tabular-nums">{r.repair || '—'}</td>
                    <td className="py-2 pr-3 text-right tabular-nums font-medium">{r.responseMin ?? '—'}m</td>
                    <td className="py-2 text-right tabular-nums font-semibold">{r.repairMin ?? '—'}m</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
