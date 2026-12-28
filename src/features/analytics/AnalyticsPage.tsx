'use client';

import { useMemo, useState } from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, FileSpreadsheet, Trash2, Upload } from 'lucide-react';
import {
  buildDailyPoints,
  computeDtHeatmap,
  filterByViewDept,
  plannedMinutesPerDay,
} from '../../domain/analytics';
import { C2B_DEPTS } from '../../domain/constants';
import { parseOutputRows } from '../../domain/output';
import type { AppConfig, DailyOutputPoint, Dept, DowntimeRecord, ViewDept } from '../../domain/types';
import type { Translations } from '../../i18n/translations';
import { Card, KpiTile, PageHeader } from '../../components/UiPrimitives';

const VIEW_DEPTS: ViewDept[] = ['C2B', 'CS', 'Stitching', 'Stockfitting', 'Assembly', 'All'];
const CHART_TIP = { borderRadius: 8, borderColor: 'var(--color-border)', backgroundColor: 'var(--color-card)', color: 'var(--color-ink)', fontSize: 12 } as const;

function CorrTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: { date: string; dtRatePct: number; planPct: number; fitPct: number } }> }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs tabular-nums shadow-xs">
      <p className="font-semibold text-slate-900 dark:text-slate-100">{p.date}</p>
      <p className="text-slate-600 dark:text-slate-300">DT: {p.dtRatePct}% · Plan: {p.planPct}%</p>
      <p className="text-slate-600 dark:text-slate-300">Fit: {p.fitPct}%</p>
    </div>
  );
}

function heatColor(pct: number | null): string {
  if (pct === null) return 'transparent';
  if (pct >= 15) return '#fecdd3';
  if (pct >= 10) return '#fed7aa';
  if (pct >= 5) return '#fde68a';
  if (pct > 0) return '#fef9c3';
  return '#ecfccb';
}

