import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Play, RotateCcw, Square } from 'lucide-react';
import { C2B_DEPTS, C2B_LINES, C2B_WORKSHOPS, CS_LINES, DEPTS, FIXED_MODES, MODE_CATEGORIES, MODE_MAP, qLineKey, SF_GROUPS, SF_LINES } from '../../domain/constants';
import { suggestMode } from '../../domain/balancing';
import { calcDurationMinutes, nowHHMM, todayISO } from '../../domain/duration';
import type { AppConfig, Dept, DowntimeRecord, Lang, ModeCategory } from '../../domain/types';
import type { Translations } from '../../i18n/translations';

const LS_LAST = 'sa1.quick.last';

export function QuickEntryPage({
  records,
  config,
  t,
  lang,
  onSave,
}: {
  records: DowntimeRecord[];
  config: AppConfig;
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

  const initialDp: Dept = qrDp && DEPTS.includes(qrDp) ? qrDp : savedLast.dp ?? 'CS';
  const defaultLineFor = (d: Dept) =>
    d === 'CS' ? 'F01' : d === 'Stockfitting' ? 'E1' : C2B_DEPTS.includes(d) ? 'A01' : '16';
  const initialLineRaw = qrLine ? qLineKey(qrLine) : savedLast.l ?? defaultLineFor(initialDp);
  const normalizeLineFor = (d: Dept, l: string) =>
    d === 'CS' && !CS_LINES.includes(l)
      ? 'F01'
      : d === 'Stockfitting' && !SF_LINES.includes(l)
        ? 'E1'
        : C2B_DEPTS.includes(d) && !C2B_LINES.includes(l)
          ? 'A01'
          : l;
  const [dp, setDp] = useState<Dept>(initialDp);
  const [line, setLine] = useState<string>(normalizeLineFor(initialDp, initialLineRaw));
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
  const [installEv, setInstallEv] = useState<{ prompt: () => Promise<void> } | null>(null);
  useEffect(() => {
    const h = (e: Event) => { e.preventDefault(); setInstallEv(e as unknown as { prompt: () => Promise<void> }); };
    window.addEventListener('beforeinstallprompt', h);
    return () => window.removeEventListener('beforeinstallprompt', h);
  }, []);
  const applySuggest = (text: string) => {
    const code = suggestMode(text, config.kwRules);
    const def = code ? MODE_MAP.get(code) : undefined;
    if (def) { setMode(def.code); setCat(def.cat); }
  };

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

  const isC2bDept = C2B_DEPTS.includes(dp);

  return (
    <div data-qwrap="" className="max-w-[520px] mx-auto flex flex-col gap-3">
      <div data-q="head" data-qglass="1" className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[#18181b]">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-black/[0.06] text-[#18181b] hover:bg-black/[0.1] shrink-0"
            aria-label="Back to dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-lg font-semibold leading-tight truncate">{t.quick.title}</h1>
            <p className="text-xs text-[#52525b] truncate">{t.quick.subtitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-flex items-center justify-center h-8 min-w-[180px] px-3 rounded-full bg-[#f0fdfa] text-[#134e4a] text-xs font-semibold tabular-nums whitespace-nowrap border border-[#99f6e4]">
            {dp} {line} · {todayStats.count} {t.common.events} · {todayStats.totalMin}′
          </span>
          {installEv && (
            <button type="button" onClick={() => void installEv.prompt()} className="inline-flex items-center h-8 px-3 rounded-full bg-[#0f766e] hover:bg-[#115e59] text-white text-xs font-semibold cursor-pointer">
              {t.quick.install}
            </button>
          )}
        </div>
      </div>

      {/* Left Column (tablet): Big Stop/Start Timer + Today summary */}
      <section data-q="qa" data-glass-card="1" className="p-4 flex flex-col gap-4">
        <div className="text-center">
          {runningSince === null ? (
            <button
              type="button"
              onClick={handleStopTap}
              className="w-full min-h-20 rounded-2xl bg-[#e5484d] hover:bg-[#dc2626] active:scale-[0.99] text-white font-bold text-xl tracking-wide flex items-center justify-center gap-3 shadow-sm cursor-pointer"
            >
              <Square className="w-6 h-6 fill-current" aria-hidden="true" />
              {t.quick.stepStop}
            </button>
          ) : (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-rose-700">
                {t.quick.runningTimer}
              </p>
              <p className="text-5xl font-bold text-[#e5484d] tabular-nums inline-block min-w-[5ch] text-center">{fmtElapsed(elapsedSec)}</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleStartTap}
                  className="flex-1 min-h-16 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-lg flex items-center justify-center gap-2 cursor-pointer"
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
                  className="px-4 rounded-2xl border border-black/10 bg-white/80 text-[#3f3f46] hover:bg-white cursor-pointer"
                >
                  <RotateCcw className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-[13px] font-medium text-[#52525b]">{t.quick.chooseDept}</span>
            <select
              value={dp}
              onChange={(e) => {
                const next = e.target.value as Dept;
                setDp(next);
                setLine(normalizeLineFor(next, line));
              }}
              className="mt-1 w-full min-h-12 rounded-xl border border-black/15 px-3 text-sm bg-white text-[#18181b]"
            >
              {DEPTS.map((d) => (
                <option key={d} value={d}>
                  {t.depts[d]}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-[13px] font-medium text-[#52525b]">{t.quick.chooseLine}</span>
            {isC2bDept ? (
              <select
                value={line}
                onChange={(e) => setLine(e.target.value)}
                className="mt-1 w-full min-h-12 rounded-xl border border-black/15 px-3 text-sm bg-white text-[#18181b] tabular-nums"
                required
              >
                <optgroup label={`${t.dashboard.workshop} A (${C2B_WORKSHOPS.A.length})`}>
                  {C2B_WORKSHOPS.A.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </optgroup>
                <optgroup label={`${t.dashboard.workshop} B (${C2B_WORKSHOPS.B.length})`}>
                  {C2B_WORKSHOPS.B.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </optgroup>
              </select>
            ) : dp === 'Stockfitting' ? (
              <select
                value={line}
                onChange={(e) => setLine(e.target.value)}
                className="mt-1 w-full min-h-12 rounded-xl border border-black/15 px-3 text-sm bg-white text-[#18181b] tabular-nums"
                required
              >
                <optgroup label={`${t.dashboard.sfDan} (${SF_GROUPS.dan.length})`}>
                  {SF_GROUPS.dan.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </optgroup>
                <optgroup label={`${t.dashboard.sfSon} (${SF_GROUPS.son.length})`}>
                  {SF_GROUPS.son.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </optgroup>
              </select>
            ) : dp === 'CS' ? (
              <select
                value={line}
                onChange={(e) => setLine(e.target.value)}
                className="mt-1 w-full min-h-12 rounded-xl border border-black/15 px-3 text-sm bg-white text-[#18181b] tabular-nums"
                required
              >
                {CS_LINES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={line}
                onChange={(e) => setLine(e.target.value)}
                className="mt-1 w-full min-h-12 rounded-xl border border-black/15 px-3 text-sm bg-white text-[#18181b]"
                placeholder="16"
                required
              />
            )}
          </label>
        </div>

        <label className="block">
          <span className="text-[13px] font-medium text-[#52525b]">{t.quick.operatorOptional}</span>
          <input
            type="text"
            value={operator}
            onChange={(e) => setOperator(e.target.value)}
            className="mt-1 w-full min-h-12 rounded-xl border border-black/15 px-3 text-sm bg-white text-[#18181b]"
          />
        </label>
      </section>

      {/* Right Column (tablet): Category + Mode + Times + Save */}
      <section data-q="qb" data-glass-card="1" className="p-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Category big touch pills */}
          <div>
            <span className="text-[13px] font-medium text-[#52525b]">{t.quick.chooseCategory}</span>
            <div className="mt-1.5 grid grid-cols-6 gap-2">
              {MODE_CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    setCat(c);
                    const first = FIXED_MODES.find((m) => m.cat === c);
                    if (first) setMode(first.code);
                  }}
                  className={`min-h-14 rounded-2xl font-bold text-base border cursor-pointer ${
                    cat === c
                      ? 'bg-[#0f766e] text-white border-[#0f766e]'
                      : 'bg-white/90 text-[#18181b] border-black/10 hover:bg-white'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Mode selection buttons */}
          <div>
            <span className="text-[13px] font-medium text-[#52525b]">{t.quick.chooseMode}</span>
            <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {modesInCat.map((m) => (
                <button
                  key={m.code}
                  type="button"
                  onClick={() => setMode(m.code)}
                  className={`min-h-12 px-3 py-2 rounded-xl border text-left text-sm cursor-pointer ${
                    mode === m.code
                      ? 'bg-[#f0fdfa] border-[#0f766e] text-[#134e4a] font-semibold'
                      : 'bg-white/90 border-black/10 text-[#18181b] hover:bg-white'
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
              <span className="text-[13px] font-medium text-[#52525b]">{t.common.start}</span>
              <input
                type="time"
                value={start}
                onChange={(e) => setStart(e.target.value)}
                className="mt-1 w-full min-h-12 rounded-xl border border-black/15 px-3 text-sm tabular-nums bg-white text-[#18181b]"
                required
              />
            </label>
            <label className="block">
              <span className="text-[13px] font-medium text-[#52525b]">{t.common.end}</span>
              <input
                type="time"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
                placeholder={nowHHMM()}
                className="mt-1 w-full min-h-12 rounded-xl border border-black/15 px-3 text-sm tabular-nums bg-white text-[#18181b]"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[13px] font-medium text-[#52525b]">{t.quick.machineCode}</span>
              <input
                type="text"
                value={machine}
                onChange={(e) => setMachine(e.target.value)}
                placeholder="M1"
                className="mt-1 w-full min-h-12 rounded-xl border border-black/15 px-3 text-sm bg-white text-[#18181b]"
              />
            </label>
            <label className="block">
              <span className="text-[13px] font-medium text-[#52525b]">{t.quick.processName}</span>
              <input
                type="text"
                value={process}
                onChange={(e) => { setProcess(e.target.value); applySuggest(e.target.value); }}
                placeholder="Back seam"
                className="mt-1 w-full min-h-12 rounded-xl border border-black/15 px-3 text-sm bg-white text-[#18181b]"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-[13px] font-medium text-[#52525b]">{t.common.note}</span>
            <input
              type="text"
              value={note}
              onChange={(e) => { setNote(e.target.value); applySuggest(e.target.value); }}
              className="mt-1 w-full min-h-12 rounded-xl border border-black/15 px-3 text-sm bg-white text-[#18181b]"
            />
          </label>

          {error && <p className="text-sm text-rose-600 font-medium">{error}</p>}

          <button
            type="submit"
            className="w-full min-h-14 rounded-2xl bg-[#0f766e] hover:bg-[#115e59] text-white font-semibold text-base cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_8px_20px_-8px_rgba(15,118,110,0.6)]"
          >
            {t.quick.saveEntry}
          </button>
        </form>
      </section>
    </div>
  );
}
