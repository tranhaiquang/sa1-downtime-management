import { C2B_DEPTS, OEE_THRESHOLDS, isPlannedMode } from './constants';
import { calcDurationMinutes } from './duration';
import type { DailyOutputPoint, Dept, DowntimeRecord, MetricRow, ViewDept } from './types';

type Row = DowntimeRecord | MetricRow;
const minutesOf = (r: Row) => 'minutes' in r ? r.minutes : calcDurationMinutes(r.s, r.e);
const eventsOf = (r: Row) => 'events' in r ? r.events : 1;

export function filterByViewDept<T extends Row>(records: T[], viewDept: ViewDept): T[] {
  const active = records.filter((r) => !r.deletedAt);
  if (viewDept === 'All') return active.filter((r) => r.dp !== 'Autocut');
  if (viewDept === 'C2B') return active.filter((r) => C2B_DEPTS.includes(r.dp));
  return active.filter((r) => r.dp === viewDept);
}

export interface KpiSummary {
  totalMin: number;
  plannedMin: number;
  unplannedMin: number;
  eventCount: number;
  avgMin: number;
  affectedLines: number;
  plannedSharePct: number;
}

export function computeKpis(records: Row[]): KpiSummary {
  let eventCount = 0;
  let plannedMin = 0;
  let unplannedMin = 0;
  const lines = new Set<string>();
  for (const r of records) {
    const mins = minutesOf(r);
    eventCount += eventsOf(r);
    if (isPlannedMode(r.md)) plannedMin += mins;
    else unplannedMin += mins;
    if (r.l) lines.add(`${r.dp}:${r.l}`);
  }
  const totalMin = plannedMin + unplannedMin;
  return {
    totalMin,
    plannedMin,
    unplannedMin,
    eventCount,
    avgMin: eventCount ? totalMin / eventCount : 0,
    affectedLines: lines.size,
    plannedSharePct: totalMin ? (plannedMin / totalMin) * 100 : 0,
  };
}

export interface TrendPoint {
  date: string;
  totalMin: number;
  unplannedMin: number;
  plannedMin: number;
  events: number;
  ucl: number;
  target: number;
}

