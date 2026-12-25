import { useState } from 'react';
import { Database, Download, RotateCcw } from 'lucide-react';
import { todayISO } from '../../domain/duration';
import type { AppConfig, DowntimeRecord } from '../../domain/types';
import type { Translations } from '../../i18n/translations';
import type { BackendMode } from '../../services/api';
import { Card, PageHeader } from '../../components/UiPrimitives';

const LIM_KEYS = ['C2B', 'CS', 'Stitching', 'Stockfitting', 'Assembly', 'Autocut'] as const;

export function SettingsPage({
  config,
  records,
  mode,
  t,
  onSaveConfig,
  onResetSeed,
}: {
  config: AppConfig;
  records: DowntimeRecord[];
  mode: BackendMode;
  t: Translations;
  onSaveConfig: (next: AppConfig, patch: Record<string, unknown>) => Promise<void>;
  onResetSeed: () => Promise<void>;
}) {
  const [dtLim, setDtLim] = useState(config.dtLim);
  const [kwKeyword, setKwKeyword] = useState('');
  const [kwMode, setKwMode] = useState('T1');
  const kwRules = config.kwRules ?? [];
  const saveKw = async (nextRules: typeof kwRules) => {
    const next: AppConfig = { ...config, kwRules: nextRules };
    await onSaveConfig(next, { 'cfg|g': next });
  };

  const handleSaveLimits = async () => {
    const next: AppConfig = { ...config, dtLim };
    await onSaveConfig(next, { 'cfg|g': next });
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ records, config }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sa1-downtime-backup-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 max-w-3xl">
      <PageHeader title={t.settings.title} subtitle={t.settings.subtitle} />

      <Card className="p-4 flex items-start gap-3">
        <Database className={`w-5 h-5 mt-0.5 shrink-0 ${mode === 'offline' ? 'text-amber-600' : 'text-emerald-600'}`} aria-hidden="true" />
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            {t.settings.backendStatus}:{' '}
            <span className={mode === 'offline' ? 'text-amber-700' : 'text-emerald-700'}>
              {mode === 'sheet' ? 'SA2 Google Sheet (Live)' : mode === 'turso' ? t.tursoBadge : t.offlineBadge}
            </span>
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            {mode === 'sheet'
              ? 'Connected directly to SA2 live Google Apps Script endpoint. Record writes sync to the live Sheet.'
              : mode === 'turso'
                ? t.settings.backendTursoDesc
                : t.settings.backendOfflineDesc}
          </p>
        </div>
      </Card>

      <Card className="p-4 space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{t.settings.dtLimitTitle}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {LIM_KEYS.map((k) => (
            <label key={k} className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.depts[k]}
              <input
                type="number"
                min={1}
                value={dtLim[k]?.target ?? 60}
                onChange={(e) =>
                  setDtLim({
                    ...dtLim,
                    [k]: { ...dtLim[k], target: Number(e.target.value) },
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-3 py-1.5 text-sm tabular-nums"
              />
            </label>
          ))}
        </div>
        <button
          type="button"
          onClick={handleSaveLimits}
          className="rounded-lg bg-[#0f766e] hover:bg-[#115e59] px-4 py-2 text-sm font-semibold text-white"
        >
          {t.settings.saveConfig}
        </button>
      </Card>

      <Card className="p-4 space-y-3">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{t.settings.kwTitle}</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">{t.settings.kwHint}</p>
        <form
          onSubmit={(e) => { e.preventDefault(); if (!kwKeyword.trim()) return; setKwKeyword(''); void saveKw([...kwRules, { keyword: kwKeyword.trim(), mode: kwMode }]); }}
          className="flex flex-wrap items-end gap-2"
        >
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 flex-1 min-w-40">
            {t.settings.kwKeyword}
            <input value={kwKeyword} onChange={(e) => setKwKeyword(e.target.value)} className="mt-1 w-full h-11 rounded-xl border border-[#d4d4d8] dark:border-slate-600 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-slate-100" />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            {t.settings.kwMode}
            <input value={kwMode} onChange={(e) => setKwMode(e.target.value)} className="mt-1 w-24 h-11 rounded-xl border border-[#d4d4d8] dark:border-slate-600 bg-white dark:bg-slate-900 px-3 text-sm tabular-nums text-slate-900 dark:text-slate-100" />
          </label>
          <button type="submit" className="h-11 rounded-xl bg-[#0f766e] hover:bg-[#115e59] px-4 text-sm font-semibold text-white">{t.settings.kwAdd}</button>
        </form>
        {kwRules.length > 0 && (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {kwRules.map((r, i) => (
              <li key={`${r.keyword}-${r.mode}-${i}`} className="py-2 flex items-center justify-between gap-2 text-sm">
                <span className="tabular-nums"><span className="font-semibold">{r.keyword}</span> → {r.mode}</span>
                <button type="button" aria-label={`${t.common.delete} ${r.keyword}`} onClick={() => void saveKw(kwRules.filter((_, j) => j !== i))} className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60">{t.common.delete}</button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="p-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={exportJson}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          {t.settings.exportJson}
        </button>
        <button
          type="button"
          onClick={onResetSeed}
          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-950 px-3 py-2 text-sm font-medium text-amber-900 dark:text-amber-200"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          {t.settings.resetDemo}
        </button>
      </Card>
    </div>
  );
}
