import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { Activity, Smartphone } from 'lucide-react';
import { DEFAULT_CONFIG } from './domain/constants';
import type { AppConfig, DowntimeRecord, Lang, ViewDept } from './domain/types';
import { TRANSLATIONS } from './i18n/translations';
import {
  fetchFromSheet,
  flushSheetQueue,
  loadInitialData,
  resetSeedData,
  saveConfigPatch,
  softDeleteRecords,
  upsertRecords,
  type BackendMode,
  type SyncStatus,
} from './services/api';
import { ToastBanner, type ToastItem } from './components/Toast';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { QuickEntryPage } from './features/quick-entry/QuickEntryPage';
import { RecordsPage } from './features/records/RecordsPage';
import { AndonPage } from './features/andon/AndonPage';
import { AutocutPage } from './features/autocut/AutocutPage';
import { AnalyticsPage } from './features/analytics/AnalyticsPage';
import { BalancingPage } from './features/balancing/BalancingPage';
import { LayoutPage } from './features/layout/LayoutPage';
import { ProjectsPage } from './features/projects/ProjectsPage';
import { SettingsPage } from './features/settings/SettingsPage';

const LS_LANG = 'sa2.lang';

const segClass = (active: boolean) =>
  `inline-flex items-center h-9 px-3.5 rounded-full text-sm whitespace-nowrap transition-all ${
    active
      ? 'bg-white/95 text-[#18181b] font-semibold shadow-[inset_0_1px_0_#ffffff,0_1px_2px_rgba(24,24,27,0.08),0_4px_12px_-4px_rgba(24,24,27,0.16)]'
      : 'bg-transparent text-[#52525b] font-medium hover:text-[#18181b]'
  }`;

function SegLink({ to, active, label, end = false }: { to: string; active: boolean; label: string; end?: boolean }) {
  return (
    <NavLink to={to} end={end} className={segClass(active)} aria-current={active ? 'page' : undefined}>
      {label}
    </NavLink>
  );
}

const SYNC_DOT: Record<SyncStatus, string> = {
  ok: '#16a34a',
  syncing: '#f5a524',
  error: '#e5484d',
  off: '#a1a1aa',
};

