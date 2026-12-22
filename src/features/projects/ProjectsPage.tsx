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
  onSaveConfig: (next: AppConfig, patch: Record<string, unknown>) => Promise<void>;
}) {
  const projects = config.proj ?? [];
  const [title, setTitle] = useState('');
  const [owner, setOwner] = useState('');
  const [dueDate, setDueDate] = useState(todayISO());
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
      dueDate,
      status: 'open',
      targetPct,
      note: '',
    };
    const nextProj = [item, ...projects];
    await onSaveConfig({ ...config, proj: nextProj }, { 'cfg|g': { ...config, proj: nextProj } });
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
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
          <label className="text-xs font-medium text-slate-600 sm:col-span-2">
            Kaizen Action
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Reduce T1 breakdown on Line 16"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              required
            />
          </label>
          <label className="text-xs font-medium text-slate-600">
            {t.projects.owner}
            <input
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
              placeholder="IE / Maint"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </label>
          <label className="text-xs font-medium text-slate-600">
            {t.projects.dueDate}
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </label>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 px-3 py-2 text-sm font-semibold text-white"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            {t.projects.addProject}
          </button>
          <div className="flex gap-3 sm:col-span-2">
            <select
              aria-label="Department"
              value={dept}
              onChange={(e) => setDept(e.target.value as ViewDept)}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm bg-white"
            >
              {(['C2B', 'CS', 'Stitching', 'Stockfitting', 'Assembly', 'Autocut'] as ViewDept[]).map((d) => (
                <option key={d} value={d}>{t.depts[d]}</option>
              ))}
            </select>
            <label className="flex items-center gap-2 text-xs text-slate-600">
              {t.projects.targetPct}
              <input
                type="number"
                min={1}
                max={100}
                value={targetPct}
                onChange={(e) => setTargetPct(Number(e.target.value))}
                className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-sm tabular-nums"
              />
            </label>
          </div>
        </form>
      </Card>

      <Card className="p-4">
        {projects.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">{t.projects.empty}</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {projects.map((p) => (
              <li key={p.id} className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-900">{p.title}</p>
                  <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-500 tabular-nums">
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
                    className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium bg-white"
                  >
                    <option value="open">{t.projects.open}</option>
                    <option value="in_progress">{t.projects.inProgress}</option>
                    <option value="done">{t.projects.done}</option>
                  </select>
                  <button
                    type="button"
                    aria-label={`${t.common.delete} ${p.title}`}
                    onClick={() => remove(p.id)}
                    className="p-1.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50"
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
