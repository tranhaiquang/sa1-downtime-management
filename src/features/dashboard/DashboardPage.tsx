import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, CheckCircle2, ClipboardList, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  computeC2bDays,
  computeKpis,
  computeModePareto,
  computeTopMachines,
  computeTrendWithUcl,
  filterByViewDept,
} from '../../domain/analytics';
import { MODE_MAP } from '../../domain/constants';
import { todayISO } from '../../domain/duration';
import { auditRecords } from '../../domain/validation';
import type { AppConfig, DowntimeRecord, Lang, ViewDept } from '../../domain/types';
import type { Translations } from '../../i18n/translations';
import { Card, KpiTile, PageHeader, SkeletonBlock } from '../../components/UiPrimitives';

const VIEW_DEPTS: ViewDept[] = ['C2B', 'CS', 'Stitching', 'Stockfitting', 'Assembly', 'All'];

export function DashboardPage({
  records,
  config,
  loading,
  t,
  lang,
  viewDept,
  onChangeDept,
}: {
  records: DowntimeRecord[];
  config: AppConfig;
  loading: boolean;
  t: Translations;
  lang: Lang;
  viewDept: ViewDept;
  onChangeDept: (d: ViewDept) => void;
}) {
  const [selectedMode, setSelectedMode] = useState<string | null>(null);
  const [lineFilter, setLineFilter] = useState<string>('ALL');

  const deptRecords = useMemo(() => filterByViewDept(records, viewDept), [records, viewDept]);

  const availableLines = useMemo(
    () => [...new Set(deptRecords.map((r) => r.l).filter(Boolean))].sort(),
    [deptRecords]
  );

  const filtered = useMemo(
    () => (lineFilter === 'ALL' ? deptRecords : deptRecords.filter((r) => r.l === lineFilter)),
    [deptRecords, lineFilter]
  );

  const targetDt = config.dtLim?.[viewDept]?.target ?? 60;
  const kpi = useMemo(() => computeKpis(filtered), [filtered]);
  const trend = useMemo(() => computeTrendWithUcl(filtered, targetDt), [filtered, targetDt]);
  const pareto = useMemo(() => computeModePareto(filtered), [filtered]);
  const topMachines = useMemo(() => computeTopMachines(filtered, 10), [filtered]);
  const c2bParts = useMemo(() => computeC2bDays(filtered), [filtered]);
  const auditIssues = useMemo(() => auditRecords(filtered), [filtered]);

  const today = todayISO();
  const overdueCount = useMemo(
    () => [...(config.proj ?? []), ...(config.projAc ?? [])].filter((p) => p.status !== 'done' && p.dueDate && p.dueDate < today).length,
    [config.proj, config.projAc, today]
  );
  const highDtDays = useMemo(() => trend.filter((p) => p.unplannedMin > p.target).length, [trend]);
  const activePareto = selectedMode ? pareto.find((p) => p.code === selectedMode) : pareto[0];

  const modeLabel = (code: string) => {
    const def = MODE_MAP.get(code);
    if (!def) return code;
    return `${code} · ${def[lang]}`;
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <SkeletonBlock className="h-14" />
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonBlock key={i} className="h-24" />
          ))}
        </div>
        <SkeletonBlock className="h-72" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.dashboard.title}
        subtitle={t.dashboard.subtitle}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label={t.common.line}
              value={lineFilter}
              onChange={(e) => setLineFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700"
            >
              <option value="ALL">{t.common.allLines}</option>
              {availableLines.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>
        }
      />

      {/* Department switcher */}
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Department views">
        {VIEW_DEPTS.map((d) => {
          const active = viewDept === d;
          return (
            <button
              key={d}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                onChangeDept(d);
                setLineFilter('ALL');
                setSelectedMode(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {t.depts[d]}
            </button>
          );
        })}
      </div>

      {/* Action needed this week strip */}
      <Card className="p-3.5 bg-slate-900 border-slate-800 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-300">
            <AlertTriangle className="w-4 h-4" aria-hidden="true" />
            {t.dashboard.actionCardTitle}
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <Link
              to="/projects"
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
                overdueCount > 0 ? 'bg-rose-500/20 text-rose-200' : 'bg-emerald-500/20 text-emerald-200'
              }`}
            >
              {overdueCount > 0 ? (
                <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span className="tabular-nums">
                {overdueCount > 0 ? `${overdueCount} ${t.dashboard.overdueActions}` : t.dashboard.noOverdue}
              </span>
            </Link>
            <Link
              to="/records?tab=audit"
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
                auditIssues.length > 0 ? 'bg-amber-500/20 text-amber-200' : 'bg-slate-800 text-slate-300'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="tabular-nums">
                {auditIssues.length} {t.dashboard.auditIssues}
              </span>
            </Link>
            <span
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
                highDtDays > 0 ? 'bg-rose-500/20 text-rose-200' : 'bg-slate-800 text-slate-300'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="tabular-nums">
                {highDtDays} {t.dashboard.highDtDays}
              </span>
            </span>
          </div>
        </div>
      </Card>

      {/* KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <KpiTile
          label={t.dashboard.totalDt}
          value={kpi.totalMin.toLocaleString()}
          unit={t.common.minutes}
          sub={`${kpi.eventCount.toLocaleString()} ${t.common.events}`}
          tone="teal"
        />
        <KpiTile
          label={t.dashboard.unplannedDt}
          value={kpi.unplannedMin.toLocaleString()}
          unit={t.common.minutes}
          sub={`${(100 - kpi.plannedSharePct).toFixed(1)}%`}
          tone="rose"
        />
        <KpiTile
          label={t.dashboard.plannedDt}
          value={kpi.plannedMin.toLocaleString()}
          unit={t.common.minutes}
          sub={`${kpi.plannedSharePct.toFixed(1)}%`}
          tone="amber"
        />
        <KpiTile
          label={t.dashboard.avgEvent}
          value={kpi.avgMin.toFixed(1)}
          unit={t.common.minutes}
          tone="neutral"
        />
        <KpiTile
          label={t.dashboard.affectedLines}
          value={kpi.affectedLines}
          sub={`${t.dashboard.targetLabel}: ${targetDt} ${t.common.minutes}/d`}
          tone="neutral"
        />
      </div>

      {/* C2B flow breakdown */}
      {viewDept === 'C2B' && (
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-3">
            {t.dashboard.c2bBreakdown}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {c2bParts.map((part) => (
              <button
                key={part.dept}
                type="button"
                onClick={() => onChangeDept(part.dept)}
                className="flex items-center justify-between p-3 rounded-lg border border-slate-200 hover:border-teal-500 hover:bg-teal-50/40 text-left transition-colors"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{t.depts[part.dept]}</p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {part.events} {t.common.events}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-slate-900 tabular-nums">{part.minutes.toLocaleString()}</p>
                  <p className="text-xs text-slate-500">{t.common.minutes}</p>
                </div>
              </button>
            ))}
          </div>
        </Card>
      )}

      {/* Trend chart */}
      <Card className="p-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">{t.dashboard.trendTitle}</h2>
            <p className="text-xs text-slate-500">{t.dashboard.trendSub}</p>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-600 tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-teal-700" aria-hidden="true" />
              {t.dashboard.unplannedTag}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-amber-400" aria-hidden="true" />
              {t.dashboard.plannedTag}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-rose-700">
              {t.dashboard.targetLabel}: {targetDt}
            </span>
            {trend[0] && (
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                {t.dashboard.uclLabel}: {trend[0].ucl}
              </span>
            )}
          </div>
        </div>
        {trend.length === 0 ? (
          <p className="text-sm text-slate-500 py-12 text-center">{t.common.noData}</p>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={trend} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={(v) => String(v).slice(5)} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} width={42} />
                <Tooltip
                  contentStyle={{ borderRadius: 8, borderColor: '#e2e8f0', fontSize: 12 }}
                />
                <Bar dataKey="unplannedMin" stackId="a" name={t.dashboard.unplannedTag} fill="#0f766e" radius={[0, 0, 0, 0]} />
                <Bar dataKey="plannedMin" stackId="a" name={t.dashboard.plannedTag} fill="#fbbf24" radius={[3, 3, 0, 0]} />
                <ReferenceLine y={targetDt} stroke="#e11d48" strokeDasharray="4 4" strokeWidth={1.5} />
                <Line type="monotone" dataKey="ucl" name={t.dashboard.uclLabel} stroke="#334155" strokeWidth={1.5} strokeDasharray="6 3" dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* Pareto + Drilldown */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card className="p-4 xl:col-span-2">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">{t.dashboard.paretoTitle}</h2>
            <p className="text-xs text-slate-500">{t.dashboard.paretoSub}</p>
          </div>
          {pareto.length === 0 ? (
            <p className="text-sm text-slate-500 py-12 text-center">{t.common.noData}</p>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={pareto.slice(0, 12)} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="code" tick={{ fontSize: 11, fill: '#334155' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} width={42} />
                  <Tooltip
                    formatter={(val: number) => [`${val} ${t.common.minutes}`, t.common.duration]}
                    labelFormatter={(code) => modeLabel(String(code))}
                    contentStyle={{ borderRadius: 8, borderColor: '#e2e8f0', fontSize: 12 }}
                  />
                  <Bar
                    dataKey="minutes"
                    radius={[4, 4, 0, 0]}
                    onClick={(entry) => {
                      if (entry && entry.code) setSelectedMode(String(entry.code));
                    }}
                    className="cursor-pointer"
                  >
                    {pareto.slice(0, 12).map((item) => (
                      <Cell
                        key={item.code}
                        fill={activePareto?.code === item.code ? '#0f766e' : '#64748b'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {t.dashboard.drillDownHint}
          </p>
          {activePareto ? (
            <>
              <h3 className="mt-1 text-base font-semibold text-slate-900">{modeLabel(activePareto.code)}</h3>
              <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                {activePareto.minutes} {t.common.minutes} · {activePareto.events} {t.common.events} · {activePareto.sharePct}%
              </p>
              <ul className="mt-4 space-y-2 max-h-56 overflow-y-auto">
                {activePareto.topProcesses.map((proc) => (
                  <li key={proc.process} className="flex items-center justify-between gap-2 text-sm border-b border-slate-100 pb-1.5">
                    <span className="text-slate-700 truncate" title={proc.process}>
                      {proc.process}
                    </span>
                    <span className="font-semibold text-slate-900 tabular-nums shrink-0">
                      {proc.minutes} {t.common.minutes}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="text-sm text-slate-500 py-8">{t.common.noData}</p>
          )}
        </Card>
      </div>

      {/* Top 10 machines */}
      <Card className="p-4">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-slate-900">{t.dashboard.topMachinesTitle}</h2>
          <p className="text-xs text-slate-500">{t.dashboard.topMachinesSub}</p>
        </div>
        {topMachines.length === 0 ? (
          <p className="text-sm text-slate-500 py-8 text-center">{t.common.noData}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="py-2 pr-3">#</th>
                  <th className="py-2 pr-3">{t.common.machine}</th>
                  <th className="py-2 pr-3 text-right">{t.common.duration}</th>
                  <th className="py-2 pr-3 text-right">{t.common.events}</th>
                  <th className="py-2">{t.common.mode}</th>
                </tr>
              </thead>
              <tbody>
                {topMachines.map((row, idx) => (
                  <tr key={row.machine} className="border-b border-slate-100 last:border-0">
                    <td className="py-2.5 pr-3 text-slate-400 tabular-nums">{idx + 1}</td>
                    <td className="py-2.5 pr-3 font-semibold text-slate-900">{row.machine}</td>
                    <td className="py-2.5 pr-3 text-right font-semibold tabular-nums text-slate-900">
                      {row.minutes} {t.common.minutes}
                    </td>
                    <td className="py-2.5 pr-3 text-right tabular-nums text-slate-600">{row.events}</td>
                    <td className="py-2.5">
                      <div className="flex flex-wrap gap-1">
                        {row.modes.slice(0, 4).map((m) => (
                          <span
                            key={m.code}
                            className="inline-flex items-center rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 tabular-nums"
                          >
                            {m.code}: {m.minutes}m
                          </span>
                        ))}
                      </div>
                    </td>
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