function AppShell({
  lang,
  setLang,
  mode,
  syncStatus,
  syncAt,
  onSyncNow,
  records,
  config,
  loading,
  viewDept,
  setViewDept,
  toast,
  onDismissToast,
  onSaveRecord,
  onDeleteRecord,
  onSaveConfig,
  onResetSeed,
}: {
  lang: Lang;
  setLang: (code: Lang) => void;
  mode: BackendMode;
  syncStatus: SyncStatus;
  syncAt: string;
  onSyncNow: () => Promise<void>;
  records: DowntimeRecord[];
  config: AppConfig;
  loading: boolean;
  viewDept: ViewDept;
  setViewDept: (d: ViewDept) => void;
  toast: ToastItem | null;
  onDismissToast: () => void;
  onSaveRecord: (rec: DowntimeRecord) => Promise<void>;
  onDeleteRecord: (rec: DowntimeRecord) => Promise<void>;
  onSaveConfig: (next: AppConfig, patch: Record<string, unknown>) => Promise<void>;
  onResetSeed: () => Promise<void>;
}) {
  const location = useLocation();
  const path = location.pathname;
  const t = TRANSLATIONS[lang];
  const isQuickRoute = path === '/input';
  const inDG = path === '/records' || path === '/lb' || path === '/andon' || path === '/autocut';
  const inAna = path === '/analytics' || path === '/projects';

  const syncLabel =
    syncStatus === 'syncing'
      ? t.syncing
      : syncStatus === 'ok'
        ? mode === 'sheet'
          ? 'Sheet Live'
          : mode === 'turso'
            ? t.tursoBadge
            : t.offlineBadge
        : syncStatus === 'error'
          ? 'Sync error'
          : t.offlineBadge;

  const qLinkLabel = lang === 'vi' ? 'Nhập tại chuyền' : lang === 'ko' ? '현장 입력' : 'Line entry';

  if (isQuickRoute) {
    return (
      <div className="min-h-dvh p-3 pb-10">
        <QuickEntryPage
          records={records}
          config={config}
          t={t}
          lang={lang}
          onSave={onSaveRecord}
        />
        <ToastBanner toast={toast} onDismiss={onDismissToast} />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col text-[#18181b] pb-7">
      {/* SA2 v1.46.0 Liquid Glass sticky header */}
      <header data-glass="1" className="sticky z-40">
        <div className="px-4 py-2 flex items-center gap-3 flex-wrap lg:flex-nowrap">
          <div className="flex items-center gap-3 mr-auto shrink-0">
            <div className="w-9 h-9 rounded-xl bg-[#0f766e] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5" aria-hidden="true" />
            </div>
            <span className="hidden xl:block font-semibold text-base whitespace-nowrap text-[#18181b]">
              Downtime Management
            </span>
          </div>

          <nav
            data-seg="1"
            aria-label="Main navigation"
            className="flex gap-0.5 shrink-0 overflow-x-auto max-w-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <SegLink to="/" end active={path === '/'} label={t.nav.dashboard} />
            <SegLink to="/analytics" active={inAna} label={t.nav.analytics} />
            <SegLink to="/records" active={inDG} label={t.nav.dataGroup} />
            <SegLink to="/layout" active={path === '/layout'} label={t.nav.layout} />
            <SegLink to="/settings" active={path === '/settings'} label={t.nav.settings} />
          </nav>

          <div className="flex items-center gap-2.5 ml-auto shrink-0 flex-wrap">
            <a
              href="/input"
              target="_blank"
              rel="noopener noreferrer"
              title={lang === 'vi' ? 'Mở màn nhập downtime trên điện thoại / tablet (/input)' : 'Open phone / tablet quick entry (/input)'}
              className="inline-flex items-center gap-2 h-9 px-4 rounded-full bg-[#0f766e] hover:bg-[#115e59] text-white text-xs font-semibold no-underline whitespace-nowrap shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_6px_16px_-6px_rgba(15,118,110,0.55)]"
            >
              <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
              {qLinkLabel}
            </a>

            <button
              type="button"
              onClick={() => void onSyncNow()}
              title={syncAt ? `Synced: ${new Date(syncAt).toLocaleTimeString()}` : syncLabel}
              className="inline-flex items-center justify-center gap-2 h-9 min-w-[136px] px-3 rounded-full bg-white/55 text-[#3f3f46] text-xs font-semibold whitespace-nowrap shadow-[inset_0_1px_0_#ffffff,0_0_0_1px_rgba(24,24,27,0.06)] hover:bg-white/80 cursor-pointer"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: SYNC_DOT[syncStatus] }}
                aria-hidden="true"
              />
              {syncLabel}
            </button>

            <div
              className="flex gap-0.5 p-1 rounded-full bg-black/[0.05] shadow-[inset_0_1px_2px_rgba(24,24,27,0.06)]"
              role="group"
              aria-label="Language switcher"
            >
              {(['vi', 'en', 'ko'] as Lang[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  aria-pressed={lang === code}
                  className={`h-7 min-w-9 px-2.5 rounded-full text-xs font-semibold uppercase transition-all cursor-pointer ${
                    lang === code
                      ? 'bg-white/95 text-[#18181b] shadow-[inset_0_1px_0_#ffffff,0_1px_2px_rgba(24,24,27,0.08)]'
                      : 'bg-transparent text-[#52525b] hover:text-[#18181b]'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {inDG && (
        <div className="flex justify-center mx-4 mt-3">
          <nav data-seg="1" data-sub="1" aria-label="Data navigation" className="flex gap-0.5 rounded-full p-1">
            <SegLink to="/records" active={path === '/records'} label={t.nav.recordsShort} />
            <SegLink to="/lb" active={path === '/lb'} label={t.nav.lineBalancing} />
            <SegLink to="/andon" active={path === '/andon'} label={t.nav.andonShort} />
            <SegLink to="/autocut" active={path === '/autocut'} label={t.nav.autocut} />
          </nav>
        </div>
      )}
      {inAna && (
        <div className="flex justify-center mx-4 mt-3">
          <nav data-seg="1" data-sub="1" aria-label="Analytics navigation" className="flex gap-0.5 rounded-full p-1">
            <SegLink to="/analytics" active={path === '/analytics'} label={t.nav.analytics} />
            <SegLink to="/projects" active={path === '/projects'} label={t.nav.projects} />
          </nav>
        </div>
      )}

      <main className="flex-1 min-w-0 w-[calc(100%-24px)] mx-auto mt-3 px-2 sm:px-5 py-4">
        <Routes>
          <Route
            path="/"
            element={
              <DashboardPage
                records={records}
                config={config}
                loading={loading}
                t={t}
                lang={lang}
                viewDept={viewDept}
                onChangeDept={setViewDept}
              />
            }
          />
          <Route
            path="/records"
            element={
              <RecordsPage
                records={records}
                t={t}
                lang={lang}
                onAdd={onSaveRecord}
                onDelete={onDeleteRecord}
              />
            }
          />
          <Route path="/andon" element={<AndonPage records={records} t={t} />} />
          <Route path="/autocut" element={<AutocutPage records={records} t={t} />} />
          <Route
            path="/analytics"
            element={
              <AnalyticsPage
                records={records}
                config={config}
                t={t}
                viewDept={viewDept}
                onChangeDept={setViewDept}
                onSaveConfig={onSaveConfig}
              />
            }
          />
          <Route
            path="/lb"
            element={<BalancingPage records={records} config={config} t={t} onSaveConfig={onSaveConfig} />}
          />
          <Route
            path="/layout"
            element={<LayoutPage records={records} config={config} t={t} onSaveConfig={onSaveConfig} />}
          />
          <Route
            path="/projects"
            element={<ProjectsPage config={config} t={t} onSaveConfig={onSaveConfig} />}
          />
          <Route
            path="/settings"
            element={
              <SettingsPage
                config={config}
                records={records}
                mode={mode}
                t={t}
                onSaveConfig={onSaveConfig}
                onResetSeed={onResetSeed}
              />
            }
          />
        </Routes>
      </main>

      <ToastBanner toast={toast} onDismiss={onDismissToast} />
    </div>
  );
}

export function App() {
  const [lang, setLang] = useState<Lang>(() => {
    const saved = localStorage.getItem(LS_LANG);
    return saved === 'en' || saved === 'ko' ? saved : 'vi';
  });
  const [viewDept, setViewDept] = useState<ViewDept>('C2B');
  const [mode, setMode] = useState<BackendMode>('offline');
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('syncing');
  const [syncAt, setSyncAt] = useState('');
  const [records, setRecords] = useState<DowntimeRecord[]>([]);
  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG as AppConfig);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<ToastItem | null>(null);

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    localStorage.setItem(LS_LANG, lang);
  }, [lang]);

  useEffect(() => {
    loadInitialData()
      .then((res) => {
        setMode(res.mode);
        setRecords(res.records);
        setConfig(res.config);
        setSyncStatus(res.syncStatus);
        setSyncAt(res.syncAt);
      })
      .finally(() => setLoading(false));
  }, []);

  const showToast = useCallback((item: Omit<ToastItem, 'id'>) => {
    setToast({ ...item, id: String(Date.now()) });
  }, []);

  const handleSyncNow = useCallback(async () => {
    if (mode !== 'sheet') {
      const res = await loadInitialData();
      setMode(res.mode);
      setRecords(res.records);
      setConfig(res.config);
      setSyncStatus(res.syncStatus);
      setSyncAt(res.syncAt);
      return;
    }
    setSyncStatus('syncing');
    try {
      await flushSheetQueue();
      const live = await fetchFromSheet();
      setRecords(live.records);
      setConfig(live.config);
      setSyncStatus('ok');
      setSyncAt(new Date().toISOString());
      showToast({ message: `Synced · ${live.records.length.toLocaleString()} records`, tone: 'success' });
    } catch {
      setSyncStatus('error');
      showToast({ message: 'Sync failed', tone: 'error' });
    }
  }, [mode, showToast]);

  const handleSaveRecord = useCallback(
    async (rec: DowntimeRecord) => {
      const next = [rec, ...records.filter((r) => r.id !== rec.id)];
      setRecords(next);
      const res = await upsertRecords(mode, [rec], next);
      if (res.conflicts.length) {
        showToast({ message: t.common.conflictError, tone: 'error' });
        return;
      }
      showToast({
        message: `${t.quick.savedConfirm} · ${rec.dp} ${rec.l} · ${rec.md}`,
        tone: 'success',
        undoLabel: t.common.undo,
        onUndo: () => {
          const reverted = next.map((r) =>
            r.id === rec.id ? { ...r, deletedAt: new Date().toISOString() } : r
          );
          setRecords(reverted);
          void softDeleteRecords(mode, [rec.id], reverted, 'delete');
        },
      });
    },
    [mode, records, showToast, t.common.conflictError, t.common.undo, t.quick.savedConfirm]
  );

  const handleDeleteRecord = useCallback(
    async (rec: DowntimeRecord) => {
      const next = records.map((r) =>
        r.id === rec.id ? { ...r, deletedAt: new Date().toISOString() } : r
      );
      setRecords(next);
      await softDeleteRecords(mode, [rec.id], next, 'delete');
      showToast({
        message: `${t.common.deletedToast} (${rec.l} · ${rec.s})`,
        tone: 'info',
        undoLabel: t.common.undo,
        onUndo: () => {
          const restored = next.map((r) => (r.id === rec.id ? { ...r, deletedAt: null } : r));
          setRecords(restored);
          void softDeleteRecords(mode, [rec.id], restored, 'restore');
        },
      });
    },
    [mode, records, showToast, t.common.deletedToast, t.common.undo]
  );

  const handleSaveConfig = useCallback(
    async (next: AppConfig, patch: Record<string, unknown>) => {
      setConfig(next);
      await saveConfigPatch(mode, next, patch);
      showToast({ message: t.common.savedToast, tone: 'success' });
    },
    [mode, showToast, t.common.savedToast]
  );

  const handleResetSeed = useCallback(async () => {
    const fresh = await resetSeedData();
    setRecords(fresh);
    showToast({ message: t.common.savedToast, tone: 'success' });
  }, [showToast, t.common.savedToast]);

  return (
    <BrowserRouter>
      <AppShell
        lang={lang}
        setLang={setLang}
        mode={mode}
        syncStatus={syncStatus}
        syncAt={syncAt}
        onSyncNow={handleSyncNow}
        records={records}
        config={config}
        loading={loading}
        viewDept={viewDept}
        setViewDept={setViewDept}
        toast={toast}
        onDismissToast={() => setToast(null)}
        onSaveRecord={handleSaveRecord}
        onDeleteRecord={handleDeleteRecord}
        onSaveConfig={handleSaveConfig}
        onResetSeed={handleResetSeed}
      />
    </BrowserRouter>
  );
}
export default App;