export function computeTrendWithUcl(records: Row[], target = 60, customUcl?: number): TrendPoint[] {
  const byDate = new Map<string, { total: number; unplanned: number; planned: number; events: number }>();
  for (const r of records) {
    if (!r.d) continue;
    const mins = minutesOf(r);
    const cur = byDate.get(r.d) ?? { total: 0, unplanned: 0, planned: 0, events: 0 };
    cur.total += mins;
    cur.events += eventsOf(r);
    if (isPlannedMode(r.md)) cur.planned += mins;
    else cur.unplanned += mins;
    byDate.set(r.d, cur);
  }
  const sorted = [...byDate.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  const vals = sorted.map(([, v]) => v.unplanned);
  const mean = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  const variance = vals.length > 1 ? vals.reduce((a, v) => a + (v - mean) ** 2, 0) / vals.length : 0;
  const suggestedUcl = Math.round((mean + 3 * Math.sqrt(variance)) * 10) / 10;
  const ucl = customUcl && customUcl > 0 ? customUcl : suggestedUcl;

  return sorted.map(([date, v]) => ({
    date,
    totalMin: v.total,
    unplannedMin: v.unplanned,
    plannedMin: v.planned,
    events: v.events,
    ucl,
    target,
  }));
}

export interface ParetoItem {
  code: string;
  minutes: number;
  events: number;
  sharePct: number;
  cumPct: number;
  topProcesses: Array<{ process: string; minutes: number; events: number }>;
}

export function computeModePareto(records: Row[]): ParetoItem[] {
  const map = new Map<string, { minutes: number; events: number; procs: Map<string, { minutes: number; events: number }> }>();
  let total = 0;
  for (const r of records) {
    const code = (r.md || 'O5').trim().toUpperCase();
    const mins = minutesOf(r);
    total += mins;
    let bucket = map.get(code);
    if (!bucket) {
      bucket = { minutes: 0, events: 0, procs: new Map() };
      map.set(code, bucket);
    }
    bucket.minutes += mins;
    bucket.events += eventsOf(r);
    const pName = r.p?.trim() || 'Unspecified';
    const pCur = bucket.procs.get(pName) ?? { minutes: 0, events: 0 };
    pCur.minutes += mins;
    pCur.events += eventsOf(r);
    bucket.procs.set(pName, pCur);
  }

  let running = 0;
  return [...map.entries()]
    .sort((a, b) => b[1].minutes - a[1].minutes)
    .map(([code, v]) => {
      const sharePct = total ? (v.minutes / total) * 100 : 0;
      running += sharePct;
      const topProcesses = [...v.procs.entries()]
        .sort((a, b) => b[1].minutes - a[1].minutes)
        .slice(0, 10)
        .map(([process, pv]) => ({ process, minutes: pv.minutes, events: pv.events }));
      return {
        code,
        minutes: v.minutes,
        events: v.events,
        sharePct: Math.round(sharePct * 10) / 10,
        cumPct: Math.min(100, Math.round(running * 10) / 10),
        topProcesses,
      };
    });
}

export interface TopMachineItem {
  machine: string;
  minutes: number;
  events: number;
  modes: Array<{ code: string; minutes: number }>;
}

export function computeTopMachines(records: Row[], limit = 10): TopMachineItem[] {
  const map = new Map<string, { minutes: number; events: number; modes: Map<string, number> }>();
  for (const r of records) {
    const key = r.m?.trim() || r.l?.trim() || 'Unknown';
    const mins = minutesOf(r);
    let b = map.get(key);
    if (!b) {
      b = { minutes: 0, events: 0, modes: new Map() };
      map.set(key, b);
    }
    b.minutes += mins;
    b.events += eventsOf(r);
    const mc = (r.md || 'O5').trim().toUpperCase();
    b.modes.set(mc, (b.modes.get(mc) ?? 0) + mins);
  }
  return [...map.entries()]
    .sort((a, b) => b[1].minutes - a[1].minutes)
    .slice(0, limit)
    .map(([machine, v]) => ({
      machine,
      minutes: v.minutes,
      events: v.events,
      modes: [...v.modes.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([code, minutes]) => ({ code, minutes })),
    }));
}

export interface RegressionResult {
  n: number;
  slope: number;      // b
  intercept: number;  // a
  r: number;          // Pearson correlation
  significant: boolean; // b < 0 && n >= 3
  lostPairs: number;
}

/** Linear regression DT rate (x) vs % plan achievement (y); lostOf = -b * dtRate * adjDailyTarget when b < 0 and n >= 3. */
export function computeCorrelation(
  points: Array<{ x: number; y: number }>,
  avgDtRate: number,
  adjDailyTarget: number
): RegressionResult {
  const n = points.length;
  if (n < 2) {
    return { n, slope: 0, intercept: 0, r: 0, significant: false, lostPairs: 0 };
  }
  const meanX = points.reduce((a, p) => a + p.x, 0) / n;
  const meanY = points.reduce((a, p) => a + p.y, 0) / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (const p of points) {
    const dx = p.x - meanX;
    const dy = p.y - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const slope = denX > 0 ? num / denX : 0;
  const intercept = meanY - slope * meanX;
  const r = denX > 0 && denY > 0 ? num / Math.sqrt(denX * denY) : 0;
  const significant = slope < 0 && n >= 3;
  const lostPairs = significant ? Math.max(0, Math.round(-slope * avgDtRate * adjDailyTarget)) : 0;
  return { n, slope, intercept, r, significant, lostPairs };
}

export interface AutocutMachineStat {
  machine: string;
  totalMin: number;
  plannedMin: number;
  unplannedMin: number;
  availability: number;
  performance: number;
  quality: number;
  oee: number;
  status: 'good' | 'warn' | 'bad';
  pairsLost: number;
  events: number;
}

export function lostAcPairs(dtMinutes: number, cycleTimeSec: number): number {
  if (cycleTimeSec <= 0 || dtMinutes <= 0) return 0;
  return Math.round((dtMinutes * 60) / cycleTimeSec);
}

/** OEE = A * P * Q for Autocut machines (default 480 min planned shift time, 10s cycle fallback). */
export function computeAutocutStats(
  records: Row[],
  plannedShiftMin = 480,
  defaultCycleSec = 6.0
): AutocutMachineStat[] {
  const byMachine = new Map<string, { planned: number; unplanned: number; events: number; days: Set<string> }>();
  for (const r of records) {
    if (r.dp !== 'Autocut' || r.deletedAt) continue;
    const key = r.l || r.m || 'UNKNOWN';
    const mins = minutesOf(r);
    const cur = byMachine.get(key) ?? { planned: 0, unplanned: 0, events: 0, days: new Set() };
    if (isPlannedMode(r.md)) cur.planned += mins;
    else cur.unplanned += mins;
    cur.events += eventsOf(r);
    if (r.d) cur.days.add(r.d);
    byMachine.set(key, cur);
  }

  return [...byMachine.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([machine, v]) => {
      const totalPlannedTime = Math.max(1, v.days.size * plannedShiftMin - v.planned);
      const runTime = Math.max(0, totalPlannedTime - v.unplanned);
      const availability = Math.min(1, runTime / totalPlannedTime);
      const performance = 0.92; // shortcut: no per-machine output feed yet; wire actual output when available
      const quality = 0.985;    // shortcut: no scrap feed yet; wire QC defects when available
      const oeePct = Math.round(availability * performance * quality * 1000) / 10;
      const status: 'good' | 'warn' | 'bad' =
        oeePct >= OEE_THRESHOLDS.good ? 'good' : oeePct >= OEE_THRESHOLDS.warn ? 'warn' : 'bad';
      return {
        machine,
        totalMin: v.planned + v.unplanned,
        plannedMin: v.planned,
        unplannedMin: v.unplanned,
        availability: Math.round(availability * 1000) / 10,
        performance: Math.round(performance * 1000) / 10,
        quality: Math.round(quality * 1000) / 10,
        oee: oeePct,
        status,
        pairsLost: lostAcPairs(v.unplanned, defaultCycleSec),
        events: v.events,
      };
    });
}

export interface ShiftLike { start: string; end: string; breakMin: number }

/** Net working minutes per day from shift definitions (duration minus breaks); fallback 480. */
export function plannedMinutesPerDay(shifts: ShiftLike[] | undefined): number {
  if (!shifts?.length) return 480;
  const total = shifts.reduce((a, s) => a + Math.max(0, calcDurationMinutes(s.start, s.end) - (s.breakMin || 0)), 0);
  return total > 0 ? total : 480;
}

export interface DailyCorrPoint {
  date: string;
  dtRate: number;     // unplanned DT / planned minutes (fraction)
  dtRatePct: number;
  planPct: number;    // actual / target * 100
  actual: number;
  target: number;
  downtimeMin: number;
  fitPct: number;     // regression fit (percent), filled by buildDailyPoints
}

/** One point per date: output (actual/target) joined with unplanned DT from records for the view scope. */
export function buildDailyPoints(
  records: Row[],
  output: DailyOutputPoint[],
  viewDept: ViewDept,
  plannedMinPerDay: number
): { points: DailyCorrPoint[]; regression: RegressionResult } {
  const scoped = (dp: Dept) =>
    viewDept === 'All' ? dp !== 'Autocut' : viewDept === 'C2B' ? C2B_DEPTS.includes(dp) : dp === viewDept;
  const byDate = new Map<string, { actual: number; target: number }>();
  for (const o of output) {
    if (!scoped(o.dp)) continue;
    const cur = byDate.get(o.date) ?? { actual: 0, target: 0 };
    cur.actual += o.actual; cur.target += o.target;
    byDate.set(o.date, cur);
  }
  const dtByDate = new Map<string, number>();
  for (const r of filterByViewDept(records, viewDept)) {
    if (isPlannedMode(r.md)) continue;
    dtByDate.set(r.d, (dtByDate.get(r.d) ?? 0) + minutesOf(r));
  }
  const denom = Math.max(1, plannedMinPerDay);
  const raw: DailyCorrPoint[] = [...byDate.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, o]) => {
      const downtimeMin = dtByDate.get(date) ?? 0;
      const dtRate = downtimeMin / denom;
      return {
        date, dtRate, dtRatePct: Math.round(dtRate * 1000) / 10,
        planPct: o.target > 0 ? Math.round((o.actual / o.target) * 1000) / 10 : 0,
        actual: o.actual, target: o.target, downtimeMin, fitPct: 0,
      };
    });
  const avgDtRate = raw.length ? raw.reduce((a, p) => a + p.dtRate, 0) / raw.length : 0;
  const avgTarget = raw.length ? raw.reduce((a, p) => a + p.target, 0) / raw.length : 0;
  const regression = computeCorrelation(raw.map((p) => ({ x: p.dtRate, y: p.planPct / 100 })), avgDtRate, avgTarget);
  for (const p of raw) p.fitPct = Math.round((regression.intercept + regression.slope * p.dtRate) * 1000) / 10;
  return { points: raw, regression };
}

