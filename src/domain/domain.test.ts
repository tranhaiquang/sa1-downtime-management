import { describe, expect, it } from 'vitest';
import {
  buildDailyPoints,
  computeAutocutStats,
  computeCorrelation,
  computeDtHeatmap,
  computeKpis,
  computeModePareto,
  computeTrendWithUcl,
  filterByViewDept,
  lostAcPairs,
  plannedMinutesPerDay,
} from './analytics';
import { parseOutputRows, parseRecordRows } from './output';
import { computeBalancing, suggestMode } from './balancing';
import { AC_MACHINES, AC_TYPES, C2B_DEPTS, C2B_LINES, C2B_WORKSHOPS, CS_LINES, DEFAULT_CONFIG, getC2bWorkshop, SF_GROUPS, SF_LINES } from './constants';
import { calcDurationMinutes, parseAndonTag, parseTimeToMinutes } from './duration';
import { auditRecords } from './validation';
import { normalizeLineCode, normalizeRecord } from '../../api/_lib/normalize';
import type { DowntimeRecord } from './types';

const sample: DowntimeRecord[] = [
  { id: '1', dp: 'Stitching', d: '2026-12-01', l: '16', m: 'M1', p: 'Back seam', o: '', s: '08:00', e: '08:30', md: 'T1', n: '[Andon 08:00>08:05>08:25]', g: 'T1' },
  { id: '2', dp: 'Assembly', d: '2026-12-01', l: '16', m: 'M2', p: 'Lasting', o: '', s: '09:00', e: '09:20', md: 'C1', n: '', g: 'T1' },
  { id: '3', dp: 'CS', d: '2026-12-02', l: '12', m: 'M4', p: 'Cutting', o: '', s: '23:50', e: '00:15', md: 'M1', n: '', g: 'T1' },
  { id: '4', dp: 'Autocut', d: '2026-12-02', l: 'ATOM-01', m: 'ATOM-01', p: '', o: 'oee|1', s: '08:00', e: '08:40', md: 'T1', n: '', g: 'T1' },
  { id: '5', dp: 'Autocut', d: '2026-12-02', l: 'ATOM-01', m: 'ATOM-01', p: '', o: 'oee|1', s: '10:00', e: '10:15', md: 'P1', n: '', g: 'T1' },
];

describe('C2B workshops', () => {
  it('defines workshop A (14 lines) and workshop B (11 lines) across C2B depts', () => {
    expect(C2B_WORKSHOPS.A).toHaveLength(14);
    expect(C2B_WORKSHOPS.A[0]).toBe('A01');
    expect(C2B_WORKSHOPS.A[13]).toBe('A14');
    expect(C2B_WORKSHOPS.B).toHaveLength(11);
    expect(C2B_WORKSHOPS.B[0]).toBe('B01');
    expect(C2B_WORKSHOPS.B[10]).toBe('B11');
    expect(new Set(C2B_LINES).size).toBe(25);
    expect(getC2bWorkshop('A07')).toBe('A');
    expect(getC2bWorkshop('B11')).toBe('B');
    expect(getC2bWorkshop('16')).toBeNull();
    expect(C2B_DEPTS).toEqual(['Stitching', 'Assembly']);
    expect(DEFAULT_CONFIG.lines.Stitching).toEqual(C2B_LINES);
    expect(DEFAULT_CONFIG.lines.Assembly).toEqual(C2B_LINES);
    expect(DEFAULT_CONFIG.lines.Stockfitting).toEqual(SF_LINES);
  });

  it('defines SF groups Dán (E1-E22) and Sơn (Paint1-Paint6)', () => {
    expect(SF_GROUPS.dan).toHaveLength(22);
    expect(SF_GROUPS.dan[0]).toBe('E1');
    expect(SF_GROUPS.dan[21]).toBe('E22');
    expect(SF_GROUPS.son).toHaveLength(6);
    expect(SF_GROUPS.son[0]).toBe('Paint1');
    expect(SF_GROUPS.son[5]).toBe('Paint6');
    expect(new Set(SF_LINES).size).toBe(28);
  });
});

describe('Autocut machine types', () => {
  it('defines ATOM (13), EMMA (1), EM (10) without EM/EMMA prefix overlap', () => {
    expect(AC_TYPES).toEqual(['ATOM', 'EMMA', 'EM']);
    expect(AC_MACHINES.filter((m) => m.startsWith('ATOM-'))).toHaveLength(13);
    expect(AC_MACHINES.filter((m) => m.startsWith('EMMA-'))).toHaveLength(1);
    expect(AC_MACHINES.filter((m) => m.startsWith('EM-'))).toHaveLength(10);
  });
});

describe('CS lines', () => {
  it('defines 30 lines F01-F30 for CS', () => {
    expect(CS_LINES).toHaveLength(30);
    expect(CS_LINES[0]).toBe('F01');
    expect(CS_LINES[29]).toBe('F30');
    expect(DEFAULT_CONFIG.lines.CS).toEqual(CS_LINES);
  });

  it('defines SA1 default model list', () => {
    expect(DEFAULT_CONFIG.models).toEqual([
      'GR740',
      'IZ740',
      'MW860 V15',
      'MW880 V15',
      'MW880 V16',
      'MW880G V14 GTX',
      'MW880G V15 GTX',
      'PZ740',
      'U740 V2',
    ]);
  });
});

