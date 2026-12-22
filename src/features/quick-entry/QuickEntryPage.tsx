import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Play, RotateCcw, Square } from 'lucide-react';
import { DEPTS, FIXED_MODES, MODE_CATEGORIES, qLineKey } from '../../domain/constants';
import { calcDurationMinutes, nowHHMM, todayISO } from '../../domain/duration';
import type { Dept, DowntimeRecord, Lang, ModeCategory } from '../../domain/types';
import type { Translations } from '../../i18n/translations';
import { Card, PageHeader } from '../../components/UiPrimitives';

const LS_LAST = 'sa1.quick.last';

export function QuickEntryPage({
  records,
  t,
  lang,
  onSave,
}: {
  records: DowntimeRecord[];
  t: Translations;
  lang: Lang;
  onSave: (rec: DowntimeRecord) => Promise<void>;
}) {
  const [params] = useSearchParams();
  const savedLast = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem(LS_LAST) || '{}') as {
        dp?: Dept;
        l?: string;
        o?: string;
      };
    } catch {
      return {};
    }
  }, []);

  const qrDp = params.get('dp') as Dept | null;
  const qrLine = params.get('l');

  const [dp, setDp] = useState<Dept>(qrDp && DEPTS.includes(qrDp) ? qrDp : savedLast.dp ?? 'CS');
  const [line, setLine] = useState<string>(qrLine ? qLineKey(qrLine) : savedLast.l ?? '16');
  const [machine, setMachine] = useState<string>(params.get('m') ?? '');
  const [process, setProcess] = useState<string>('');
  const [operator, setOperator] = useState<string>(savedLast.o ?? '');
  const [cat, setCat] = useState<ModeCategory>('T');
  const [mode, setMode] = useState<string>('T1');
  const [start, setStart] = useState<string>(nowHHMM());
  const [end, setEnd] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [runningSince, setRunningSince] = useState<number | null>(null);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (runningSince === null) return;
    const id = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - runningSince) / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, [runningSince]);

  const modesInCat = useMemo(() => FIXED_MODES.filter((m) => m.cat === cat), [cat]);

  const today = todayISO();
  const todayStats = useMemo(() => {
    const sub = records.filter((r) => !r.deletedAt && r.d === today && r.dp === dp && r.l === line);
    const totalMin = sub.reduce((a, r) => a + calcDurationMinutes(r.s, r.e), 0);
    return { count: sub.length, totalMin };
  }, [records, today, dp, line]);

  const fmtElapsed = (sec: number) => {
    const mm = String(Math.floor(sec / 60)).padStart(2, '0');
    const ss = String(sec % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  };

  const handleStopTap = () => {
    setStart(nowHHMM());
    setEnd('');
    setRunningSince(Date.now());
    setElapsedSec(0);
    setError('');
  };

  const handleStartTap = () => {
    setEnd(nowHHMM());
    setRunningSince(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!line.trim()) {
      setError(`${t.common.line} is required.`);
      return;
    }
    const endVal = end || nowHHMM();
    const dur = calcDurationMinutes(start, endVal);
    if (dur <= 0) {
      setError('End time must be after start time.');
      return;
    }
    setError('');
    try {
      localStorage.setItem(LS_LAST, JSON.stringify({ dp, l: line.trim(), o: operator.trim() }));
    } catch {
      // ignore
    }
    const rec: DowntimeRecord = {
      id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      dp,
      d: today,
      l: line.trim(),
      m: machine.trim() || line.trim(),
      p: process.trim(),
      o: operator.trim(),
      s: start,
      e: endVal,
      md: mode,
      n: note.trim(),
      g: 'T1',
      updatedAt: new Date().toISOString(),
      deletedAt: null,
    };
    await onSave(rec);
    setRunningSince(null);
    setElapsedSec(0);
    setStart(nowHHMM());
    setEnd('');
    setNote('');
  };

  return (
    <div className="max-w-xl mx-auto space-y-4">
      <PageHeader title={t.quick.title} subtitle={t.quick.subtitle} />

      {/* Today summary strip */}
      <Card className="p-3.5 bg-teal-50/70 border-teal-200 flex items-center justify-between text-sm">
        <span className="font-medium text-teal-900">
          {t.quick.todaySummary} · {dp} {line}
        </span>
        <span className="font-bold text-teal-900 tabular-nums">
          {todayStats.count} {t.common.events} · {todayStats.totalMin} {t.common.minutes}
        </span>
      </Card>

      {/* Big 2-step Stop/Start button */}
      <Card className="p-4 text-center">
        {runningSince === null ? (
          <button
            type="button"
            onClick={handleStopTap}
            className="w-full min-h-20 rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-[0.99] text-white font-bold text-lg tracking-wide flex items-center justify-center gap-3 shadow-sm transition-colors"
          >
            <Square className="w-6 h-6 fill-current" aria-hidden="true" />
            {t.quick.stepStop}
          </button>
        ) : (
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-rose-700">
              {t.quick.runningTimer}
            </p>
            <p className="text-4xl font-bold text-rose-600 tabular-nums">{fmtElapsed(elapsedSec)}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleStartTap}
                className="flex-1 min-h-16 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-lg flex items-center justify-center gap-2 transition-colors"
              >
                <Play className="w-6 h-6 fill-current" aria-hidden="true" />
                {t.quick.stepStart}
              </button>
              <button
                type="button"
                aria-label={t.quick.resetTimer}
                onClick={() => {
                  setRunningSince(null);
                  setElapsedSec(0);
                }}
                className="px-4 rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
              >
                <RotateCcw className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </Card>

      <Card className="p-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-semibold text-slate-600">{t.quick.chooseDept}</span>
              <select
                value={dp}
                onChange={(e) => setDp(e.target.value as Dept)}
                className="mt-1 w-full min-h-11 rounded-lg border border-slate-300 px-3 text-sm bg-white"
              >
                {DEPTS.map((d) => (
                  <option key={d} value={d}>
                    {t.depts[d]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-slate-600">{t.quick.chooseLine}</span>
              <input
                type="text"
                value={line}
                onChange={(e) => setLine(e.target.value)}
                className="mt-1 w-full min-h-11 rounded-lg border border-slate-300 px-3 text-sm bg-white"
                placeholder="16"
                required
              />
            </label>
          </div>

          {/* Category big touch pills */}
          <div>
            <span className="text-xs font-semibold text-slate-600">{t.quick.chooseCategory}</span>
            <div className="mt-1.5 grid grid-cols-6 gap-1.5">
              {MODE_CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    setCat(c);
                    const first = FIXED_MODES.find((m) => m.cat === c);
                    if (first) setMode(first.code);
                  }}
                  className={`min-h-12 rounded-lg font-bold text-base border transition-colors ${
                    cat === c
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Mode selection buttons */}
          <div>
            <span className="text-xs font-semibold text-slate-600">{t.quick.chooseMode}</span>
            <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {modesInCat.map((m) => (
                <button
                  key={m.code}
                  type="button"
                  onClick={() => setMode(m.code)}
                  className={`min-h-11 px-3 py-2 rounded-lg border text-left text-sm transition-colors ${
                    mode === m.code
                      ? 'bg-teal-50 border-teal-600 text-teal-900 font-semibold'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="font-bold mr-1.5">{m.code}</span>
                  {m[lang]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-semibold text-slate-600">{t.common.start}</span>
              <input
                type="time"
                value={start}
                onChange={(e) => setStart(e.target.value)}
                className="mt-1 w-full min-h-11 rounded-lg border border-slate-300 px-3 text-sm tabular-nums bg-white"
                required
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-slate-600">{t.common.end}</span>
              <input
                type="time"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
                placeholder={nowHHMM()}
                className="mt-1 w-full min-h-11 rounded-lg border border-slate-300 px-3 text-sm tabular-nums bg-white"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-semibold text-slate-600">{t.quick.machineCode}</span>
              <input
                type="text"
                value={machine}
                onChange={(e) => setMachine(e.target.value)}
                placeholder="M1"
                className="mt-1 w-full min-h-11 rounded-lg border border-slate-300 px-3 text-sm bg-white"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-slate-600">{t.quick.processName}</span>
              <input
                type="text"
                value={process}
                onChange={(e) => setProcess(e.target.value)}
                placeholder="Back seam"
                className="mt-1 w-full min-h-11 rounded-lg border border-slate-300 px-3 text-sm bg-white"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-semibold text-slate-600">{t.quick.operatorOptional}</span>
            <input
              type="text"
              value={operator}
              onChange={(e) => setOperator(e.target.value)}
              className="mt-1 w-full min-h-11 rounded-lg border border-slate-300 px-3 text-sm bg-white"
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-600">{t.common.note}</span>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="mt-1 w-full min-h-11 rounded-lg border border-slate-300 px-3 text-sm bg-white"
            />
          </label>

          {error && <p className="text-sm text-rose-600 font-medium">{error}</p>}

          <button
            type="submit"
            className="w-full min-h-12 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-base transition-colors"
          >
            {t.quick.saveEntry}
          </button>
        </form>
      </Card>
    </div>
  );
}
