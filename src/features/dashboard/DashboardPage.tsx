import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, ClipboardList, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  computeAutocutStats,
  computeC2bDays,
  computeKpis,
  computeModePareto,
  computeTopMachines,
  computeTrendWithUcl,
  filterByViewDept,
  plannedMinutesPerDay,
} from '../../domain/analytics';
import { AC_MACHINES, AC_TYPES, C2B_DEPTS, C2B_LINES, C2B_WORKSHOPS, CS_LINES, DEFAULT_CONFIG, getModeCategory, isPlannedMode, MODE_MAP, SF_GROUPS, SF_LINES } from '../../domain/constants';
import { calcDurationMinutes, todayISO } from '../../domain/duration';
import { auditRecords } from '../../domain/validation';
import type { AppConfig, Dept, DowntimeRecord, Lang, ViewDept } from '../../domain/types';
import type { Translations } from '../../i18n/translations';
import { Card, SkeletonBlock } from '../../components/UiPrimitives';

const DEPT_COLOR: Record<ViewDept, string> = {
  All: '#18181b',
  C2B: '#334155',
  CS: '#0f766e',
  Stitching: '#35b6ee',
  Assembly: '#f5a524',
  Stockfitting: '#ec6f8e',
  Autocut: '#0e7490',
};
const DEPT_SOFT: Record<ViewDept, string> = {
  All: '#e4e4e7',
  C2B: '#e4e4e7',
  CS: '#f0fdfa',
  Stitching: '#e2f4fd',
  Assembly: '#fef3dc',
  Stockfitting: '#fde7ed',
  Autocut: '#ecfeff',
};
const DEPT_INI: Record<ViewDept, string> = {
  All: 'ALL',
  C2B: 'C2B',
  CS: 'CS',
  Stitching: 'ST',
  Assembly: 'AS',
  Stockfitting: 'SF',
  Autocut: 'AC',
};
const CAT_COLOR: Record<string, string> = {
  T: '#0f766e',
  Q: '#35b6ee',
  M: '#f5a524',
  C: '#ec6f8e',
  O: '#334155',
};
const CAT_LABEL: Record<string, Record<Lang, string>> = {
  T: { vi: 'Thiết bị', en: 'Equipment', ko: '설비' },
  Q: { vi: 'Chất lượng', en: 'Quality', ko: '품질' },
  M: { vi: 'Vật tư', en: 'Material', ko: '자재' },
  C: { vi: 'Đổi mã', en: 'Changeover', ko: '모델교체' },
  O: { vi: 'Tổ chức / Khác', en: 'Org / Other', ko: '운영/기타' },
};

type DatePreset = '7' | '14' | '30' | 'all';