describe('duration', () => {
  it('parses valid and invalid times', () => {
    expect(parseTimeToMinutes('08:30')).toBe(510);
    expect(parseTimeToMinutes('25:00')).toBeNull();
  });

  it('handles normal and overnight ranges', () => {
    expect(calcDurationMinutes('08:00', '08:30')).toBe(30);
    expect(calcDurationMinutes('23:50', '00:15')).toBe(25);
  });

  it('parses legacy Andon tags from notes', () => {
    expect(parseAndonTag('x [Andon 08:00>08:05>08:25] y')).toEqual({
      call: '08:00',
      arrive: '08:05',
      repair: '08:25',
    });
  });
});

describe('analytics', () => {
  it('excludes Autocut from All and keeps only STT/ASS in C2B', () => {
    expect(filterByViewDept(sample, 'All').map((r) => r.id)).toEqual(['1', '2', '3']);
    expect(filterByViewDept(sample, 'C2B').map((r) => r.id)).toEqual(['1', '2']);
  });

  it('splits planned vs unplanned KPIs accurately', () => {
    const kpi = computeKpis(filterByViewDept(sample, 'C2B'));
    expect(kpi.totalMin).toBe(50);
    expect(kpi.unplannedMin).toBe(30);
    expect(kpi.plannedMin).toBe(20);
    expect(kpi.eventCount).toBe(2);
  });

  it('computes Pareto shares summing to 100%', () => {
    const pareto = computeModePareto(filterByViewDept(sample, 'C2B'));
    expect(pareto[0].code).toBe('T1');
    expect(pareto[pareto.length - 1].cumPct).toBe(100);
  });

  it('computes UCL trend line', () => {
    const trend = computeTrendWithUcl(sample, 45);
    expect(trend.length).toBe(2);
    expect(trend[0].target).toBe(45);
    expect(trend[0].ucl).toBeGreaterThanOrEqual(trend[0].unplannedMin);
  });

  it('computes negative regression lostPairs only when b < 0 and n >= 3', () => {
    const neg = computeCorrelation(
      [
        { x: 0.02, y: 0.98 },
        { x: 0.05, y: 0.92 },
        { x: 0.1, y: 0.8 },
      ],
      0.06,
      1000
    );
    expect(neg.significant).toBe(true);
    expect(neg.lostPairs).toBeGreaterThan(0);

    const pos = computeCorrelation(
      [
        { x: 0.02, y: 0.8 },
        { x: 0.05, y: 0.85 },
        { x: 0.1, y: 0.9 },
      ],
      0.06,
      1000
    );
    expect(pos.significant).toBe(false);
    expect(pos.lostPairs).toBe(0);
  });

  it('computes Autocut OEE and lostAcPairs', () => {
    const ac = computeAutocutStats(sample, 480, 6);
    expect(ac.length).toBe(1);
    expect(ac[0].machine).toBe('ATOM-01');
    expect(ac[0].plannedMin).toBe(15);
    expect(ac[0].unplannedMin).toBe(40);
    expect(ac[0].pairsLost).toBe(lostAcPairs(40, 6));
    expect(ac[0].oee).toBeGreaterThan(78);
  });
});

describe('output import + analytics wiring', () => {
  const recs: DowntimeRecord[] = [
    { id: 'a', dp: 'Assembly', d: '2026-12-01', l: '16', m: 'M1', p: '', o: '', s: '08:00', e: '08:30', md: 'T1', n: '', g: '' },
    { id: 'b', dp: 'Assembly', d: '2026-12-02', l: '16', m: 'M1', p: '', o: '', s: '08:00', e: '08:10', md: 'T1', n: '', g: '' },
    { id: 'c', dp: 'Assembly', d: '2026-12-03', l: '16', m: 'M1', p: '', o: '', s: '08:00', e: '08:05', md: 'T1', n: '', g: '' },
  ];
  const out = [
    { date: '2026-12-01', line: '16', dp: 'Assembly' as const, actual: 800, target: 1000, downtimeMin: 0, planPct: 80 },
    { date: '2026-12-02', line: '16', dp: 'Assembly' as const, actual: 920, target: 1000, downtimeMin: 0, planPct: 92 },
    { date: '2026-12-03', line: '16', dp: 'Assembly' as const, actual: 980, target: 1000, downtimeMin: 0, planPct: 98 },
  ];

  it('computes net planned minutes per day', () => {
    expect(plannedMinutesPerDay([{ start: '07:30', end: '16:30', breakMin: 60 }])).toBe(480);
    expect(plannedMinutesPerDay(undefined)).toBe(480);
  });

  it('joins output with DT and flags significant lost pairs', () => {
    const { points, regression } = buildDailyPoints(recs, out, 'Assembly', 480);
    expect(points).toHaveLength(3);
    expect(points[0].dtRatePct).toBeCloseTo(6.3, 1);
    expect(regression.significant).toBe(true);
    expect(regression.lostPairs).toBeGreaterThan(0);
    expect(points[0].fitPct).toBeGreaterThan(0);
  });

  it('builds heatmap with pct and blank (null) cells', () => {
    const hm = computeDtHeatmap(recs, 480);
    expect(hm.dates).toEqual(['2026-12-01', '2026-12-02', '2026-12-03']);
    expect(hm.cells.get('16|2026-12-01')).toBeCloseTo(6.3, 1);
    expect(hm.lineTotals[0].minutes).toBe(45);
  });

  it('parses sheet rows: header detection, DD/MM/YYYY, invalid and dedupe', () => {
    const { points: pts, invalid } = parseOutputRows([
      ['junk'],
      ['date', 'dp', 'line', 'actual', 'target'],
      ['01/12/2026', 'Assembly', 'A16', '950', '1050'],
      ['01/12/2026', 'Assembly', '16', '960', '1050'],
      ['bad', 'Assembly', '16', 'x', '1050'],
      ['', '', '', '', ''],
    ]);
    expect(pts).toHaveLength(1);
    expect(pts[0]).toMatchObject({ date: '2026-12-01', dp: 'Assembly', line: '16', actual: 960 });
    expect(invalid).toBe(1);
  });
});

