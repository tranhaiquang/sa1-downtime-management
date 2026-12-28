'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, Plus, Search, Trash2 } from 'lucide-react';
import { DEPTS, FIXED_MODES } from '../../domain/constants';
import { parseRecordRows } from '../../domain/output';
import { calcDurationMinutes, todayISO } from '../../domain/duration';
import type { AuditIssue, Dept, DowntimeRecord, Lang } from '../../domain/types';
import type { Translations } from '../../i18n/translations';
import { Card, PageHeader } from '../../components/UiPrimitives';

export function RecordsPage({
  result,
  t,
  lang,
  onAdd,
  onDelete,
}: {
  result: Awaited<ReturnType<typeof import('@/lib/data').getRecordPage>>;
  t: Translations;
  lang: Lang;
  onAdd: (rec: DowntimeRecord) => Promise<boolean>;
  onDelete: (rec: DowntimeRecord) => Promise<void>;
}) {
  const params = useSearchParams();
  const [tab, setTab] = useState<'all' | 'audit'>(params.get('tab') === 'audit' ? 'audit' : 'all');
  const router = useRouter();
  const [pending, start] = useTransition();
  const { records: filtered, total, page, size } = result;
  const pages = Math.max(1, Math.ceil(total / size));
  const deptFilter = params.get('dp') || 'ALL';
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [issues, setIssues] = useState<AuditIssue[] | null>(null);
  const [auditPage, setAuditPage] = useState(1);
  const [auditError, setAuditError] = useState(false);
  function navigate(index: number, dp = deptFilter, q = query) {
    const sp = new URLSearchParams({ page: String(index), q });
    if (dp !== 'ALL') sp.set('dp', dp);
    start(() => router.replace(`/records?${sp}`, { scroll: false }));
  }
  useEffect(() => {
    if (query === (params.get('q') ?? '')) return;
    const timer = setTimeout(() => navigate(1), 300);
    return () => clearTimeout(timer);
  }, [query, params]);
  useEffect(() => {
    if (page > pages) navigate(pages);
  }, [page, pages]);
  useEffect(() => {
    if (tab !== 'audit') return;
    const controller = new AbortController();
    setIssues(null);
    setAuditError(false);
    setAuditPage(1);
    fetch('/api/records/audit', { signal: controller.signal }).then(r => r.json()).then(data => {
      if (!Array.isArray(data.issues)) throw Error();
      if (!controller.signal.aborted) setIssues(data.issues);
    }).catch(() => { if (!controller.signal.aborted) setAuditError(true); });
    return () => controller.abort();
  }, [tab, result]);
  const [showAdd, setShowAdd] = useState(false);

  const [newRec, setNewRec] = useState({
    dp: 'CS' as Dept,
    d: todayISO(),
    l: '16',
    m: 'M1',
    p: '',
    s: '08:00',
    e: '08:15',
    md: 'T1',
    n: '',
  });

  const exportCsv = async () => {
    const sp = new URLSearchParams({ q: query });
    if (deptFilter !== 'ALL') sp.set('dp', deptFilter);
    const data = await fetch(`/api/records?${sp}`).then(r => r.json()).catch(() => null);
    if (!data?.ok) return setStatus(t.records.error);
    const rows: DowntimeRecord[] = data.records;
    const head = ['id', 'dp', 'd', 'l', 'm', 'p', 's', 'e', 'duration_min', 'md', 'n'];
    const lines = [
      head.join(','),
      ...rows.map((r) =>
        [
          r.id,
          r.dp,
          r.d,
          r.l,
          r.m,
          `"${(r.p || '').replace(/"/g, '""')}"`,
          r.s,
          r.e,
          calcDurationMinutes(r.s, r.e),
          r.md,
          `"${(r.n || '').replace(/"/g, '""')}"`,
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sa1-downtime-${todayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    const ok = await onAdd({
      id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ...newRec,
      o: '',
      g: 'T1',
      updatedAt: new Date().toISOString(),
      deletedAt: null,
    });
    setBusy(false);
    if (ok) setShowAdd(false);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={t.records.title}
        subtitle={t.records.subtitle}
        actions={
          <>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 px-3 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              {t.records.exportCsv}
            </button>
            <label className="inline-flex items-center gap-1.5 rounded-lg border border-brand bg-white dark:bg-slate-800 hover:bg-brand-soft dark:hover:bg-slate-700 px-3 py-1.5 text-sm font-medium text-brand-hover dark:text-blue-200 cursor-pointer min-h-8">
              <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
              {t.records.importExcel}
              <input
                type="file"
                disabled={busy}
                accept=".xlsx,.xls,.csv"
                className="sr-only"
                aria-label={t.records.importExcel}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  setBusy(true);
                  setStatus(t.records.loading);
                  let saved = 0;
                  let count = 0;
                  try {
                    const XLSX = await import('xlsx');
                    const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
                    const ws = wb.Sheets[wb.SheetNames[0]];
                    const rows = (ws ? XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' }) : []) as unknown[][];
                    const { records: parsed, invalid } = parseRecordRows(rows);
                    count = parsed.length + invalid;
                    if (!parsed.length) throw Error();
                    for (let i = 0; i < parsed.length; i += 50) {
                      const records = parsed.slice(i, i + 50).map(r => ({ ...r, id: `imp-${crypto.randomUUID()}` }));
                      const res = await fetch('/api/records', {
                        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ records }),
                      }).then(r => r.json());
                      if (!res.ok) throw Error();
                      saved += res.n;
                      setStatus(`${t.records.imported}: ${saved}/${count} · ${t.records.error}: ${invalid + i + records.length - saved}`);
                    }
                  } catch {
                    setStatus(`${t.records.error}. ${t.records.imported}: ${saved}. ${t.records.unconfirmed}: ${count - saved}`);
                  } finally {
                    setBusy(false);
                    router.refresh();
                  }
                }}
              />
            </label>
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand hover:bg-brand-hover px-3 py-1.5 text-sm font-medium text-white"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              {t.records.addRecord}
            </button>
          </>
        }
      />

      {showAdd && (
        <Card className="p-4">
          <form onSubmit={handleAdd} className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3 items-end">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.quick.chooseDept}
              <select
                value={newRec.dp}
                onChange={(e) => setNewRec({ ...newRec, dp: e.target.value as Dept })}
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-600 px-2.5 py-1.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                {DEPTS.map((d) => (
                  <option key={d} value={d}>{t.depts[d]}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.common.date}
              <input
                type="date"
                value={newRec.d}
                onChange={(e) => setNewRec({ ...newRec, d: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-2.5 py-1.5 text-sm"
                required
              />
            </label>
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.common.line}
              <input
                value={newRec.l}
                onChange={(e) => setNewRec({ ...newRec, l: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-2.5 py-1.5 text-sm"
                required
              />
            </label>
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.common.machine}
              <input
                value={newRec.m}
                onChange={(e) => setNewRec({ ...newRec, m: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-2.5 py-1.5 text-sm"
              />
            </label>
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.common.mode}
              <select
                value={newRec.md}
                onChange={(e) => setNewRec({ ...newRec, md: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-600 px-2.5 py-1.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                {FIXED_MODES.map((m) => (
                  <option key={m.code} value={m.code}>
                    {m.code} · {m[lang]}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.common.start}
              <input
                type="time"
                value={newRec.s}
                onChange={(e) => setNewRec({ ...newRec, s: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-2.5 py-1.5 text-sm"
                required
              />
            </label>
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.common.end}
              <input
                type="time"
                value={newRec.e}
                onChange={(e) => setNewRec({ ...newRec, e: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-2.5 py-1.5 text-sm"
                required
              />
            </label>
            <label className="text-xs font-medium text-slate-600 sm:col-span-2">
              {t.common.process}
              <input
                value={newRec.p}
                onChange={(e) => setNewRec({ ...newRec, p: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-2.5 py-1.5 text-sm"
              />
            </label>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 rounded-lg bg-brand hover:bg-brand-hover px-3 py-1.5 text-sm font-semibold text-white"
              >
                {t.common.save}
              </button>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-1.5 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {t.common.cancel}
              </button>
            </div>
          </form>
        </Card>
      )}

      {/* Tabs + filters */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <p role="status" className="text-sm tabular-nums">{pending ? t.records.loading : status}</p>
        <div className="flex gap-1.5" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'all'}
            onClick={() => setTab('all')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
              tab === 'all' ? 'bg-brand text-white' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            {t.records.tabAll} ({total})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'audit'}
            onClick={() => setTab('audit')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium inline-flex items-center gap-1.5 ${
              tab === 'audit' ? 'bg-amber-600 text-white' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            <AlertTriangle className="w-4 h-4" aria-hidden="true" />
            {t.records.tabAudit} {issues && `(${issues.length})`}
          </button>
        </div>

        {tab === 'all' && (
          <div className="grid sm:flex gap-2">
            <select
              aria-label={t.quick.chooseDept}
              value={deptFilter}
              onChange={(e) => navigate(1, e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-2.5 py-1.5 text-sm"
            >
              <option value="ALL">{t.depts.All}</option>
              {DEPTS.map((d) => (
                <option key={d} value={d}>{t.depts[d]}</option>
              ))}
            </select>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                aria-label={t.common.search}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.common.search}
                className="pl-8 pr-3 py-1.5 border bg-white text-slate-900 text-sm w-full sm:w-72"
              />
            </div>
          </div>
        )}
      </div>

      {tab === 'all' ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto max-h-[580px]">
            <table className="w-full min-w-[820px] table-fixed text-sm">
              <colgroup>
                <col className="w-[104px]" />
                <col className="w-[104px]" />
                <col className="w-[68px]" />
                <col className="w-[96px]" />
                <col />
                <col className="w-[68px]" />
                <col className="w-[68px]" />
                <col className="w-[76px]" />
                <col className="w-[72px]" />
                <col className="w-[56px]" />
              </colgroup>
              <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 sticky top-0">
                <tr className="text-left text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-3">{t.common.date}</th>
                  <th className="py-2.5 px-3">{t.quick.chooseDept}</th>
                  <th className="py-2.5 px-3">{t.common.line}</th>
                  <th className="py-2.5 px-3">{t.common.machine}</th>
                  <th className="py-2.5 px-3">{t.common.process}</th>
                  <th className="py-2.5 px-3">{t.common.start}</th>
                  <th className="py-2.5 px-3">{t.common.end}</th>
                  <th className="py-2.5 px-3 text-right">{t.common.duration}</th>
                  <th className="py-2.5 px-3">{t.common.mode}</th>
                  <th className="py-2.5 px-3 text-right">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id} className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50/70 dark:hover:bg-slate-800/60">
                    <td className="py-2 px-3 tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">{r.d}</td>
                    <td className="py-2 px-3 text-slate-600 truncate" title={t.depts[r.dp]}>{t.depts[r.dp]}</td>
                    <td className="py-2 px-3 font-medium text-slate-900 dark:text-slate-100">{r.l}</td>
                    <td className="py-2 px-3 text-slate-700 dark:text-slate-300">{r.m}</td>
                    <td className="py-2 px-3 text-slate-600 dark:text-slate-400 max-w-[200px] truncate" title={r.p}>{r.p}</td>
                    <td className="py-2 px-3 tabular-nums text-slate-700 dark:text-slate-300">{r.s}</td>
                    <td className="py-2 px-3 tabular-nums text-slate-700 dark:text-slate-300">{r.e}</td>
                    <td className="py-2 px-3 text-right tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                      {calcDurationMinutes(r.s, r.e)}m
                    </td>
                    <td className="py-2 px-3">
                      <span className="inline-block rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-800 dark:text-slate-200">
                        {r.md || '—'}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-right">
                      <button
                        type="button"
                        aria-label={`${t.common.delete} ${r.l} ${r.s}`}
                        onClick={() => onDelete(r)}
                        className="p-1.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} pages={pages} pending={pending} change={navigate} labels={t.records} />
          {filtered.length === 0 && (
            <p className="py-10 text-center text-sm text-slate-500">{t.common.noData}</p>
          )}
        </Card>
      ) : (
        <Card className="p-4">
          {auditError ? <p role="alert">{t.records.error}</p> : !issues ? <p role="status">{t.records.loading}</p> : issues.length === 0 ? (
            <div className="flex items-center justify-center gap-2 py-10 text-emerald-700 text-sm font-medium">
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
              {t.records.noIssues}
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[520px] overflow-y-auto">
              {issues.slice((auditPage - 1) * size, auditPage * size).map((issue, i) => (
                <li key={`${issue.recordId}-${issue.code}-${i}`} className="py-2.5 flex items-start justify-between gap-3 text-sm">
                  <div className="flex items-start gap-2">
                    <span
                      className={`mt-0.5 inline-flex items-center rounded px-2 py-0.5 text-xs font-semibold ${
                        issue.severity === 'error'
                          ? 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300'
                          : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                      }`}
                    >
                      {issue.severity === 'error' ? t.records.error : t.records.warn}
                    </span>
                    <div>
                      <p className="font-medium text-slate-900 dark:text-slate-100">{issue.message}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">{issue.recordId} · {issue.field}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {issues && <Pagination page={auditPage} pages={Math.ceil(issues.length / size)} change={setAuditPage} labels={t.records} />}
        </Card>
      )}
    </div>
  );
}

function Pagination({ page, pages, pending, change, labels }: {
  page: number;
  pages: number;
  pending?: boolean;
  change: (page: number) => void;
  labels: Translations['records'];
}) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-3 p-2 text-sm tabular-nums">
      <button type="button" className="min-h-11 px-2 disabled:opacity-50 hover:underline" disabled={pending || page <= 1} onClick={() => change(page - 1)}>{labels.previous}</button>
      <span>{page} / {pages}</span>
      <button type="button" className="min-h-11 px-2 disabled:opacity-50 hover:underline" disabled={pending || page >= pages} onClick={() => change(page + 1)}>{labels.next}</button>
    </div>
  );
}
