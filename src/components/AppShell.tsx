'use client';

import { createContext, useCallback, useContext, useEffect, useState, useTransition, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Activity, Smartphone, ChartNoAxesCombined, LayoutDashboard, Table2, Boxes, Settings, Siren, Scissors, Scale, ClipboardList } from 'lucide-react';
import type { AppConfig, DowntimeRecord, Lang, ViewDept } from '@/domain/types';
import { TRANSLATIONS, type Translations } from '@/i18n/translations';
import { saveConfigPatchAction, toggleRecordsDeletedAction, upsertRecordsAction } from '@/lib/actions';
import type { ServerDataSnapshot } from '@/lib/data';
import { ToastBanner, type ToastItem } from './Toast';

const LS_LANG = 'sa2.lang';

interface AppShellContextValue {
  demo: boolean;
  lang: Lang;
  setLang: (code: Lang) => void;
  t: Translations;
  records: DowntimeRecord[];
  config: AppConfig;
  viewDept: ViewDept;
  setViewDept: (d: ViewDept) => void;
  dbConfigured: boolean;
  dbConnected: boolean;
  dbError: string;
  loading: boolean;
  onSaveRecord: (rec: DowntimeRecord) => Promise<void>;
  onDeleteRecord: (rec: DowntimeRecord) => Promise<void>;
  onSaveConfig: (next: AppConfig, patch: Record<string, unknown>) => Promise<void>;
}

const AppShellContext = createContext<AppShellContextValue | null>(null);

export function useAppShell(): AppShellContextValue {
  const ctx = useContext(AppShellContext);
  if (!ctx) throw new Error('useAppShell must be used inside AppShell');
  return ctx;
}