function shiftDays(iso: string, delta: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

export function DashboardPage({
  records,
  config,
  loading,
  t,
  lang,
  viewDept,
  onChangeDept,
}: {
  records: DowntimeRecord[];
  config: AppConfig;
  loading: boolean;
  t: Translations;
  lang: Lang;
  viewDept: ViewDept;
  onChangeDept: (d: ViewDept) => void;
}) {
  const [selectedMode, setSelectedMode] = useState<string | null>(null);
  const [selectedWorkshop, setSelectedWorkshop] = useState<'A' | 'B' | null>('A');
  const [selectedSfGroup, setSelectedSfGroup] = useState<'dan' | 'son' | null>('dan');
  const [selectedAcType, setSelectedAcType] = useState<(typeof AC_TYPES)[number] | null>('ATOM');
  const [selectedAllZone, setSelectedAllZone] = useState<'CS' | 'C2B' | null>(null);
  const [csExpanded, setCsExpanded] = useState<boolean>(true);
  const [selectedLines, setSelectedLines] = useState<string[]>([]);
  const [modelFilter, setModelFilter] = useState<string>('');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [alertsOpen, setAlertsOpen] = useState(false);

  const activeRecords = useMemo(() => records.filter((r) => !r.deletedAt), [records]);

  const maxDate = useMemo(() => {
    let m = '';
    for (const r of activeRecords) if (r.d && r.d > m) m = r.d;
    return m || todayISO();
  }, [activeRecords]);

  const dateFiltered = useMemo(() => {
    if (datePreset === 'all') return activeRecords;
    const minD = shiftDays(maxDate, -(Number(datePreset) - 1));
    return activeRecords.filter((r) => r.d >= minD);
  }, [activeRecords, datePreset, maxDate]);

  const deptRecords = useMemo(() => filterByViewDept(dateFiltered, viewDept), [dateFiltered, viewDept]);

  const modelOpts = useMemo(() => {
    const excluded = new Set(['530', '740']);
    const s = new Set<string>([...DEFAULT_CONFIG.models, ...(config.models ?? [])]);
    for (const r of deptRecords) if (r.model) s.add(r.model);
    return [...s].filter((m) => Boolean(m) && !excluded.has(m.trim())).sort();
  }, [config.models, deptRecords]);

  const isC2bGroup =
    viewDept === 'C2B' || viewDept === 'Stitching' || viewDept === 'Assembly';

  const availableLines = useMemo(() => {
    if (viewDept === 'Autocut') return [...AC_MACHINES].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    if (viewDept === 'CS') return CS_LINES;
    if (viewDept === 'Stockfitting') return SF_LINES;
    if (isC2bGroup) return C2B_LINES;
    return [...new Set(deptRecords.map((r) => r.l).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true })
    );
  }, [deptRecords, isC2bGroup, viewDept]);

  const sfGroupStats = useMemo(() => {
    if (viewDept !== 'Stockfitting') return [];
    const base = modelFilter ? deptRecords.filter((r) => (r.model || '') === modelFilter) : deptRecords;
    return ([
      { key: 'dan' as const, label: t.dashboard.sfDan, lines: SF_GROUPS.dan },
      { key: 'son' as const, label: t.dashboard.sfSon, lines: SF_GROUPS.son },
    ]).map((g) => {
      const set = new Set(g.lines);
      const sub = base.filter((r) => set.has(r.l));
      return {
        ...g,
        events: sub.length,
        minutes: sub.reduce((a, r) => a + calcDurationMinutes(r.s, r.e), 0),
        active: selectedSfGroup === g.key,
      };
    });
  }, [deptRecords, modelFilter, selectedSfGroup, t.dashboard.sfDan, t.dashboard.sfSon, viewDept]);

  const c2bWorkshopStats = useMemo(() => {
    if (viewDept !== 'C2B') return [];
    const base = modelFilter ? deptRecords.filter((r) => (r.model || '') === modelFilter) : deptRecords;
    return (['A', 'B'] as const).map((ws) => {
      const wsLines = C2B_WORKSHOPS[ws];
      const set = new Set(wsLines);
      const sub = base.filter((r) => set.has(r.l));
      return {
        key: ws,
        label: `${t.dashboard.workshop} ${ws}`,
        lines: wsLines,
        events: sub.length,
        minutes: sub.reduce((a, r) => a + calcDurationMinutes(r.s, r.e), 0),
        active: selectedWorkshop === ws,
      };
    });
  }, [deptRecords, modelFilter, selectedWorkshop, t.dashboard.workshop, viewDept]);

  const acGroups = useMemo(
    () =>
      AC_TYPES.map((g) => ({
        key: g,
        // Match with trailing dash so EMMA-* does not fall under EM
        items: availableLines.filter((l) => l.toUpperCase().startsWith(`${g}-`)),
      })),
    [availableLines]
  );

  const filtered = useMemo(() => {
    const wsSet = isC2bGroup && selectedWorkshop ? new Set(C2B_WORKSHOPS[selectedWorkshop]) : null;
    const sfSet = viewDept === 'Stockfitting' && selectedSfGroup ? new Set(SF_GROUPS[selectedSfGroup]) : null;
    const allC2bWsSet =
      viewDept === 'All' && selectedAllZone === 'C2B' && selectedWorkshop
        ? new Set(C2B_WORKSHOPS[selectedWorkshop])
        : null;
    return deptRecords.filter((r) => {
      if (modelFilter && (r.model || '') !== modelFilter) return false;
      if (viewDept === 'All' && selectedAllZone) {
        if (selectedAllZone === 'CS' && r.dp !== 'CS') return false;
        if (selectedAllZone === 'C2B' && !C2B_DEPTS.includes(r.dp)) return false;
      }
      if (viewDept === 'Autocut' && selectedAcType && !r.l.toUpperCase().startsWith(`${selectedAcType}-`)) {
        return false;
      }
      if (selectedLines.length) return selectedLines.includes(r.l);
      if (wsSet && !wsSet.has(r.l)) return false;
      if (sfSet && !sfSet.has(r.l)) return false;
      if (allC2bWsSet && !allC2bWsSet.has(r.l)) return false;
      return true;
    });
  }, [deptRecords, isC2bGroup, modelFilter, selectedAcType, selectedAllZone, selectedLines, selectedSfGroup, selectedWorkshop, viewDept]);

  const allZoneStats = useMemo(() => {
    if (viewDept !== 'All') return [];
    const base = modelFilter ? deptRecords.filter((r) => (r.model || '') === modelFilter) : deptRecords;
    const csRecs = base.filter((r) => r.dp === 'CS');
    const c2bRecs = base.filter((r) => C2B_DEPTS.includes(r.dp));
    return [
      {
        key: 'CS' as const,
        label: t.depts.CS,
        sub: `F01–F30`,
        events: csRecs.length,
        minutes: csRecs.reduce((a, r) => a + calcDurationMinutes(r.s, r.e), 0),
        dept: 'CS' as ViewDept,
      },
      {
        key: 'C2B' as const,
        label: 'C2B',
        sub: `STT · ASS`,
        events: c2bRecs.length,
        minutes: c2bRecs.reduce((a, r) => a + calcDurationMinutes(r.s, r.e), 0),
        dept: 'C2B' as ViewDept,
      },
    ];
  }, [deptRecords, modelFilter, t.depts.CS, viewDept]);

  const targetDt = config.dtLim?.[viewDept]?.target ?? 60;
  const kpi = useMemo(() => computeKpis(filtered), [filtered]);
  const trend = useMemo(() => computeTrendWithUcl(filtered, targetDt), [filtered, targetDt]);
  const pareto = useMemo(() => computeModePareto(filtered), [filtered]);
  const topMachines = useMemo(() => computeTopMachines(filtered, 10), [filtered]);
  const c2bParts = useMemo(() => {
    const order: Dept[] = ['Stitching', 'Assembly'];
    const raw = computeC2bDays(filtered);
    return order.map((d) => raw.find((x) => x.dept === d) ?? { dept: d, minutes: 0, events: 0 });
  }, [filtered]);
  const auditIssues = useMemo(() => auditRecords(filtered), [filtered]);

  const today = todayISO();
  const overdueCount = useMemo(
    () =>
      [...(Array.isArray(config.proj) ? config.proj : []), ...(Array.isArray(config.projAc) ? config.projAc : [])].filter(
        (p) => p.status !== 'done' && p.dueDate && p.dueDate < today
      ).length,
    [config.proj, config.projAc, today]
  );
  const highDtDays = useMemo(() => trend.filter((p) => p.unplannedMin > p.target).length, [trend]);
  const activePareto = selectedMode ? pareto.find((p) => p.code === selectedMode) : pareto[0];

  const dtRatePct = useMemo(() => {
    const plannedPerDay = plannedMinutesPerDay(config.shifts);
    const dayLines = new Set<string>();
    for (const r of filtered) if (r.d && r.l) dayLines.add(`${r.d}|${r.l}`);
    const denom = Math.max(1, dayLines.size * plannedPerDay);
    return Math.min(100, (kpi.unplannedMin / denom) * 100);
  }, [filtered, kpi.unplannedMin, config.shifts]);

  const ringColor = viewDept === 'All' ? '#0f766e' : DEPT_COLOR[viewDept];
  const ringDeg = Math.min(360, dtRatePct * 3.6 * 5);
  const ringBg = `conic-gradient(${ringColor} 0deg ${ringDeg}deg, #e4e4e7 ${ringDeg}deg 360deg)`;

  const catCells = useMemo(() => {
    const totals: Record<string, { min: number; stops: number }> = {
      T: { min: 0, stops: 0 },
      Q: { min: 0, stops: 0 },
      M: { min: 0, stops: 0 },
      C: { min: 0, stops: 0 },
      O: { min: 0, stops: 0 },
    };
    for (const r of filtered) {
      if (isPlannedMode(r.md)) continue;
      const cat = getModeCategory(r.md);
      if (!totals[cat]) continue;
      totals[cat].min += calcDurationMinutes(r.s, r.e);
      totals[cat].stops += 1;
    }
    const keys = viewDept === 'Autocut' ? ['T', 'C', 'O'] : ['T', 'Q', 'M', 'C', 'O'];
    const sum = keys.reduce((a, k) => a + totals[k].min, 0) || 1;
    const maxMin = Math.max(1, ...keys.map((k) => totals[k].min));
    return keys
      .map((k) => ({
        code: k,
        min: totals[k].min,
        stops: totals[k].stops,
        pct: ((totals[k].min / sum) * 100).toFixed(1),
        w: `${Math.round((totals[k].min / maxMin) * 100)}%`,
        color: CAT_COLOR[k],
        label: CAT_LABEL[k][lang],
      }))
      .sort((a, b) => b.min - a.min);
  }, [filtered, viewDept, lang]);

  const deptRows = useMemo(() => {
    const depts: Dept[] = ['CS', 'Stitching', 'Assembly', 'Stockfitting', 'Autocut'];
    const stats = depts.map((d) => {
      const sub = dateFiltered.filter((r) => r.dp === d && !isPlannedMode(r.md));
      const min = sub.reduce((a, r) => a + calcDurationMinutes(r.s, r.e), 0);
      return { dp: d, min, stops: sub.length };
    });
    const max = Math.max(1, ...stats.map((x) => x.min));
    return stats.map((x) => ({
      ...x,
      w: `${Math.round((x.min / max) * 100)}%`,
      color: DEPT_COLOR[x.dp],
      active: viewDept === x.dp,
    }));
  }, [dateFiltered, viewDept]);

  const periodText = useMemo(() => {
    if (!filtered.length) return t.common.noData;
    let mn = filtered[0].d;
    let mx = filtered[0].d;
    for (const r of filtered) {
      if (r.d && r.d < mn) mn = r.d;
      if (r.d && r.d > mx) mx = r.d;
    }
    return `${mn} — ${mx} · ${filtered.length.toLocaleString()} ${t.common.events}`;
  }, [filtered, t.common.events, t.common.noData]);

  const modeLabel = (code: string) => {
    const def = MODE_MAP.get(code);
    return def ? `${code} · ${def[lang]}` : code;
  };

  const toggleLine = (line: string) => {
    setSelectedLines((prev) => (prev.includes(line) ? prev.filter((x) => x !== line) : [...prev, line]));
  };

  const toggleWorkshop = (ws: 'A' | 'B') => {
    setSelectedWorkshop((prev) => (prev === ws ? null : ws));
    setSelectedLines([]);
  };

  const toggleAcType = (ac: (typeof AC_TYPES)[number]) => {
    setSelectedAcType((prev) => (prev === ac ? null : ac));
    setSelectedLines([]);
  };

  const toggleAllZone = (zone: 'CS' | 'C2B') => {
    setSelectedAllZone((prev) => {
      const next = prev === zone ? null : zone;
      if (next === 'C2B') setSelectedWorkshop('A');
      return next;
    });
    setSelectedLines([]);
  };

  const toggleSfGroup = (g: 'dan' | 'son') => {
    setSelectedSfGroup((prev) => (prev === g ? null : g));
    setSelectedLines([]);
  };

  const resetLineFilters = () => {
    setSelectedWorkshop('A');
    setSelectedSfGroup('dan');
    setSelectedAcType('ATOM');
    setSelectedAllZone(null);
    setCsExpanded(true);
    setSelectedLines([]);
  };

  const selectDept = (d: ViewDept) => {
    onChangeDept(d);
    resetLineFilters();
    setSelectedMode(null);
  };

  const hasActiveFilter =
    datePreset !== 'all' ||
    !!modelFilter ||
    (isC2bGroup && selectedWorkshop !== 'A') ||
    (viewDept === 'Stockfitting' && selectedSfGroup !== 'dan') ||
    (viewDept === 'Autocut' && selectedAcType !== 'ATOM') ||
    (viewDept === 'All' && selectedAllZone !== null) ||
    selectedLines.length > 0;
  const totalAlerts = (overdueCount > 0 ? 1 : 0) + (auditIssues.length > 0 ? 1 : 0) + (highDtDays > 0 ? 1 : 0);

  if (loading) {
    return (
      <div className="flex flex-wrap xl:flex-nowrap gap-5 items-start">
        <div className="flex-1 min-w-0 flex flex-col gap-5 w-full">
          <SkeletonBlock className="h-20" />
          <SkeletonBlock className="h-24" />
          <SkeletonBlock className="h-80" />
        </div>
        <SkeletonBlock className="h-96 w-full xl:w-[315px] xl:flex-[0_0_315px]" />
      </div>
    );
  }

  const isLineZone = viewDept !== 'Autocut';

  const deptBtnStyle = (d: ViewDept) => {
    const active = viewDept === d;
    return {
      borderColor: active ? DEPT_COLOR[d] : '#e4e4e7',
      backgroundColor: active ? DEPT_SOFT[d] : '#ffffff',
      color: active ? '#18181b' : '#3f3f46',
      boxShadow: active ? `0 4px 14px -4px ${DEPT_COLOR[d]}55` : 'none',
    };
  };

  return (
    <div className="flex flex-wrap xl:flex-nowrap gap-5 items-start">
      {/* Main Left Column */}
      <div className="flex-1 min-w-0 flex flex-col gap-5 w-full">
        {/* Title + SA2 Zone Selector (stacked vertically like reference) */}
        <div className="flex flex-col gap-3 px-1 pt-1">
          <div className="flex flex-col min-w-0 gap-0.5">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-[28px] font-semibold leading-tight text-[#18181b]">
                {t.nav.dashboard} · {t.depts[viewDept]}
              </h1>
              <span
                title="SA2 Downtime Management"
                className="inline-flex items-center h-6 px-2.5 rounded-full bg-white/75 text-[#52525b] text-xs font-semibold border border-black/[0.06] shrink-0"
              >
                v1.46.0
              </span>
            </div>
            <span className="text-[13px] text-[#52525b] tabular-nums truncate whitespace-nowrap" title={periodText}>
              {periodText}
            </span>
          </div>

          <div className="flex flex-col gap-3 items-start max-w-full">
            {/* Zone Line box */}
            <div
              className="flex flex-col gap-2 px-3 pt-2 pb-3 rounded-[20px] border-2 transition-colors max-w-full"
              style={{
                borderColor: isLineZone ? '#0f766e' : 'rgba(24,24,27,0.1)',
                backgroundColor: isLineZone ? 'rgba(255,255,255,0.72)' : 'rgba(255,255,255,0.45)',
              }}
            >
              <span className="text-xs text-[#52525b]">
                <b className="font-semibold text-[#18181b]">{t.dashboard.zoneLine}</b> · {t.dashboard.zoneLineSub}
              </span>
              <div className="flex gap-2 flex-wrap items-center">
                {(['CS'] as ViewDept[]).map((d) => (
                  <div
                    key={d}
                    className="flex items-center p-1 rounded-2xl border-2 bg-[#f0fdfa]/90"
                    style={{ borderColor: viewDept === d ? DEPT_COLOR[d] : 'transparent' }}
                  >
                    <button
                      type="button"
                      onClick={() => selectDept(d)}
                      style={deptBtnStyle(d)}
                      className="h-10 pl-1.5 pr-3.5 rounded-xl border-2 text-sm font-semibold whitespace-nowrap inline-flex items-center gap-2 cursor-pointer"
                    >
                      <span
                        className="min-w-[30px] h-7 px-1 rounded-lg flex items-center justify-center text-[11px] font-semibold text-white"
                        style={{ backgroundColor: DEPT_COLOR[d] }}
                      >
                        {DEPT_INI[d]}
                      </span>
                      {t.depts[d]}
                    </button>
                  </div>
                ))}

                {/* C2B tree container */}
                <div
                  className="flex items-center flex-wrap p-1 rounded-2xl border-2 bg-[#eef0fa]/90"
                  style={{ borderColor: isC2bGroup ? '#334155' : 'transparent' }}
                >
                  <button
                    type="button"
                    onClick={() => selectDept('C2B')}
                    style={deptBtnStyle('C2B')}
                    className="h-10 pl-1.5 pr-3.5 rounded-xl border-2 text-sm font-semibold whitespace-nowrap inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span
                      className="min-w-[30px] h-7 px-1 rounded-lg flex items-center justify-center text-[11px] font-semibold text-white"
                      style={{ backgroundColor: DEPT_COLOR.C2B }}
                    >
                      C2B
                    </span>
                    C2B
                  </button>
                  <svg
                    width="24"
                    height="32"
                    viewBox="0 0 34 36"
                    fill="none"
                    stroke="#334155"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="shrink-0 hidden sm:block"
                    aria-hidden="true"
                  >
                    <path d="M2 18h14" />
                    <path d="M16 8v20" />
                    <path d="M16 8h12" />
                    <path d="M16 28h12" />
                  </svg>
                  <div className="flex gap-1.5 flex-wrap items-center">
                    {(['Stitching', 'Assembly'] as ViewDept[]).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => selectDept(d)}
                        style={deptBtnStyle(d)}
                        className="h-10 pl-1.5 pr-3 rounded-xl border-2 text-sm font-semibold whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <span
                          className="min-w-[26px] h-7 px-1 rounded-lg flex items-center justify-center text-[11px] font-semibold text-white"
                          style={{ backgroundColor: DEPT_COLOR[d] }}
                        >
                          {DEPT_INI[d]}
                        </span>
                        {t.depts[d]}
                      </button>
                    ))}
                  </div>
                </div>

                {/* SF (Stockfitting) standalone parent tree: Dán (E1-E22) & Sơn (Paint1-Paint6) */}
                <div
                  className="flex items-center flex-wrap p-1 rounded-2xl border-2 bg-[#fdf2f4]/90"
                  style={{ borderColor: viewDept === 'Stockfitting' ? DEPT_COLOR.Stockfitting : 'transparent' }}
                >
                  <button
                    type="button"
                    onClick={() => selectDept('Stockfitting')}
                    style={deptBtnStyle('Stockfitting')}
                    className="h-10 pl-1.5 pr-3.5 rounded-xl border-2 text-sm font-semibold whitespace-nowrap inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span
                      className="min-w-[28px] h-7 px-1 rounded-lg flex items-center justify-center text-[11px] font-semibold text-white"
                      style={{ backgroundColor: DEPT_COLOR.Stockfitting }}
                    >
                      {DEPT_INI.Stockfitting}
                    </span>
                    {t.depts.Stockfitting}
                  </button>
                  <svg
                    width="24"
                    height="32"
                    viewBox="0 0 34 36"
                    fill="none"
                    stroke={DEPT_COLOR.Stockfitting}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="shrink-0 hidden sm:block"
                    aria-hidden="true"
                  >
                    <path d="M2 18h14" />
                    <path d="M16 8v20" />
                    <path d="M16 8h12" />
                    <path d="M16 28h12" />
                  </svg>
                  <div className="flex gap-1.5 flex-wrap items-center">
                    {([
                      { key: 'dan' as const, label: t.dashboard.sfDan, ini: 'DN', color: '#7c3aed' },
                      { key: 'son' as const, label: t.dashboard.sfSon, ini: 'SN', color: '#ea580c' },
                    ]).map((g) => {
                      const active = viewDept === 'Stockfitting' && selectedSfGroup === g.key;
                      return (
                        <button
                          key={g.key}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            onChangeDept('Stockfitting');
                            resetLineFilters();
                            setSelectedSfGroup(g.key);
                            setSelectedMode(null);
                          }}
                          className={`h-10 pl-1.5 pr-3 rounded-xl border-2 text-sm font-semibold whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer ${
                            active
                              ? 'border-[#ec6f8e] bg-[#fde7ed] text-[#18181b] shadow-[0_4px_14px_-4px_#ec6f8e55]'
                              : 'border-[#e4e4e7] bg-white text-[#3f3f46] hover:border-[#ec6f8e]/60'
                          }`}
                        >
                          <span
                            className="min-w-[30px] h-7 px-1 rounded-lg flex items-center justify-center text-[11px] font-semibold text-white"
                            style={{ backgroundColor: g.color }}
                          >
                            {g.ini}
                          </span>
                          {g.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Zone Autocut box with selectable machine images */}
            <div
              className="flex flex-col gap-2 px-3 pt-2 pb-3 rounded-[20px] border-2 text-left transition-colors max-w-full"
              style={{
                borderColor: viewDept === 'Autocut' ? '#0e7490' : 'rgba(24,24,27,0.1)',
                backgroundColor: viewDept === 'Autocut' ? '#ecfeff' : 'rgba(255,255,255,0.55)',
              }}
            >
              <button
                type="button"
                onClick={() => selectDept('Autocut')}
                className="text-xs text-[#52525b] text-left cursor-pointer hover:text-[#18181b] tabular-nums"
              >
                <b className="font-semibold text-[#18181b]">{t.dashboard.zoneAc}</b> ·{' '}
                {t.dashboard.zoneAcSub.replace('{n}', String(AC_MACHINES.length))}
              </button>
              <div className="flex gap-2 items-center flex-wrap">
                {AC_TYPES.map((k) => {
                  const active = viewDept === 'Autocut' && selectedAcType === k;
                  const count = AC_MACHINES.filter((m) => m.toUpperCase().startsWith(`${k}-`)).length;
                  return (
                    <button
                      key={k}
                      type="button"
                      title={k}
                      aria-pressed={active}
                      onClick={() => {
                        onChangeDept('Autocut');
                        resetLineFilters();
                        setSelectedAcType(k);
                        setSelectedMode(null);
                      }}
                      className={`inline-flex items-center gap-1.5 h-10 px-2.5 rounded-xl border-2 cursor-pointer transition-all ${
                        active
                          ? 'bg-white border-[#0e7490] shadow-[0_4px_14px_-4px_rgba(14,116,144,0.4)]'
                          : 'bg-white/90 border-black/[0.06] hover:border-[#0e7490]/60 hover:bg-white'
                      }`}
                    >
                      <span data-ac={k} className="w-8 h-8 inline-block shrink-0" aria-hidden="true" />
                      <span className={`text-xs font-semibold ${active ? 'text-[#0e7490]' : 'text-[#18181b]'}`}>
                        {k}
                      </span>
                      <span className="text-xs text-[#71717a] tabular-nums">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Dark Smoked Glass Sticky Filter Bar */}
        <div data-smoke="1" className="flex flex-col text-white">
          <div className="flex flex-wrap items-center gap-3 px-5 py-3.5">
            <div className="flex gap-0.5 p-1 rounded-xl bg-white/10" role="group" aria-label="Date presets">
              {([
                ['7', '7d'],
                ['14', '14d'],
                ['30', '30d'],
                ['all', lang === 'vi' ? 'Tất cả' : 'All'],
              ] as Array<[DatePreset, string]>).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setDatePreset(k)}
                  className={`h-8 px-3 rounded-[9px] text-xs font-semibold cursor-pointer ${
                    datePreset === k ? 'bg-white text-[#18181b]' : 'bg-transparent text-zinc-200 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {viewDept !== 'Autocut' && (
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-zinc-300">Model</span>
                <select
                  value={modelFilter}
                  onChange={(e) => setModelFilter(e.target.value)}
                  className="h-8 w-[160px] px-2.5 rounded-[9px] border border-white/20 bg-white text-[#18181b] text-xs font-medium"
                >
                  <option value="">All</option>
                  {modelOpts.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              tabIndex={hasActiveFilter ? 0 : -1}
              aria-hidden={!hasActiveFilter}
              onClick={() => {
                setDatePreset('all');
                setModelFilter('');
                resetLineFilters();
              }}
              className={`ml-auto h-8 px-3 rounded-[10px] bg-[#f0fdfa] text-[#0f766e] text-xs font-semibold cursor-pointer hover:bg-[#ccfbf1] shrink-0 whitespace-nowrap ${
                hasActiveFilter ? '' : 'invisible pointer-events-none'
              }`}
            >
              {t.dashboard.fReset}
            </button>
          </div>

          <div className="flex items-center gap-3 flex-wrap px-5 pt-3 pb-3.5 border-t border-white/10">
            <span className="text-[11px] font-semibold text-zinc-300 w-[52px] shrink-0 whitespace-nowrap">
              {viewDept === 'Autocut' ? t.common.machine : t.common.line}
            </span>

            {/* Left group/workshop pills (no "All" pill on any tab) */}
            {isC2bGroup && (
              <div className="flex items-center gap-1.5 shrink-0">
                {(['A', 'B'] as const).map((ws) => {
                  const active = selectedWorkshop === ws;
                  return (
                    <button
                      key={ws}
                      type="button"
                      aria-label={`${t.dashboard.workshop} ${ws}`}
                      aria-pressed={active}
                      onClick={() => toggleWorkshop(ws)}
                      className={`h-8 px-3.5 rounded-[10px] border text-xs font-semibold cursor-pointer tabular-nums ${
                        active
                          ? 'border-[#5eead4] bg-[#0f766e] text-white'
                          : 'border-white/20 bg-white/10 text-zinc-200 hover:bg-white/20'
                      }`}
                    >
                      {ws} ({C2B_WORKSHOPS[ws].length})
                    </button>
                  );
                })}
              </div>
            )}

            {viewDept === 'Stockfitting' && (
              <div className="flex items-center gap-1.5 shrink-0">
                {([
                  { key: 'dan' as const, label: t.dashboard.sfDan, count: SF_GROUPS.dan.length },
                  { key: 'son' as const, label: t.dashboard.sfSon, count: SF_GROUPS.son.length },
                ]).map((g) => {
                  const active = selectedSfGroup === g.key;
                  return (
                    <button
                      key={g.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleSfGroup(g.key)}
                      className={`h-8 px-3.5 rounded-[10px] border text-xs font-semibold cursor-pointer tabular-nums ${
                        active
                          ? 'border-[#f9a8d4] bg-[#be185d] text-white'
                          : 'border-white/20 bg-white/10 text-zinc-200 hover:bg-white/20'
                      }`}
                    >
                      {g.label} ({g.count})
                    </button>
                  );
                })}
              </div>
            )}

            {viewDept === 'CS' && (
              <button
                type="button"
                aria-pressed={csExpanded}
                onClick={() => {
                  setCsExpanded((v) => !v);
                  setSelectedLines([]);
                }}
                className={`h-8 px-3.5 rounded-[10px] border text-xs font-semibold cursor-pointer tabular-nums shrink-0 ${
                  csExpanded
                    ? 'border-[#5eead4] bg-[#0f766e] text-white'
                    : 'border-white/20 bg-white/10 text-zinc-200 hover:bg-white/20'
                }`}
              >
                F ({CS_LINES.length})
              </button>
            )}

            {viewDept === 'Autocut' && (
              <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                {acGroups.map((g) => {
                  const active = selectedAcType === g.key;
                  return (
                    <button
                      key={g.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleAcType(g.key)}
                      className={`h-8 px-3 rounded-[10px] border text-xs font-semibold cursor-pointer tabular-nums ${
                        active
                          ? 'border-[#5eead4] bg-[#0e7490] text-white'
                          : 'border-white/20 bg-white/10 text-zinc-200 hover:bg-white/20'
                      }`}
                    >
                      {g.key} ({g.items.length})
                    </button>
                  );
                })}
              </div>
            )}

            {viewDept === 'All' && (
              <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                {(['CS', 'C2B'] as const).map((zone) => {
                  const active = selectedAllZone === zone;
                  return (
                    <button
                      key={zone}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleAllZone(zone)}
                      className={`h-8 px-3.5 rounded-[10px] border text-xs font-semibold cursor-pointer ${
                        active
                          ? 'border-[#5eead4] bg-[#0f766e] text-white'
                          : 'border-white/20 bg-white/10 text-zinc-200 hover:bg-white/20'
                      }`}
                    >
                      {zone === 'CS' ? `${t.depts.CS} (${CS_LINES.length})` : `C2B (${C2B_LINES.length})`}
                    </button>
                  );
                })}
                {selectedAllZone === 'C2B' && (
                  <>
                    <span className="w-px h-5 bg-white/20 mx-0.5" aria-hidden="true" />
                    {(['A', 'B'] as const).map((ws) => {
                      const active = selectedWorkshop === ws;
                      return (
                        <button
                          key={ws}
                          type="button"
                          aria-label={`${t.dashboard.workshop} ${ws}`}
                          aria-pressed={active}
                          onClick={() => toggleWorkshop(ws)}
                          className={`h-8 px-3 rounded-[10px] border text-xs font-semibold cursor-pointer tabular-nums ${
                            active
                              ? 'border-[#5eead4] bg-[#0f766e] text-white'
                              : 'border-white/20 bg-white/10 text-zinc-200 hover:bg-white/20'
                          }`}
                        >
                          {ws} ({C2B_WORKSHOPS[ws].length})
                        </button>
                      );
                    })}
                  </>
                )}
              </div>
            )}

            {((isC2bGroup && selectedWorkshop) ||
              (viewDept === 'Stockfitting' && selectedSfGroup) ||
              (viewDept === 'CS' && csExpanded) ||
              (viewDept === 'Autocut' && selectedAcType) ||
              (viewDept === 'All' && (selectedAllZone === 'CS' || (selectedAllZone === 'C2B' && selectedWorkshop)))) && (
              <span className="w-px h-5 bg-white/20" aria-hidden="true" />
            )}

            {viewDept === 'Stockfitting' && selectedSfGroup && (
              <div className="flex gap-1.5 flex-wrap flex-1 min-w-0">
                {SF_GROUPS[selectedSfGroup].map((line) => {
                  const active = selectedLines.includes(line);
                  return (
                    <button
                      key={line}
                      type="button"
                      onClick={() => toggleLine(line)}
                      className={`h-8 min-w-[42px] px-2.5 rounded-[10px] border text-xs font-semibold tabular-nums text-center cursor-pointer ${
                        active
                          ? 'border-[#f9a8d4] bg-[#be185d] text-white'
                          : 'border-white/15 bg-white/5 text-zinc-200 hover:bg-white/15'
                      }`}
                    >
                      {line}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Right expanded line / machine pills */}
            {isC2bGroup && selectedWorkshop && (
              <div className="flex gap-1.5 flex-wrap flex-1 min-w-0">
                {C2B_WORKSHOPS[selectedWorkshop].map((line) => {
                  const active = selectedLines.includes(line);
                  return (
                    <button
                      key={line}
                      type="button"
                      onClick={() => toggleLine(line)}
                      className={`h-8 min-w-[42px] px-2.5 rounded-[10px] border text-xs font-semibold tabular-nums text-center cursor-pointer ${
                        active
                          ? 'border-[#5eead4] bg-[#0f766e] text-white'
                          : 'border-white/15 bg-white/5 text-zinc-200 hover:bg-white/15'
                      }`}
                    >
                      {line}
                    </button>
                  );
                })}
              </div>
            )}

            {viewDept === 'CS' && csExpanded && (
              <div className="flex gap-1.5 flex-wrap flex-1 min-w-0">
                {CS_LINES.map((line) => {
                  const active = selectedLines.includes(line);
                  return (
                    <button
                      key={line}
                      type="button"
                      onClick={() => toggleLine(line)}
                      className={`h-8 min-w-[42px] px-2.5 rounded-[10px] border text-xs font-semibold tabular-nums text-center cursor-pointer ${
                        active
                          ? 'border-[#5eead4] bg-[#0f766e] text-white'
                          : 'border-white/15 bg-white/5 text-zinc-200 hover:bg-white/15'
                      }`}
                    >
                      {line}
                    </button>
                  );
                })}
              </div>
            )}

            {viewDept === 'Autocut' && selectedAcType && (
              <div className="flex gap-1.5 flex-wrap flex-1 min-w-0">
                {(acGroups.find((g) => g.key === selectedAcType)?.items ?? []).map((m) => {
                  const active = selectedLines.includes(m);
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => toggleLine(m)}
                      className={`h-8 min-w-[42px] px-2.5 rounded-[10px] border text-xs font-semibold tabular-nums text-center cursor-pointer ${
                        active
                          ? 'border-[#5eead4] bg-[#0e7490] text-white'
                          : 'border-white/15 bg-white/5 text-zinc-200 hover:bg-white/15'
                      }`}
                    >
                      {m.replace(`${selectedAcType}-`, '')}
                    </button>
                  );
                })}
              </div>
            )}

            {viewDept === 'All' && selectedAllZone === 'CS' && (
              <div className="flex gap-1.5 flex-wrap flex-1 min-w-0">
                {CS_LINES.map((line) => {
                  const active = selectedLines.includes(line);
                  return (
                    <button
                      key={line}
                      type="button"
                      onClick={() => toggleLine(line)}
                      className={`h-8 min-w-[42px] px-2.5 rounded-[10px] border text-xs font-semibold tabular-nums text-center cursor-pointer ${
                        active
                          ? 'border-[#5eead4] bg-[#0f766e] text-white'
                          : 'border-white/15 bg-white/5 text-zinc-200 hover:bg-white/15'
                      }`}
                    >
                      {line}
                    </button>
                  );
                })}
              </div>
            )}

            {viewDept === 'All' && selectedAllZone === 'C2B' && selectedWorkshop && (
              <div className="flex gap-1.5 flex-wrap flex-1 min-w-0">
                {C2B_WORKSHOPS[selectedWorkshop].map((line) => {
                  const active = selectedLines.includes(line);
                  return (
                    <button
                      key={line}
                      type="button"
                      onClick={() => toggleLine(line)}
                      className={`h-8 min-w-[42px] px-2.5 rounded-[10px] border text-xs font-semibold tabular-nums text-center cursor-pointer ${
                        active
                          ? 'border-[#5eead4] bg-[#0f766e] text-white'
                          : 'border-white/15 bg-white/5 text-zinc-200 hover:bg-white/15'
                      }`}
                    >
                      {line}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* All (excl. AC) -> CS & C2B breakdown */}
        {viewDept === 'All' && (
          <Card className="p-5">
            <p className="text-xs font-semibold text-[#52525b] mb-3">
              {t.depts.All} ({t.depts.CS} · C2B)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {allZoneStats.map((z) => (
                <button
                  key={z.key}
                  type="button"
                  onClick={() => selectDept(z.dept)}
                  className="flex items-center justify-between p-4 rounded-2xl border border-black/[0.06] bg-white/70 hover:bg-white hover:border-[#0f766e] text-left cursor-pointer"
                >
                  <div className="min-w-0 flex-1 pr-2">
                    <p className="text-sm font-semibold text-[#18181b] truncate">{z.label}</p>
                    <p className="text-xs text-[#71717a] tabular-nums truncate">
                      {z.sub} · {z.events} {t.common.events}
                    </p>
                  </div>
                  <div className="text-right shrink-0 min-w-[68px]">
                    <p className="text-lg font-bold text-[#18181b] tabular-nums">{z.minutes.toLocaleString()}</p>
                    <p className="text-xs text-[#71717a]">{t.common.minutes}</p>
                  </div>
                </button>
              ))}
            </div>
          </Card>
        )}

        {/* C2B Flow Breakdown */}
        {viewDept === 'C2B' && (
          <Card className="p-5">
            <p
              className="text-xs font-semibold text-[#52525b] mb-3 truncate whitespace-nowrap"
              title={`${t.dashboard.c2bBreakdown}${
                selectedLines.length > 0
                  ? ` — ${selectedLines.join(', ')}`
                  : selectedWorkshop
                    ? ` — ${t.dashboard.workshop} ${selectedWorkshop}`
                    : ''
              }`}
            >
              {t.dashboard.c2bBreakdown}
              {selectedLines.length > 0
                ? ` — ${selectedLines.join(', ')}`
                : selectedWorkshop
                  ? ` — ${t.dashboard.workshop} ${selectedWorkshop}`
                  : ''}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {c2bParts.map((part) => (
                <button
                  key={part.dept}
                  type="button"
                  onClick={() => {
                    onChangeDept(part.dept);
                    setSelectedMode(null);
                  }}
                  className="flex items-center justify-between gap-2 p-3.5 rounded-2xl border border-black/[0.06] bg-white/70 hover:bg-white hover:border-[#0f766e] text-left cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#18181b] truncate">
                      <span className="inline-flex items-center h-5 px-1.5 mr-1.5 rounded bg-black/[0.06] text-[10px] font-bold text-[#3f3f46]">
                        {part.dept === 'Stitching' ? 'STT' : 'ASS'}
                      </span>
                      {t.depts[part.dept]}
                    </p>
                    <p className="text-xs text-[#71717a] tabular-nums mt-0.5 truncate">
                      {part.events} {t.common.events}
                    </p>
                  </div>
                  <div className="text-right shrink-0 min-w-[60px]">
                    <p className="text-lg font-bold text-[#18181b] tabular-nums">{part.minutes.toLocaleString()}</p>
                    <p className="text-xs text-[#71717a]">{t.common.minutes}</p>
                  </div>
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 pt-3 border-t border-black/[0.06]">
              {c2bWorkshopStats.map((ws) => (
                <button
                  key={ws.key}
                  type="button"
                  onClick={() => toggleWorkshop(ws.key)}
                  className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl border text-left cursor-pointer ${
                    ws.active
                      ? 'border-[#0f766e] bg-[#f0fdfa]'
                      : 'border-black/[0.06] bg-white/70 hover:bg-white hover:border-[#0f766e]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#18181b] truncate">
                      {ws.label} ({ws.lines.length})
                    </p>
                    <p className="text-xs text-[#71717a] tabular-nums truncate">
                      {ws.lines[0]}–{ws.lines[ws.lines.length - 1]} · {ws.events} {t.common.events}
                    </p>
                  </div>
                  <div className="text-right shrink-0 min-w-[60px]">
                    <p className="text-base font-bold text-[#18181b] tabular-nums">{ws.minutes.toLocaleString()}</p>
                    <p className="text-xs text-[#71717a]">{t.common.minutes}</p>
                  </div>
                </button>
              ))}
            </div>
          </Card>
        )}

        {/* SF (Stockfitting) Breakdown: Dán (E1-E22) & Sơn (Paint1-Paint6) */}
        {viewDept === 'Stockfitting' && (
          <Card className="p-5">
            <p className="text-xs font-semibold text-[#52525b] mb-3 truncate whitespace-nowrap">
              {t.dashboard.sfBreakdown}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {sfGroupStats.map((g) => (
                <button
                  key={g.key}
                  type="button"
                  onClick={() => toggleSfGroup(g.key)}
                  className={`flex items-center justify-between gap-2 px-3.5 py-3 rounded-2xl border text-left cursor-pointer ${
                    g.active
                      ? 'border-[#ec6f8e] bg-[#fde7ed]'
                      : 'border-black/[0.06] bg-white/70 hover:bg-white hover:border-[#ec6f8e]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#18181b] truncate">
                      {g.label} ({g.lines.length})
                    </p>
                    <p className="text-xs text-[#71717a] tabular-nums truncate">
                      {g.lines[0]}–{g.lines[g.lines.length - 1]} · {g.events} {t.common.events}
                    </p>
                  </div>
                  <div className="text-right shrink-0 min-w-[60px]">
                    <p className="text-base font-bold text-[#18181b] tabular-nums">{g.minutes.toLocaleString()}</p>
                    <p className="text-xs text-[#71717a]">{t.common.minutes}</p>
                  </div>
                </button>
              ))}
            </div>
          </Card>
        )}

        {/* Autocut OEE Snapshot */}
        {viewDept === 'Autocut' && (
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-base font-semibold text-[#18181b]">{t.autocut.title}</h2>
              <Link
                to="/autocut"
                className="inline-flex items-center h-8 px-3 rounded-xl bg-[#18181b] text-white text-xs font-semibold no-underline hover:bg-[#27272a]"
              >
                {t.nav.autocut}
              </Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {computeAutocutStats(filtered)
                .slice(0, 8)
                .map((m) => (
                  <div key={m.machine} className="rounded-2xl bg-black/[0.04] p-3">
                    <p className="text-xs font-semibold text-[#52525b]">{m.machine}</p>
                    <p className="text-xl font-semibold tabular-nums text-[#18181b]">{m.oee}%</p>
                    <p className="text-xs text-[#71717a] tabular-nums">
                      {m.pairsLost} {t.common.pairs}
                    </p>
                  </div>
                ))}
            </div>
          </Card>
        )}

        {/* Trend Chart */}
        <Card className="p-5" id="sec-trend">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4 pb-3 border-b border-black/[0.06]">
            <div>
              <h2 className="text-lg font-semibold text-[#18181b]">{t.dashboard.trendTitle}</h2>
              <p className="text-xs text-[#71717a]">{t.dashboard.trendSub}</p>
            </div>
            <div className="flex items-center gap-3 text-xs text-[#52525b] tabular-nums flex-wrap">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#0f766e]" aria-hidden="true" />
                {t.dashboard.unplannedTag}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#f5a524]" aria-hidden="true" />
                {t.dashboard.plannedTag}
              </span>
              <span className="font-semibold text-rose-700">
                {t.dashboard.targetLabel}: {targetDt}
              </span>
              {trend[0] && (
                <span className="font-semibold text-[#334155]">
                  {t.dashboard.uclLabel}: {trend[0].ucl}
                </span>
              )}
            </div>
          </div>
          {trend.length === 0 ? (
            <p className="text-sm text-[#71717a] py-12 text-center">{t.common.noData}</p>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={trend} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(24,24,27,0.08)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#71717a' }} tickFormatter={(v) => String(v).slice(5)} />
                  <YAxis tick={{ fontSize: 11, fill: '#71717a' }} width={42} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      borderColor: '#e4e4e7',
                      backgroundColor: 'rgba(255,255,255,0.96)',
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="unplannedMin" stackId="a" name={t.dashboard.unplannedTag} fill="#0f766e" />
                  <Bar dataKey="plannedMin" stackId="a" name={t.dashboard.plannedTag} fill="#f5a524" radius={[4, 4, 0, 0]} />
                  <ReferenceLine y={targetDt} stroke="#e11d48" strokeDasharray="4 4" strokeWidth={1.5} />
                  <Line type="monotone" dataKey="ucl" name={t.dashboard.uclLabel} stroke="#334155" strokeWidth={1.5} strokeDasharray="6 3" dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        {/* Pareto + Process Drilldown */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4" id="sec-cause">
          <Card className="p-5 lg:col-span-2">
            <div className="mb-4 pb-3 border-b border-black/[0.06]">
              <h2 className="text-lg font-semibold text-[#18181b]">{t.dashboard.paretoTitle}</h2>
              <p className="text-xs text-[#71717a]">{t.dashboard.paretoSub}</p>
            </div>
            {pareto.length === 0 ? (
              <p className="text-sm text-[#71717a] py-12 text-center">{t.common.noData}</p>
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={pareto.slice(0, 12)} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(24,24,27,0.08)" />
                    <XAxis dataKey="code" tick={{ fontSize: 11, fill: '#71717a' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#71717a' }} width={42} />
                    <Tooltip
                      formatter={(val: number) => [`${val} ${t.common.minutes}`, t.common.duration]}
                      labelFormatter={(code) => modeLabel(String(code))}
                      contentStyle={{ borderRadius: 12, borderColor: '#e4e4e7', fontSize: 12 }}
                    />
                    <Bar
                      dataKey="minutes"
                      radius={[5, 5, 0, 0]}
                      onClick={(entry) => {
                        if (entry?.code) setSelectedMode(String(entry.code));
                      }}
                      className="cursor-pointer"
                    >
                      {pareto.slice(0, 12).map((item) => (
                        <Cell
                          key={item.code}
                          fill={activePareto?.code === item.code ? '#0f766e' : '#94a3b8'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          <Card className="p-5">
            {activePareto ? (
              <>
                <div className="pb-3 border-b border-black/[0.06]">
                  <h3 className="text-base font-semibold text-[#18181b]">{modeLabel(activePareto.code)}</h3>
                  <p className="text-xs text-[#71717a] mt-0.5 tabular-nums">
                    {activePareto.minutes} {t.common.minutes} · {activePareto.events} {t.common.events} · {activePareto.sharePct}%
                  </p>
                </div>
                <ul className="mt-3 space-y-2 max-h-60 overflow-y-auto pr-1">
                  {activePareto.topProcesses.map((proc) => (
                    <li
                      key={proc.process}
                      className="flex items-center justify-between gap-2 text-sm border-b border-black/[0.05] pb-1.5"
                    >
                      <span className="text-[#3f3f46] min-w-0 flex-1 truncate" title={proc.process}>
                        {proc.process}
                      </span>
                      <span className="font-semibold text-[#18181b] tabular-nums shrink-0 min-w-[56px] text-right">
                        {proc.minutes} {t.common.minutes}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="text-sm text-[#71717a] py-8">{t.common.noData}</p>
            )}
          </Card>
        </div>

        {/* Top 10 Machines */}
        <Card className="p-5" id="sec-line">
          <div className="mb-4 pb-3 border-b border-black/[0.06]">
            <h2 className="text-lg font-semibold text-[#18181b]">{t.dashboard.topMachinesTitle}</h2>
            <p className="text-xs text-[#71717a]">{t.dashboard.topMachinesSub}</p>
          </div>
          {topMachines.length === 0 ? (
            <p className="text-sm text-[#71717a] py-8 text-center">{t.common.noData}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] table-fixed text-sm">
                <colgroup>
                  <col className="w-10" />
                  <col className="w-28" />
                  <col className="w-24" />
                  <col className="w-20" />
                  <col />
                </colgroup>
                <thead>
                  <tr className="border-b border-black/[0.08] text-left text-xs font-semibold text-[#71717a]">
                    <th className="py-2 pr-3">#</th>
                    <th className="py-2 pr-3">{t.common.machine}</th>
                    <th className="py-2 pr-3 text-right">{t.common.duration}</th>
                    <th className="py-2 pr-3 text-right">{t.common.events}</th>
                    <th className="py-2">{t.common.mode}</th>
                  </tr>
                </thead>
                <tbody>
                  {topMachines.map((row, idx) => (
                    <tr key={row.machine} className="border-b border-black/[0.05] last:border-0">
                      <td className="py-2.5 pr-3 text-[#71717a] tabular-nums">{idx + 1}</td>
                      <td className="py-2.5 pr-3 font-semibold text-[#18181b] truncate" title={row.machine}>{row.machine}</td>
                      <td className="py-2.5 pr-3 text-right font-semibold tabular-nums text-[#18181b]">
                        {row.minutes} {t.common.minutes}
                      </td>
                      <td className="py-2.5 pr-3 text-right tabular-nums text-[#52525b]">{row.events}</td>
                      <td className="py-2.5">
                        <div className="flex flex-wrap gap-1">
                          {row.modes.slice(0, 4).map((m) => (
                            <span
                              key={m.code}
                              className="inline-flex items-center rounded-lg bg-black/[0.05] px-2 py-0.5 text-xs font-medium text-[#3f3f46] tabular-nums"
                            >
                              {m.code}: {m.minutes}m
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      {/* SA2 Right Sticky Sidebar */}
      <aside
        data-glass-card="1"
        className="w-full xl:w-[315px] xl:flex-[0_0_315px] xl:sticky xl:top-[84px] xl:max-h-[calc(100vh-100px)] xl:overflow-y-auto p-5 flex flex-col gap-5"
      >
        {/* Alerts Card */}
        <div className="p-3.5 rounded-2xl bg-[#f0fdf4] border border-[#bbf7d0] flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[#14532d]">
              {lang === 'vi' ? 'Cảnh báo' : lang === 'ko' ? '알림' : 'Alerts'}
            </span>
            <span
              data-alarm={totalAlerts > 0 ? '1' : undefined}
              className="inline-flex items-center justify-center min-w-[28px] h-6 px-2 rounded-full text-xs font-bold tabular-nums shrink-0"
            >
              {totalAlerts}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setAlertsOpen((v) => !v)}
            className="w-full flex items-center justify-between text-xs font-semibold text-[#15803d] hover:text-[#14532d] cursor-pointer"
          >
            <span>{totalAlerts > 0 ? t.dashboard.actionCardTitle : t.dashboard.noOverdue}</span>
            {alertsOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {alertsOpen && (
            <div className="flex flex-col gap-2 pt-1 text-xs">
              <Link
                to="/projects"
                className="flex items-center justify-between p-2 rounded-xl bg-white/80 text-[#18181b] no-underline hover:bg-white"
              >
                <span className="inline-flex items-center gap-1.5">
                  {overdueCount > 0 ? (
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  )}
                  {t.dashboard.overdueActions}
                </span>
                <b className="tabular-nums shrink-0 min-w-[32px] text-right">{overdueCount}</b>
              </Link>
              <Link
                to="/records?tab=audit"
                className="flex items-center justify-between p-2 rounded-xl bg-white/80 text-[#18181b] no-underline hover:bg-white"
              >
                <span className="inline-flex items-center gap-1.5">
                  <ClipboardList className="w-3.5 h-3.5 text-amber-600" />
                  {t.dashboard.auditIssues}
                </span>
                <b className="tabular-nums shrink-0 min-w-[32px] text-right">{auditIssues.length}</b>
              </Link>
              <div className="flex items-center justify-between p-2 rounded-xl bg-white/80 text-[#18181b]">
                <span className="inline-flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-rose-600" />
                  {t.dashboard.highDtDays}
                </span>
                <b className="tabular-nums shrink-0 min-w-[32px] text-right">{highDtDays}</b>
              </div>
            </div>
          )}
        </div>

        {/* Conic-gradient DT Rate Donut Ring */}
        <div className="flex flex-col gap-4">
          <span className="text-base font-semibold text-[#18181b]">{t.dashboard.kRate}</span>
          <div className="flex justify-center py-1">
            <div
              className="w-[184px] h-[184px] rounded-full flex items-center justify-center shadow-[0_14px_34px_rgba(15,118,110,0.16)]"
              style={{ background: ringBg }}
            >
              <div className="w-[150px] h-[150px] rounded-full bg-white shadow-[inset_0_0_0_12px_#f4f4f5] flex flex-col items-center justify-center gap-0.5">
                <span className="text-[32px] font-semibold leading-none tabular-nums text-[#18181b] min-w-[4ch] text-center">
                  {dtRatePct.toFixed(1)}%
                </span>
                <span className="text-[11px] text-[#71717a]">downtime</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-black/[0.04] rounded-[14px] px-3.5 py-2.5 flex flex-col gap-0.5">
              <span className="text-[11px] font-medium text-[#71717a]">{t.dashboard.totalDt}</span>
              <span className="text-base font-semibold tabular-nums text-[#18181b]">
                {kpi.unplannedMin.toLocaleString()}′
              </span>
            </div>
            <div className="bg-black/[0.04] rounded-[14px] px-3.5 py-2.5 flex flex-col gap-0.5">
              <span className="text-[11px] font-medium text-[#71717a]">{t.dashboard.kStops}</span>
              <span className="text-base font-semibold tabular-nums text-[#18181b]">
                {kpi.eventCount.toLocaleString()}
              </span>
            </div>
          </div>
          <span className="text-[11px] text-[#71717a] text-center tabular-nums">
            {t.dashboard.targetLabel}: {targetDt} {t.common.minutes}/d · {t.dashboard.plannedDt}: {kpi.plannedMin.toLocaleString()}′
          </span>
        </div>

        {/* Category breakdown bars */}
        <div className="flex flex-col gap-2.5">
          <span className="text-[18px] font-semibold text-[#18181b]">
            {lang === 'vi' ? 'Downtime theo nhóm lỗi' : lang === 'ko' ? '오류 그룹별 DT' : 'Downtime by group'}
          </span>
          {catCells.map((c) => (
            <div
              key={c.code}
              className="w-full rounded-[14px] px-3.5 py-2.5 bg-white/85 border border-black/[0.06] flex flex-col gap-1.5"
            >
              <div className="flex justify-between items-baseline gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#18181b] min-w-0 truncate">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                  <span className="truncate">{c.code} · {c.label}</span>
                </span>
                <span className="text-sm font-semibold tabular-nums text-[#18181b] shrink-0 min-w-[48px] text-right">{c.pct}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-black/[0.06] overflow-hidden">
                <div className="h-full rounded-full" style={{ width: c.w, backgroundColor: c.color }} />
              </div>
              <div className="flex justify-between text-[11px] text-[#71717a] tabular-nums">
                <span>{c.stops.toLocaleString()} {t.common.events}</span>
                <span>{c.min.toLocaleString()}′</span>
              </div>
            </div>
          ))}
        </div>

        {/* Department breakdown */}
        <div className="flex flex-col gap-2.5">
          <span className="text-[18px] font-semibold text-[#18181b]">
            {lang === 'vi' ? 'Downtime theo bộ phận' : lang === 'ko' ? '부서별 DT' : 'Downtime by dept'}
          </span>
          {deptRows.map((d) => (
            <button
              key={d.dp}
              type="button"
              onClick={() => selectDept(d.dp)}
              className="flex flex-col gap-2 p-3 rounded-[14px] border-2 bg-white/85 text-left cursor-pointer"
              style={{ borderColor: d.active ? d.color : 'rgba(24,24,27,0.06)' }}
            >
              <div className="flex justify-between items-center gap-2 w-full">
                <span className="flex items-center gap-2 font-semibold text-[13px] text-[#18181b] min-w-0 truncate">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                  <span className="truncate">{t.depts[d.dp]}</span>
                </span>
                <span className="text-xs font-semibold tabular-nums text-[#3f3f46] shrink-0 min-w-[52px] text-right">{d.min.toLocaleString()}′</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-black/[0.06] overflow-hidden">
                <div className="h-full rounded-full" style={{ width: d.w, backgroundColor: d.color }} />
              </div>
              <span className="text-[11px] text-[#71717a] tabular-nums">
                {d.stops} {t.common.events}
              </span>
            </button>
          ))}
        </div>
      </aside>
    </div>
  );
}
