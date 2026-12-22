import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom';
import {
  Activity,
  BellRing,
  ClipboardList,
  Cpu,
  LayoutDashboard,
  Settings,
  Target,
  Timer,
} from 'lucide-react';
import { DEFAULT_CONFIG } from './domain/constants';
import type { AppConfig, DowntimeRecord, Lang, ViewDept } from './domain/types';
import { TRANSLATIONS } from './i18n/translations';
import {
  loadInitialData,
  resetSeedData,
  saveConfigPatch,
  softDeleteRecords,
  upsertRecords,
  type BackendMode,
} from './services/api';
import { ToastBanner, type ToastItem } from './components/Toast';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { QuickEntryPage } from './features/quick-entry/QuickEntryPage';
import { RecordsPage } from './features/records/RecordsPage';
import { AndonPage } from './features/andon/AndonPage';
import { AutocutPage } from './features/autocut/AutocutPage';
import { ProjectsPage } from './features/projects/ProjectsPage';
import { SettingsPage } from './features/settings/SettingsPage';

const LS_LANG = 'sa1.lang';

export function App() {
  const [lang, setLang] = useState<Lang>(() => {
    const saved = localStorage.getItem(LS_LANG);
    return saved === 'en' || saved === 'ko' ? saved : 'vi';
  });
  const [viewDept, setViewDept] = useState<ViewDept>('C2B');
  const [mode, setMode] = useState<BackendMode>('offline');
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
      })
      .finally(() => setLoading(false));
  }, []);

  const showToast = useCallback((item: Omit<ToastItem, 'id'>) => {
    setToast({ ...item, id: String(Date.now()) });
  }, []);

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

  const navItems = [
    { to: '/', label: t.nav.dashboard, icon: LayoutDashboard, end: true },
    { to: '/input', label: t.nav.quickEntry, icon: Timer },
    { to: '/records', label: t.nav.records, icon: ClipboardList },
    { to: '/andon', label: t.nav.andon, icon: BellRing },
    { to: '/autocut', label: t.nav.autocut, icon: Cpu },
    { to: '/projects', label: t.nav.projects, icon: Target },
    { to: '/settings', label: t.nav.settings, icon: Settings },
  ];

  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 text-slate-900">
        {/* Sidebar (desktop) */}
        <aside className="md:w-60 shrink-0 bg-white border-b md:border-b-0 md:border-r border-slate-200 flex flex-col">
          <div className="p-4 flex items-center justify-between md:block border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-teal-700 text-white flex items-center justify-center shrink-0">
                <Activity className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-bold leading-tight text-slate-900">{t.brand}</p>
                <p className="text-[11px] font-medium text-teal-700 tracking-wide uppercase">
                  {t.plantTag} · {mode === 'turso' ? t.tursoBadge : t.offlineBadge}
                </p>
              </div>
            </div>
            <div className="flex gap-1 md:mt-3" role="group" aria-label="Language switcher">
              {(['vi', 'en', 'ko'] as Lang[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-2 py-0.5 rounded text-xs font-semibold uppercase transition-colors ${
                    lang === code
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
          </div>

          <nav className="flex md:flex-col gap-1 p-2 overflow-x-auto md:overflow-visible" aria-label="Main navigation">
            {navItems.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-teal-50 text-teal-800'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </nav>
        </aside>

        {/* Main content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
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
              path="/input"
              element={
                <QuickEntryPage
                  records={records}
                  t={t}
                  lang={lang}
                  onSave={handleSaveRecord}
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
                  onAdd={handleSaveRecord}
                  onDelete={handleDeleteRecord}
                />
              }
            />
            <Route path="/andon" element={<AndonPage records={records} t={t} />} />
            <Route path="/autocut" element={<AutocutPage records={records} t={t} />} />
            <Route
              path="/projects"
              element={<ProjectsPage config={config} t={t} onSaveConfig={handleSaveConfig} />}
            />
            <Route
              path="/settings"
              element={
                <SettingsPage
                  config={config}
                  records={records}
                  mode={mode}
                  t={t}
                  onSaveConfig={handleSaveConfig}
                  onResetSeed={handleResetSeed}
                />
              }
            />
          </Routes>
        </main>

        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </div>
    </BrowserRouter>
  );
}
export default App;