export function AnalyticsPage({
  records,
  config,
  t,
  viewDept,
  onChangeDept,
  onSaveConfig,
}: {
  records: DowntimeRecord[];
  config: AppConfig;
  t: Translations;
  viewDept: ViewDept;
  onChangeDept: (d: ViewDept) => void;
  onSaveConfig: (next: AppConfig, patch: Record<string, unknown>) => Promise<void>;
}) {
  const a = t.analytics;
  const [pending, setPending] = useState<{ points: DailyOutputPoint[]; invalid: number } | null>(null);
  const [fileName, setFileName] = useState('');

  const output = useMemo(() => config.output ?? [], [config.output]);
  const plannedMin = useMemo(() => plannedMinutesPerDay(config.shifts), [config.shifts]);
  const scopedRecords = useMemo(() => filterByViewDept(records, viewDept), [records, viewDept]);
  const { points, regression } = useMemo(
    () => buildDailyPoints(records, output, viewDept, plannedMin),
    [records, output, viewDept, plannedMin]
  );
  const perDept = useMemo(
    () =>
      (['CS', ...C2B_DEPTS] as Dept[]).map((dp) => {
        const r = buildDailyPoints(records, output, dp, plannedMin);
        return { dp, days: r.points.length, r: r.regression.r, slope: r.regression.slope, lostPairs: r.regression.lostPairs, significant: r.regression.significant };
      }),
    [records, output, plannedMin]
  );
  const heatmap = useMemo(() => computeDtHeatmap(scopedRecords, plannedMin), [scopedRecords, plannedMin]);

  const saveOutput = async (nextOutput: DailyOutputPoint[]) => {
    const sorted = [...nextOutput].sort((x, y) => `${x.date}${x.dp}${x.line}`.localeCompare(`${y.date}${y.dp}${y.line}`));
    const next: AppConfig = { ...config, output: sorted };
    await onSaveConfig(next, { 'cfg|g': next });
    setPending(null);
    setFileName('');
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setFileName(file.name);
    try {
      const XLSX = await import('xlsx');
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = (ws ? XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' }) : []) as unknown[][];
      setPending(parseOutputRows(rows));
    } catch {
      setPending({ points: [], invalid: 1 });
    }
  };

  const downloadTemplate = () => {
    const csv = 'date,dp,line,actual,target\n2026-12-01,Assembly,16,950,1050\n2026-12-01,Stitching,A01,980,1050\n';
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'output-template.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={a.title}
        subtitle={a.subtitle}
        actions={
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Department views">
            {VIEW_DEPTS.map((d) => (
              <button
                key={d}
                type="button"
                role="tab"
                aria-selected={viewDept === d}
                onClick={() => onChangeDept(d)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors min-h-8 ${
                  viewDept === d
                    ? 'bg-brand text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {t.depts[d]}
              </button>
            ))}
          </div>
        }
      />

      {/* Import */}
      <Card className="p-4">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4" aria-hidden="true" /> {a.importTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xl">{a.importHint}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              {a.storedPoints}: {output.length.toLocaleString()}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={downloadTemplate}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 min-h-8"
            >
              <Download className="w-4 h-4" aria-hidden="true" /> {a.template}
            </button>
            <label className="inline-flex items-center gap-1.5 rounded-lg bg-brand hover:bg-brand-hover px-3 py-2 text-sm font-semibold text-white cursor-pointer min-h-8">
              <Upload className="w-4 h-4" aria-hidden="true" /> {a.chooseFile}
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                className="sr-only"
                aria-label={a.importTitle}
                onChange={(e) => void onFile(e.target.files?.[0])}
              />
            </label>
            {output.length > 0 && (
              <button
                type="button"
                onClick={() => void saveOutput([])}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-sm font-medium text-rose-700 dark:text-rose-300 min-h-8"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" /> {a.clearOutput}
              </button>
            )}
          </div>
        </div>

        {fileName && (
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-3 truncate" title={fileName}>{fileName}</p>
        )}
        {pending && (
          <div className="mt-3 rounded-lg border border-slate-200 dark:border-slate-700 p-3">
            <p className="text-sm text-slate-700 dark:text-slate-200 tabular-nums">
              {pending.points.length} {a.previewRows}
              {pending.invalid > 0 && <span className="text-rose-600 dark:text-rose-400"> · {pending.invalid} {a.invalidRows}</span>}
            </p>
            {pending.points.length > 0 && (
              <>
                <div className="overflow-x-auto mt-2">
                  <table className="text-xs tabular-nums">
                    <thead>
                      <tr className="text-left text-slate-500 dark:text-slate-400">
                        <th className="pr-3 py-1">{t.common.date}</th><th className="pr-3 py-1">{t.common.line}</th>
                        <th className="pr-3 py-1">dp</th><th className="pr-3 py-1 text-right">actual</th><th className="py-1 text-right">target</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pending.points.slice(0, 5).map((p) => (
                        <tr key={`${p.date}|${p.dp}|${p.line}`} className="border-t border-slate-100 dark:border-slate-800">
                          <td className="pr-3 py-1">{p.date}</td><td className="pr-3 py-1">{p.line}</td>
                          <td className="pr-3 py-1">{t.depts[p.dp]}</td><td className="pr-3 py-1 text-right">{p.actual}</td><td className="py-1 text-right">{p.target}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  <button type="button" disabled={!pending.points.length} onClick={() => void saveOutput([...output, ...pending.points])} className="rounded-lg bg-brand hover:bg-brand-hover disabled:opacity-40 px-3 py-2 text-sm font-semibold text-white min-h-8">
                    {a.append}
                  </button>
                  <button type="button" disabled={!pending.points.length} onClick={() => void saveOutput(pending.points)} className="rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/60 disabled:opacity-40 px-3 py-2 text-sm font-medium text-amber-900 dark:text-amber-200 min-h-8">
                    {a.replace}
                  </button>
                  <button type="button" onClick={() => { setPending(null); setFileName(''); }} className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 min-h-8">
                    {t.common.cancel}
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </Card>

      {points.length === 0 ? (
        <Card className="p-4"><p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">{a.noOutput}</p></Card>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <KpiTile label={a.points} value={regression.n} tone="blue" />
            <KpiTile label={a.corrR} value={regression.r.toFixed(2)} tone="neutral" />
            <KpiTile label={a.lostPairs} value={regression.significant ? regression.lostPairs.toLocaleString() : 0} unit={t.common.pairs} sub={regression.significant ? a.lostPairsNote : a.notSignificant} tone={regression.significant ? 'rose' : 'neutral'} />
            <KpiTile label={a.planPct} value={`${(points.reduce((s, p) => s + p.planPct, 0) / points.length).toFixed(1)}%`} tone="amber" />
          </div>

          {/* Correlation scatter */}
          <Card className="p-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{a.corrTitle}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">{a.corrSub}</p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={[...points].sort((x, y) => x.dtRatePct - y.dtRatePct)} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
                  <XAxis type="number" dataKey="dtRatePct" domain={['auto', 'auto']} tick={{ fontSize: 11, fill: 'var(--color-axis)' }} tickFormatter={(v: number) => `${v}%`} />
                  <YAxis type="number" dataKey="planPct" domain={['auto', 'auto']} tick={{ fontSize: 11, fill: 'var(--color-axis)' }} width={48} tickFormatter={(v: number) => `${v}%`} />
                  <Tooltip content={<CorrTooltip />} cursor={{ strokeDasharray: '3 3' }} />
                  <Legend />
                  <Scatter name={a.planPct} dataKey="planPct" fill="var(--color-brand-bar)" />
                  <Line type="linear" dataKey="fitPct" name={a.fitLine} stroke="#e11d48" strokeWidth={1.5} strokeDasharray="6 3" dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Mirror: plan bars vs DT-rate line */}
          <Card className="p-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{a.mirrorTitle}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">{a.mirrorSub}</p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={points} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--color-axis)' }} tickFormatter={(v) => String(v).slice(5)} />
                  <YAxis yAxisId="plan" tick={{ fontSize: 11, fill: 'var(--color-axis)' }} width={48} tickFormatter={(v: number) => `${v}%`} />
                  <YAxis yAxisId="dt" orientation="right" reversed tick={{ fontSize: 11, fill: 'var(--color-axis)' }} width={48} tickFormatter={(v: number) => `${v}%`} />
                  <Tooltip contentStyle={CHART_TIP} formatter={(val: number, name: string) => [`${val}%`, name]} />
                  <Legend />
                  <Bar yAxisId="plan" dataKey="planPct" name={a.planPct} fill="var(--color-brand-bar)" radius={[3, 3, 0, 0]} />
                  <Line yAxisId="dt" type="monotone" dataKey="dtRatePct" name={a.dtRate} stroke="#e11d48" strokeWidth={2} dot />
                  <ReferenceLine yAxisId="plan" y={100} stroke="#64748b" strokeDasharray="4 4" />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Per-department regression */}
          <Card className="p-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{a.perDeptTitle}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">{a.perDeptSub}</p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] table-fixed text-sm">
                <colgroup>
                  <col className="w-[120px]" />
                  <col className="w-[72px]" />
                  <col className="w-[72px]" />
                  <col className="w-[92px]" />
                  <col />
                </colgroup>
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 text-left text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <th className="py-2 pr-3">{t.common.department}</th>
                    <th className="py-2 pr-3 text-right">{a.points}</th><th className="py-2 pr-3 text-right">{a.corrR}</th>
                    <th className="py-2 pr-3 text-right">{a.lostPairs}</th><th className="py-2">{t.common.status}</th>
                  </tr>
                </thead>
                <tbody>
                  {perDept.map((r) => (
                    <tr key={r.dp} className="border-b border-slate-100 dark:border-slate-800 last:border-0">
                      <td className="py-2.5 pr-3 font-semibold text-slate-900 dark:text-slate-100">{t.depts[r.dp]}</td>
                      <td className="py-2.5 pr-3 text-right tabular-nums">{r.days}</td>
                      <td className="py-2.5 pr-3 text-right tabular-nums">{r.days >= 2 ? r.r.toFixed(2) : '—'}</td>
                      <td className="py-2.5 pr-3 text-right font-semibold tabular-nums">{r.significant ? r.lostPairs.toLocaleString() : '—'}</td>
                      <td className="py-2.5 text-xs">{r.significant ? a.lostPairsNote : a.notSignificant}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {/* Heatmap */}
      <Card className="p-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{a.heatmapTitle}</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">{a.heatmapSub}</p>
        {heatmap.dates.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">{t.common.noData}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs tabular-nums border-collapse whitespace-nowrap">
              <thead>
                <tr>
                  <th className="sticky left-0 px-2 text-left">{t.common.line}</th>
                  {heatmap.dates.map((d) => (
                    <th key={d} className="py-1.5 px-1 text-slate-500 dark:text-slate-400 font-medium">{d.slice(5)}</th>
                  ))}
                  <th className="py-1.5 pl-2 text-right text-slate-500 dark:text-slate-400">{a.dtRate}</th>
                </tr>
              </thead>
              <tbody>
                {heatmap.lineTotals.map(({ line, pct, minutes }) => (
                  <tr key={line}>
                    <th scope="row" className="sticky left-0 py-1 px-2 text-left font-semibold text-slate-900 bg-slate-50">{line}</th>
                    {heatmap.dates.map((d) => {
                      const v = heatmap.cells.get(`${line}|${d}`) ?? null;
                      const m = heatmap.minutes.get(`${line}|${d}`) ?? 0;
                      return (
                        <td key={d} className="p-0.5">
                          <span
                            title={v === null ? '—' : `${m} ${t.common.minutes} · ${v}%`}
                            className="block min-w-12 rounded px-1 py-1.5 text-center text-slate-800"
                            style={{ backgroundColor: heatColor(v) }}
                          >
                            {v === null ? '—' : `${v}%`}
                          </span>
                        </td>
                      );
                    })}
                    <td className="py-1 pl-2 text-right font-semibold" title={`${minutes} ${t.common.minutes}`}>{pct}%</td>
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
