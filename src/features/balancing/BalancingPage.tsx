'use client';

import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Plus, Trash2 } from 'lucide-react';
import { computeBalancing } from '../../domain/balancing';
import { calcDurationMinutes } from '../../domain/duration';
import type { AppConfig, DowntimeRecord, LBModel, LBStation } from '../../domain/types';
import type { Translations } from '../../i18n/translations';
import { Card, KpiTile, PageHeader } from '../../components/UiPrimitives';

const KIND_COLOR: Record<LBStation['kind'], string> = { VA: 'var(--color-brand)', NVA: '#f5a524', NNVA: '#64748b' };
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

export function BalancingPage({
  records,
  config,
  t,
  onSaveConfig,
}: {
  records: DowntimeRecord[];
  config: AppConfig;
  t: Translations;
  onSaveConfig: (next: AppConfig, patch: Record<string, unknown>) => Promise<void>;
}) {
  const b = t.balancing;
  const models = config.lbModels ?? [];
  const [selId, setSelId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newStation, setNewStation] = useState('');

  const model = models.find((m) => m.id === selId) ?? models[0];
  const result = useMemo(() => (model ? computeBalancing(model) : null), [model]);

  const topProcesses = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of records) {
      if (r.deletedAt || r.dp === 'Autocut' || !r.p?.trim()) continue;
      map.set(r.p.trim(), (map.get(r.p.trim()) ?? 0) + calcDurationMinutes(r.s, r.e));
    }
    return [...map.entries()].sort((a, c) => c[1] - a[1]).slice(0, 10).map(([process, minutes]) => ({ process, minutes }));
  }, [records]);

  const save = async (nextModels: LBModel[]) => {
    const next: AppConfig = { ...config, lbModels: nextModels };
    await onSaveConfig(next, { 'cfg|g': next });
  };

  const createModel = async () => {
    if (!newName.trim()) return;
    const m: LBModel = { id: `lb-${uid()}`, name: newName.trim(), demand: 1050, availMin: 480, stations: [] };
    setSelId(m.id);
    setNewName('');
    await save([m, ...models]);
  };

  const patchModel = (patch: Partial<LBModel>) =>
    model ? void save(models.map((m) => (m.id === model.id ? { ...m, ...patch } : m))) : undefined;

  const patchStation = (id: string, patch: Partial<LBStation>) => {
    if (!model) return;
    void save(models.map((m) => (m.id === model.id ? { ...m, stations: m.stations.map((s) => (s.id === id ? { ...s, ...patch } : s)) } : m)));
  };

  const chartData = (model?.stations ?? []).map((s) => ({
    name: s.name,
    VA: s.kind === 'VA' ? s.ct : 0,
    NVA: s.kind === 'NVA' ? s.ct : 0,
    NNVA: s.kind === 'NNVA' ? s.ct : 0,
    loss: result && result.taktSec > 0 ? Math.max(0, result.taktSec - s.ct) : 0,
  }));

  const numInput = (label: string, value: number, onChange: (v: number) => void) => (
    <label className="block text-xs font-medium text-[#52525b] dark:text-slate-400">
      {label}
      <input
        type="number"
        min={0}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1 w-full h-11 rounded-xl border border-[#d4d4d8] dark:border-slate-600 bg-white dark:bg-slate-900 px-3 text-sm text-[#18181b] dark:text-slate-100 tabular-nums"
      />
    </label>
  );

  return (
    <div className="space-y-5">
      <PageHeader title={b.title} subtitle={b.subtitle} />

      <Card className="p-4">
        <form
          onSubmit={(e) => { e.preventDefault(); void createModel(); }}
          className="flex flex-wrap items-end gap-3 max-w-2xl"
        >
          <label className="block text-xs font-medium text-[#52525b] dark:text-slate-400 flex-1 min-w-48">
            {b.modelName}
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="MW880 V16"
              className="mt-1 w-full h-11 rounded-xl border border-[#d4d4d8] dark:border-slate-600 bg-white dark:bg-slate-900 px-3 text-sm text-[#18181b] dark:text-slate-100"
            />
          </label>
          <button type="submit" className="inline-flex items-center gap-1.5 h-11 rounded-xl bg-brand hover:bg-brand-hover px-4 text-sm font-semibold text-white">
            <Plus className="w-4 h-4" aria-hidden="true" /> {b.newModel}
          </button>
        </form>
        {models.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3" role="tablist" aria-label={b.modelName}>
            {models.map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={model?.id === m.id}
                onClick={() => setSelId(m.id)}
                className={`h-9 px-3.5 rounded-full text-sm font-medium transition-all ${
                  model?.id === m.id ? 'bg-[#18181b] text-white' : 'bg-black/[0.05] text-[#52525b] hover:text-[#18181b]'
                }`}
              >
                {m.name}
              </button>
            ))}
          </div>
        )}
      </Card>

      {!model || !result ? (
        <Card className="p-4"><p className="text-sm text-[#71717a] py-8 text-center">{b.noModels}</p></Card>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <KpiTile label={b.takt} value={`${result.taktSec}`} unit="s" tone="blue" />
            <KpiTile label={b.theoretical} value={`${result.theoretical}`} sub={`${b.actualWorkers}: ${result.actualWorkers}`} tone="neutral" />
            <KpiTile label={b.efficiency} value={`${result.efficiencyPct}%`} tone={result.efficiencyPct >= 85 ? 'blue' : 'amber'} />
            <KpiTile label={b.balanceLoss} value={`${result.balanceLossPct}%`} sub={`${b.totalCT}: ${result.totalCT}s`} tone={result.balanceLossPct > 15 ? 'rose' : 'neutral'} />
          </div>

          <Card className="p-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
              {numInput(b.demand, model.demand, (v) => patchModel({ demand: v }))}
              {numInput(b.availMin, model.availMin, (v) => patchModel({ availMin: v }))}
              <div className="text-xs font-medium text-[#52525b] dark:text-slate-400">
                {b.totalCT}
                <p className="mt-1 h-11 flex items-center text-base font-semibold tabular-nums text-[#18181b] dark:text-slate-100">{result.totalCT}s</p>
              </div>
              <div className="text-xs font-medium text-[#52525b] dark:text-slate-400">
                VA / NVA / NNVA
                <p className="mt-1 h-11 flex items-center text-sm font-semibold tabular-nums text-[#18181b] dark:text-slate-100">
                  {result.vaCT}s · {result.nvaCT}s · {result.nnvaCT}s
                </p>
              </div>
            </div>

            {chartData.length > 0 && (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--color-axis)' }} interval={0} angle={-20} textAnchor="end" height={50} />
                    <YAxis tick={{ fontSize: 11, fill: 'var(--color-axis)' }} width={44} />
                    <Tooltip contentStyle={{ borderRadius: 8, borderColor: 'var(--color-border)', backgroundColor: 'var(--color-card)', color: 'var(--color-ink)', fontSize: 12 }} formatter={(v: number, n: string) => [`${v}s`, n === 'loss' ? b.loss : n]} />
                    <Legend />
                    <Bar dataKey="VA" stackId="a" fill={KIND_COLOR.VA} radius={[0, 0, 0, 0]} />
                    <Bar dataKey="NVA" stackId="a" fill={KIND_COLOR.NVA} />
                    <Bar dataKey="NNVA" stackId="a" fill={KIND_COLOR.NNVA} />
                    <Bar dataKey="loss" stackId="a" fill="#f1f1f3" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newStation.trim()) return;
                patchModel({ stations: [...model.stations, { id: uid(), name: newStation.trim(), ct: 10, workers: 1, kind: 'VA' }] });
                setNewStation('');
              }}
              className="flex flex-wrap items-end gap-2 mt-4"
            >
              <label className="block text-xs font-medium text-[#52525b] dark:text-slate-400 flex-1 min-w-48">
                {b.stationName}
                <input
                  value={newStation}
                  onChange={(e) => setNewStation(e.target.value)}
                  className="mt-1 w-full h-11 rounded-xl border border-[#d4d4d8] dark:border-slate-600 bg-white dark:bg-slate-900 px-3 text-sm text-[#18181b] dark:text-slate-100"
                />
              </label>
              <button type="submit" className="inline-flex items-center gap-1.5 h-11 rounded-xl bg-brand hover:bg-brand-hover px-4 text-sm font-semibold text-white">
                <Plus className="w-4 h-4" aria-hidden="true" /> {b.addStation}
              </button>
              <button
                type="button"
                onClick={() => void save(models.filter((m) => m.id !== model.id))}
                className="inline-flex items-center gap-1.5 h-11 rounded-xl border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/40 px-4 text-sm font-medium text-rose-700 dark:text-rose-300"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" /> {b.delete}
              </button>
            </form>

            {model.stations.length > 0 && (
              <div className="overflow-x-auto mt-4">
                <table className="w-full min-w-[560px] table-fixed text-sm">
                  <colgroup>
                    <col className="w-10" />
                    <col />
                    <col className="w-24" />
                    <col className="w-20" />
                    <col className="w-24" />
                    <col className="w-16" />
                  </colgroup>
                  <thead>
                    <tr className="border-b border-[#e4e4e7] dark:border-slate-700 text-left text-xs font-semibold text-[#71717a]">
                      <th className="py-2 pr-3">#</th><th className="py-2 pr-3">{b.stationName}</th>
                      <th className="py-2 pr-3 text-right">{b.ctSec}</th><th className="py-2 pr-3 text-right">{b.workers}</th>
                      <th className="py-2 pr-3">{t.common.status}</th><th className="py-2 text-right">{b.delete}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {model.stations.map((s, i) => (
                      <tr key={s.id} className="border-b border-[#f4f4f5] dark:border-slate-800 last:border-0">
                        <td className="py-2 pr-3 text-[#a1a1aa] tabular-nums">{i + 1}</td>
                        <td className="py-1.5 pr-3">
                          <input aria-label={b.stationName} value={s.name} onChange={(e) => patchStation(s.id, { name: e.target.value })} className="w-full min-w-32 h-9 rounded-lg border border-transparent hover:border-[#d4d4d8] focus:border-brand px-2 bg-transparent text-[#18181b] dark:text-slate-100" />
                        </td>
                        <td className="py-1.5 pr-3 text-right">
                          <input aria-label={b.ctSec} type="number" min={0} value={s.ct} onChange={(e) => patchStation(s.id, { ct: Number(e.target.value) })} className="w-20 h-9 rounded-lg border border-transparent hover:border-[#d4d4d8] focus:border-brand px-2 bg-transparent text-right tabular-nums text-[#18181b] dark:text-slate-100" />
                        </td>
                        <td className="py-1.5 pr-3 text-right">
                          <input aria-label={b.workers} type="number" min={0} value={s.workers} onChange={(e) => patchStation(s.id, { workers: Number(e.target.value) })} className="w-16 h-9 rounded-lg border border-transparent hover:border-[#d4d4d8] focus:border-brand px-2 bg-transparent text-right tabular-nums text-[#18181b] dark:text-slate-100" />
                        </td>
                        <td className="py-1.5 pr-3">
                          <select aria-label={t.common.status} value={s.kind} onChange={(e) => patchStation(s.id, { kind: e.target.value as LBStation['kind'] })} className="h-9 rounded-lg border border-[#d4d4d8] dark:border-slate-600 bg-white dark:bg-slate-900 px-2 text-sm text-[#18181b] dark:text-slate-100">
                            <option value="VA">VA</option><option value="NVA">NVA</option><option value="NNVA">NNVA</option>
                          </select>
                        </td>
                        <td className="py-1.5 text-right">
                          <button type="button" aria-label={`${b.delete} ${s.name}`} onClick={() => patchModel({ stations: model.stations.filter((x) => x.id !== s.id) })} className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#a1a1aa] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60">
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}

      <Card className="p-4">
        <h2 className="text-base font-semibold text-[#18181b] dark:text-slate-100">{b.processMatchTitle}</h2>
        <div className="overflow-x-auto mt-3">
          <table className="w-full min-w-[420px] table-fixed text-sm">
            <colgroup>
              <col className="w-10" />
              <col />
              <col className="w-28" />
            </colgroup>
            <thead>
              <tr className="border-b border-[#e4e4e7] dark:border-slate-700 text-left text-xs font-semibold text-[#71717a]">
                <th className="py-2 pr-3">#</th><th className="py-2 pr-3">{b.processCol}</th><th className="py-2 text-right">{b.minutesCol}</th>
              </tr>
            </thead>
            <tbody>
              {topProcesses.map((p, i) => (
                <tr key={p.process} className="border-b border-[#f4f4f5] dark:border-slate-800 last:border-0">
                  <td className="py-2.5 pr-3 text-[#a1a1aa] tabular-nums">{i + 1}</td>
                  <td className="py-2.5 pr-3 text-[#18181b] dark:text-slate-100">{p.process}</td>
                  <td className="py-2.5 text-right font-semibold tabular-nums">{p.minutes.toLocaleString()} {t.common.minutes}</td>
                </tr>
              ))}
              {topProcesses.length === 0 && (
                <tr><td colSpan={3} className="py-6 text-center text-[#71717a]">{t.common.noData}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