export interface DtHeatmap {
  dates: string[];
  lines: string[];
  /** pct by `line|date`; null = line did not work that day */
  cells: Map<string, number | null>;
  minutes: Map<string, number>;
  lineTotals: Array<{ line: string; pct: number; minutes: number }>;
}

/** Unplanned DT% by line × date (records already filtered to the view scope). */
export function computeDtHeatmap(records: Row[], plannedMinPerDay: number, maxDates = 14): DtHeatmap {
  const denom = Math.max(1, plannedMinPerDay);
  const dates = [...new Set(records.map((r) => r.d).filter(Boolean))].sort().slice(-maxDates);
  const inRange = new Set(dates);
  const lines = [...new Set(records.filter((r) => r.l && inRange.has(r.d)).map((r) => r.l))].sort();
  const minutes = new Map<string, number>();
  const worked = new Set<string>();
  for (const r of records) {
    if (!r.l || !inRange.has(r.d)) continue;
    worked.add(`${r.l}|${r.d}`);
    if (!isPlannedMode(r.md)) minutes.set(`${r.l}|${r.d}`, (minutes.get(`${r.l}|${r.d}`) ?? 0) + minutesOf(r));
  }
  const cells = new Map<string, number | null>();
  for (const line of lines) for (const d of dates) {
    const k = `${line}|${d}`;
    cells.set(k, worked.has(k) ? Math.round(((minutes.get(k) ?? 0) / denom) * 1000) / 10 : null);
  }
  const lineTotals = lines.map((line) => {
    const mins = dates.reduce((a, d) => a + (minutes.get(`${line}|${d}`) ?? 0), 0);
    const days = dates.filter((d) => worked.has(`${line}|${d}`)).length;
    return { line, minutes: mins, pct: days ? Math.round(((mins / (denom * days)) * 1000)) / 10 : 0 };
  }).sort((a, b) => b.pct - a.pct);
  return { dates, lines, cells, minutes, lineTotals };
}

export function computeC2bDays(records: Row[]): Array<{ dept: Dept; minutes: number; events: number }> {
  return C2B_DEPTS.map((dept) => {
    const sub = records.filter((r) => r.dp === dept && !r.deletedAt);
    return {
      dept,
      minutes: sub.reduce((a, r) => a + minutesOf(r), 0),
      events: sub.reduce((a, r) => a + eventsOf(r), 0),
    };
  });
}
