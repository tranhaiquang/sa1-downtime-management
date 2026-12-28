'use client';

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { todayISO } from '../../domain/duration';
import type { ActionProject, AppConfig, ViewDept } from '../../domain/types';
import type { Translations } from '../../i18n/translations';
import { Card, PageHeader } from '../../components/UiPrimitives';

export function ProjectsPage({
  config,
  t,
  onSaveConfig,
}: {
  config: AppConfig;
  t: Translations;
  onSaveConfig: (next: AppConfig, patch: Record<string, unknown>) => Promise<boolean>;
}) {
  const projects = config.proj ?? [];
  const [title, setTitle] = useState('');
  const [owner, setOwner] = useState('');
  const [dueDate, setDueDate] = useState(todayISO());
  const [startDate, setStartDate] = useState(todayISO());
  const [dept, setDept] = useState<ViewDept>('C2B');
  const [targetPct, setTargetPct] = useState(30);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const item: ActionProject = {
      id: `proj-${Date.now()}`,
      title: title.trim(),
      dept,
      line: '',
      owner: owner.trim(),
      startDate,
      dueDate,
      status: 'open',
      targetPct,
      note: '',
    };
    const nextProj = [item, ...projects];
    if (!await onSaveConfig({ ...config, proj: nextProj }, { 'cfg|g': { ...config, proj: nextProj } })) return;
    setTitle('');
    setOwner('');
  };

  const updateStatus = async (id: string, status: ActionProject['status']) => {
    const nextProj = projects.map((p) => (p.id === id ? { ...p, status } : p));
    await onSaveConfig({ ...config, proj: nextProj }, { 'cfg|g': { ...config, proj: nextProj } });
  };

  const remove = async (id: string) => {
    const nextProj = projects.filter((p) => p.id !== id);
    await onSaveConfig({ ...config, proj: nextProj }, { 'cfg|g': { ...config, proj: nextProj } });
  };

  return (
    <div className="space-y-4">
      <PageHeader title={t.projects.title} subtitle={t.projects.subtitle} />

      <Card className="p-4">
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          <label className="text-xs font-medium text-slate-600 dark:text-slate-300 sm:col-span-2">
            Kaizen Action
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Reduce T1 breakdown on Line 16"
              className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-3 py-1.5 text-sm"
              required
            />
          </label>
          <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
            {t.projects.owner}
            <input
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
              placeholder="IE / Maint"
              className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-3 py-1.5 text-sm"
            />
          </label>
          <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
            {t.projects.dueDate}
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-3 py-1.5 text-sm"
            />
          </label>
          <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
            {t.projects.startDate}
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-3 py-1.5 text-sm"
            />
          </label>
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-4">
            <select
              aria-label={t.common.department}
              value={dept}
              onChange={(e) => setDept(e.target.value as ViewDept)}
              className="rounded-lg border border-slate-300 dark:border-slate-600 px-2.5 py-1.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            >
              {(['C2B', 'CS', 'Stitching', 'Stockfitting', 'Assembly', 'Autocut'] as ViewDept[]).map((d) => (
                <option key={d} value={d}>{t.depts[d]}</option>
              ))}
            </select>
            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              {t.projects.targetPct}
              <input
                type="number"
                min={1}
                max={100}
                value={targetPct}
                onChange={(e) => setTargetPct(Number(e.target.value))}
                className="w-20 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-2 py-1 text-sm tabular-nums"
              />
            </label>
          </div>
          <button type="submit" className="inline-flex items-center justify-center gap-2 bg-brand hover:bg-brand-hover px-3 py-2 text-sm font-semibold text-white">
            <Plus size={16} aria-hidden="true" />
            {t.projects.addProject}
          </button>
        </form>
      </Card>

      {projects.length > 0 && (
        <Card className="p-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-1">{t.projects.gantt}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            <span className="inline-block w-2.5 h-2.5 rounded-sm bg-[#f5a524] mr-1" aria-hidden="true" />{t.projects.open}
            <span className="inline-block w-2.5 h-2.5 rounded-sm bg-brand mx-1 ml-3" aria-hidden="true" />{t.projects.inProgress}
            <span className="inline-block w-2.5 h-2.5 rounded-sm bg-[#18181b] mx-1 ml-3" aria-hidden="true" />{t.projects.done}
          </p>
          {(() => {
            const day = (d: string) => Math.floor(new Date(d + 'T00:00:00Z').getTime() / 86400000);
            const spans = projects.map((pr) => {
              const end = day(pr.dueDate || todayISO());
              const start = pr.startDate ? day(pr.startDate) : end - 30;
              return { pr, start, end };
            });
            const min = Math.min(...spans.map((x) => x.start));
            const max = Math.max(...spans.map((x) => x.end));
            const total = Math.max(1, max - min);
            const color = (st: string) => (st === 'done' ? '#18181b' : st === 'in_progress' ? 'var(--color-brand)' : '#f5a524');
            return (
              <div className="space-y-2">
                {spans.map(({ pr, start, end }) => (
                  <div key={pr.id} className="grid grid-cols-[minmax(120px,220px)_1fr] items-center gap-3">
                    <span className="text-sm text-slate-700 dark:text-slate-200 truncate" title={pr.title}>{pr.title}</span>
                    <div className="relative h-6 rounded-md bg-[#f4f4f5] dark:bg-slate-800">
                      <div
                        title={`${pr.startDate ?? ''} → ${pr.dueDate}`}
                        className="absolute top-1 h-4 rounded-md"
                        style={{
                          left: `${((start - min) / total) * 100}%`,
                          width: `${Math.max(3, ((end - start) / total) * 100)}%`,
                          backgroundColor: color(pr.status),
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}
        </Card>
      )}

      <Card className="p-4">
        {projects.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">{t.projects.empty}</p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {projects.map((p) => (
              <li key={p.id} className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">{p.title}</p>
                  <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>{t.depts[p.dept]}</span>
                    <span>{p.owner || 'Unassigned'}</span>
                    <span>{t.projects.dueDate}: {p.dueDate}</span>
                    <span>-{p.targetPct}%</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Action status"
                    value={p.status}
                    onChange={(e) => updateStatus(p.id, e.target.value as ActionProject['status'])}
                    className="rounded-lg border border-slate-300 dark:border-slate-600 px-2.5 py-1 text-xs font-medium bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    <option value="open">{t.projects.open}</option>
                    <option value="in_progress">{t.projects.inProgress}</option>
                    <option value="done">{t.projects.done}</option>
                  </select>
                  <button
                    type="button"
                    aria-label={`${t.common.delete} ${p.title}`}
                    onClick={() => remove(p.id)}
                    className="p-1.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