export function AppShell({
  initialData,
  demo,
  children,
}: {
  initialData: ServerDataSnapshot;
  demo: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname() || '/';
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [lang, setLangState] = useState<Lang>('vi');
  const [viewDept, setViewDept] = useState<ViewDept>('C2B');
  const [records, setRecords] = useState<DowntimeRecord[]>(initialData.records);
  const [config, setConfig] = useState<AppConfig>(initialData.config);
  const [toast, setToast] = useState<ToastItem | null>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem(LS_LANG);
    if (saved === 'en' || saved === 'ko' || saved === 'vi') setLangState(saved);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  useEffect(() => {
    setRecords(initialData.records);
    setConfig(initialData.config);
  }, [initialData.records, initialData.config]);

  const setLang = useCallback((code: Lang) => {
    setLangState(code);
    window.localStorage.setItem(LS_LANG, code);
  }, []);

  const t = TRANSLATIONS[lang];
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const isQuickRoute = pathname === '/input';
  const routes = [
    ['/', t.nav.dashboard, LayoutDashboard],
    ['/analytics', t.nav.analytics, ChartNoAxesCombined],
    ['/records', t.nav.recordsShort, Table2],
    ['/andon', t.nav.andonShort, Siren],
    ['/autocut', t.nav.autocut, Scissors],
    ['/lb', t.nav.lineBalancing, Scale],
    ['/projects', t.nav.projects, ClipboardList],
    ['/layout', t.nav.layout, Boxes],
    ['/settings', t.nav.settings, Settings],
  ] as const;

  const showToast = useCallback((item: Omit<ToastItem, 'id'>) => {
    setToast({ ...item, id: String(Date.now()) });
  }, []);

  const handleRefresh = useCallback(() => {
    startTransition(() => {
      router.refresh();
    });
  }, [router]);

  const handleSaveRecord = useCallback(
    async (rec: DowntimeRecord) => {
      const prev = records;
      const next = [rec, ...records.filter((r) => r.id !== rec.id)];
      setRecords(next);
      const res = await upsertRecordsAction([rec]);
      if (!res.ok) {
        setRecords(prev);
        showToast({ message: res.error, tone: 'error' });
        return;
      }
      if (res.conflicts.length) {
        setRecords(prev);
        showToast({ message: t.common.conflictError, tone: 'error' });
        return;
      }
      const savedAt = res.at[rec.id];
      if (savedAt) {
        setRecords((cur) => cur.map((r) => (r.id === rec.id ? { ...r, updatedAt: savedAt } : r)));
      }
      showToast({
        message: `${t.quick.savedConfirm} · ${rec.dp} ${rec.l} · ${rec.md}`,
        tone: 'success',
        undoLabel: t.common.undo,
        onUndo: () => {
          setRecords((cur) =>
            cur.map((r) => (r.id === rec.id ? { ...r, deletedAt: new Date().toISOString() } : r))
          );
          void toggleRecordsDeletedAction([rec.id], 'delete');
        },
      });
    },
    [records, showToast, t.common.conflictError, t.common.undo, t.quick.savedConfirm]
  );

  const handleDeleteRecord = useCallback(
    async (rec: DowntimeRecord) => {
      const prev = records;
      const next = records.map((r) =>
        r.id === rec.id ? { ...r, deletedAt: new Date().toISOString() } : r
      );
      setRecords(next);
      const res = await toggleRecordsDeletedAction([rec.id], 'delete');
      if (!res.ok) {
        setRecords(prev);
        showToast({ message: res.error, tone: 'error' });
        return;
      }
      showToast({
        message: `${t.common.deletedToast} (${rec.l} · ${rec.s})`,
        tone: 'info',
        undoLabel: t.common.undo,
        onUndo: () => {
          setRecords((cur) => cur.map((r) => (r.id === rec.id ? { ...r, deletedAt: null } : r)));
          void toggleRecordsDeletedAction([rec.id], 'restore');
        },
      });
    },
    [records, showToast, t.common.deletedToast, t.common.undo]
  );

  const handleSaveConfig = useCallback(
    async (next: AppConfig, patch: Record<string, unknown>) => {
      const prev = config;
      setConfig(next);
      const res = await saveConfigPatchAction(patch);
      if (!res.ok) {
        setConfig(prev);
        showToast({ message: res.error, tone: 'error' });
        return;
      }
      showToast({ message: t.common.savedToast, tone: 'success' });
    },
    [config, showToast, t.common.savedToast]
  );

  const ctxValue: AppShellContextValue = {
    demo,
    lang,
    setLang,
    t,
    records,
    config,
    viewDept,
    setViewDept,
    dbConfigured: initialData.dbConfigured,
    dbConnected: initialData.dbConnected,
    dbError: initialData.dbError,
    loading: false,
    onSaveRecord: handleSaveRecord,
    onDeleteRecord: handleDeleteRecord,
    onSaveConfig: handleSaveConfig,
  };

  const syncDot = isPending
    ? '#f5a524'
    : initialData.dbConnected
      ? '#16a34a'
      : initialData.dbConfigured
        ? '#e5484d'
        : '#a1a1aa';

  const syncLabel = isPending
    ? t.syncing
    : initialData.dbConnected
      ? demo ? t.demoData : t.tursoBadge
      : initialData.dbConfigured
        ? 'DB error'
        : 'DB not set';

  const qLinkLabel = lang === 'vi' ? 'Nhập tại chuyền' : lang === 'ko' ? '현장 입력' : 'Line entry';

  if (isQuickRoute) {
    return (
      <AppShellContext.Provider value={ctxValue}>
        <div className="min-h-dvh p-3 pb-10">
          {children}
          <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
        </div>
      </AppShellContext.Provider>
    );
  }

  return (
    <AppShellContext.Provider value={ctxValue}>
      <div className="min-h-screen flex flex-col text-[#18181b] pb-7">
        <header className="bg-[#0d274f] text-white">
          <div className="frame flex items-center flex-wrap gap-x-4 gap-y-1 py-2">
            <Link href="/" className="flex items-center gap-2 mr-auto font-semibold">
              <Activity className="size-6 text-blue-200" aria-hidden="true" />
              SA1 <span className="hidden sm:inline font-medium border-l border-white/30 pl-3 ml-1">Downtime Management</span>
            </Link>
              <a
                href="/input"
                target="_blank"
                rel="noopener noreferrer"
                title={
                  lang === 'vi'
                    ? 'Mở màn nhập downtime trên điện thoại / tablet (/input)'
                    : 'Open phone / tablet quick entry (/input)'
                }
                className="inline-flex items-center gap-2 min-h-9 px-3 rounded-md bg-blue-100 hover:bg-white text-brand-hover text-sm font-semibold"
              >
                <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                {qLinkLabel}
              </a>

              <button
                type="button"
                onClick={handleRefresh}
                title={initialData.dbError || `Synced: ${new Date(initialData.serverTime).toLocaleTimeString()}`}
                className="inline-flex items-center justify-center gap-2 h-9 min-w-32 text-xs font-medium hover:bg-white/10 max-md:mr-auto"
              >
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: syncDot }} aria-hidden="true" />
                {syncLabel}
              </button>

              <div
                className="flex rounded-md bg-white/10"
                role="group"
                aria-label="Language switcher"
              >
                {(['vi', 'en', 'ko'] as Lang[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLang(code)}
                    aria-pressed={lang === code}
                    className={`h-9 min-w-9 px-2 rounded-md text-xs font-semibold uppercase ${
                      lang === code
                        ? 'bg-white text-[#10283b]'
                        : 'hover:bg-white/15'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
          </div>
        </header>
        <nav className="site-nav">
          <div className="frame flex gap-5 overflow-x-auto">
            {routes.map(([href, label, Icon]) => (
              <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined}>
                <Icon size={16} aria-hidden="true" />{label}
              </Link>
            ))}
          </div>
        </nav>
        <main className="frame flex-1 min-w-0 py-5">
          {children}
        </main>

        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </div>
    </AppShellContext.Provider>
  );
}