describe('balancing + record import', () => {
  it('computes takt, theoretical labor and loss', () => {
    const r = computeBalancing({
      id: 'm1', name: 'X', demand: 1000, availMin: 480,
      stations: [
        { id: '1', name: 'A', ct: 20, workers: 2, kind: 'VA' },
        { id: '2', name: 'B', ct: 8.8, workers: 1, kind: 'NVA' },
      ],
    });
    expect(r.taktSec).toBe(28.8);
    expect(r.totalCT).toBe(28.8);
    expect(r.theoretical).toBe(1);
    expect(r.actualWorkers).toBe(3);
    expect(r.vaCT).toBe(20);
  });

  it('suggests mode by keyword', () => {
    expect(suggestMode('may hu dong co', [{ keyword: 'may hu', mode: 'T1' }])).toBe('T1');
    expect(suggestMode('ok', [{ keyword: 'may hu', mode: 'T1' }])).toBeNull();
  });

  it('parses record rows with time fractions', () => {
    const { records: recs, invalid } = parseRecordRows([
      ['date', 'dp', 'line', 'machine', 'process', 'start', 'end', 'mode', 'note'],
      ['2026-12-01', 'Assembly', 'A16', 'M1', 'Lasting', 8 / 24, 8.5 / 24, 't1', 'x'],
      ['bad', 'Assembly', '16', 'M1', 'Lasting', '08:00', '08:30', 'T1', ''],
    ]);
    expect(recs).toHaveLength(1);
    expect(recs[0]).toMatchObject({ d: '2026-12-01', dp: 'Assembly', l: '16', s: '08:00', e: '08:30', md: 'T1' });
    expect(invalid).toBe(1);
  });
});

describe('validation', () => {
  it('flags invalid time, zero duration, and missing line', () => {
    const issues = auditRecords([
      { id: 'bad', dp: 'CS', d: 'bad-date', l: '', m: '', p: '', o: '', s: '99:00', e: '09:00', md: '', n: '', g: '' },
      { id: 'zero', dp: 'CS', d: '2026-12-01', l: '12', m: 'M1', p: 'Cut', o: '', s: '08:00', e: '08:00', md: 'T1', n: '', g: '' },
    ]);
    const codes = issues.map((i) => i.code);
    expect(codes).toContain('INVALID_DATE');
    expect(codes).toContain('INVALID_START');
    expect(codes).toContain('MISSING_LINE');
    expect(codes).toContain('ZERO_DURATION');
  });
});

describe('normalize', () => {
  it('swaps legacy md=model and g=modeCode, maps A16->16, extracts oee|shift and Andon tag', () => {
    expect(normalizeLineCode('A16')).toBe('16');
    const cs = normalizeRecord(
      { dp: 'CS', d: '2026-11-02', l: 'A16', m: 'M4', p: 'Cutting', o: '', s: '08:27', e: '08:50', md: '530', n: '[Andon 08:27>08:30>08:45]', g: 'T1' },
      'fb-1',
      'test',
      '2026-12-22T00:00:00Z'
    );
    expect(cs.lineCode).toBe('16');
    expect(cs.lineId).toBe('CS|16');
    expect(cs.modeCode).toBe('T1');
    expect(cs.model).toBe('530');
    expect(cs.andonCall).toBe('08:27');
    expect(cs.andonArrive).toBe('08:30');
    expect(cs.andonRepair).toBe('08:45');

    const ac = normalizeRecord(
      { dp: 'Autocut', d: '2026-11-02', l: 'ATOM-01', m: 'ATOM-01', p: '', o: 'oee|1', s: '09:44', e: '09:59', md: '', n: 'demo', g: 'C1' },
      'fb-2',
      'test',
      '2026-12-22T00:00:00Z'
    );
    expect(ac.modeCode).toBe('C1');
    expect(ac.shiftId).toBe('S1');
    expect(ac.operator).toBe('');
  });
});
