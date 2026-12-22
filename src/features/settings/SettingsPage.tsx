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
        <Database className={`w-5 h-5 mt-0.5 shrink-0 ${mode === 'turso' ? 'text-emerald-600' : 'text-amber-600'}`} aria-hidden="true" />
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            {t.settings.backendStatus}:{' '}
            <span className={mode === 'turso' ? 'text-emerald-700' : 'text-amber-700'}>
              {mode === 'turso' ? t.tursoBadge : t.offlineBadge}
            </span>
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            {mode === 'turso' ? t.settings.backendTursoDesc : t.settings.backendOfflineDesc}
          </p>
        </div>
      </Card>

      <Card className="p-4 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">{t.settings.dtLimitTitle}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {LIM_KEYS.map((k) => (
            <label key={k} className="block text-xs font-medium text-slate-600">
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
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm tabular-nums"
              />
            </label>
          ))}
        </div>
        <button
          type="button"
          onClick={handleSaveLimits}
          className="rounded-lg bg-teal-700 hover:bg-teal-800 px-4 py-2 text-sm font-semibold text-white"
        >
          {t.settings.saveConfig}
        </button>
      </Card>

      <Card className="p-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={exportJson}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          {t.settings.exportJson}
        </button>
        <button
          type="button"
          onClick={onResetSeed}
          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 px-3 py-2 text-sm font-medium text-amber-900"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          {t.settings.resetDemo}
        </button>
      </Card>
    </div>
  );
}
