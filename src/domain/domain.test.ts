import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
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
import { normalizeLineCode, normalizeRecord } from '../lib/normalize';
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
    assert.equal(C2B_WORKSHOPS.A.length, 14);
    assert.equal(C2B_WORKSHOPS.A[0], 'A01');
    assert.equal(C2B_WORKSHOPS.A[13], 'A14');
    assert.equal(C2B_WORKSHOPS.B.length, 11);
    assert.equal(C2B_WORKSHOPS.B[0], 'B01');
    assert.equal(C2B_WORKSHOPS.B[10], 'B11');
    assert.equal(new Set(C2B_LINES).size, 25);
    assert.equal(getC2bWorkshop('A07'), 'A');
    assert.equal(getC2bWorkshop('B11'), 'B');
    assert.equal(getC2bWorkshop('16'), null);
    assert.deepEqual(C2B_DEPTS, ['Stitching', 'Assembly']);
    assert.deepEqual(DEFAULT_CONFIG.lines.Stitching, C2B_LINES);
    assert.deepEqual(DEFAULT_CONFIG.lines.Assembly, C2B_LINES);
    assert.deepEqual(DEFAULT_CONFIG.lines.Stockfitting, SF_LINES);
  });

  it('defines SF groups Dán (E1-E22) and Sơn (Paint1-Paint6)', () => {
    assert.equal(SF_GROUPS.dan.length, 22);
    assert.equal(SF_GROUPS.dan[0], 'E1');
    assert.equal(SF_GROUPS.dan[21], 'E22');
    assert.equal(SF_GROUPS.son.length, 6);
    assert.equal(SF_GROUPS.son[0], 'Paint1');
    assert.equal(SF_GROUPS.son[5], 'Paint6');
    assert.equal(new Set(SF_LINES).size, 28);
  });
});

describe('Autocut machine types', () => {
  it('defines ATOM (13), EMMA (1), EM (10) without EM/EMMA prefix overlap', () => {
    assert.deepEqual(AC_TYPES, ['ATOM', 'EMMA', 'EM']);
    assert.equal(AC_MACHINES.filter((m) => m.startsWith('ATOM-')).length, 13);
    assert.equal(AC_MACHINES.filter((m) => m.startsWith('EMMA-')).length, 1);
    assert.equal(AC_MACHINES.filter((m) => m.startsWith('EM-')).length, 10);
  });
});

describe('CS lines', () => {
  it('defines 30 lines F01-F30 for CS', () => {
    assert.equal(CS_LINES.length, 30);
    assert.equal(CS_LINES[0], 'F01');
    assert.equal(CS_LINES[29], 'F30');
    assert.deepEqual(DEFAULT_CONFIG.lines.CS, CS_LINES);
  });

  it('defines SA1 default model list', () => {
    assert.deepEqual(DEFAULT_CONFIG.models, [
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
    assert.equal(parseTimeToMinutes('08:30'), 510);
    assert.equal(parseTimeToMinutes('25:00'), null);
  });

  it('handles normal and overnight ranges', () => {
    assert.equal(calcDurationMinutes('08:00', '08:30'), 30);
    assert.equal(calcDurationMinutes('23:50', '00:15'), 25);
  });

  it('parses legacy Andon tags from notes', () => {
    assert.deepEqual(parseAndonTag('x [Andon 08:00>08:05>08:25] y'), {
      call: '08:00',
      arrive: '08:05',
      repair: '08:25',
    });
  });
});

describe('analytics', () => {
  it('excludes Autocut from All and keeps only STT/ASS in C2B', () => {
    assert.deepEqual(filterByViewDept(sample, 'All').map((r) => r.id), ['1', '2', '3']);
    assert.deepEqual(filterByViewDept(sample, 'C2B').map((r) => r.id), ['1', '2']);
  });

  it('splits planned vs unplanned KPIs accurately', () => {
    const kpi = computeKpis(filterByViewDept(sample, 'C2B'));
    assert.equal(kpi.totalMin, 50);
    assert.equal(kpi.unplannedMin, 30);
    assert.equal(kpi.plannedMin, 20);
    assert.equal(kpi.eventCount, 2);
  });

  it('computes Pareto shares summing to 100%', () => {
    const pareto = computeModePareto(filterByViewDept(sample, 'C2B'));
    assert.equal(pareto[0].code, 'T1');
    assert.equal(pareto[pareto.length - 1].cumPct, 100);
  });

  it('computes UCL trend line', () => {
    const trend = computeTrendWithUcl(sample, 45);
    assert.equal(trend.length, 2);
    assert.equal(trend[0].target, 45);
    assert.ok(trend[0].ucl >= trend[0].unplannedMin);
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
    assert.equal(neg.significant, true);
    assert.ok(neg.lostPairs > 0);

    const pos = computeCorrelation(
      [
        { x: 0.02, y: 0.8 },
        { x: 0.05, y: 0.85 },
        { x: 0.1, y: 0.9 },
      ],
      0.06,
      1000
    );
    assert.equal(pos.significant, false);
    assert.equal(pos.lostPairs, 0);
  });

  it('computes Autocut OEE and lostAcPairs', () => {
    const ac = computeAutocutStats(sample, 480, 6);
    assert.equal(ac.length, 1);
    assert.equal(ac[0].machine, 'ATOM-01');
    assert.equal(ac[0].plannedMin, 15);
    assert.equal(ac[0].unplannedMin, 40);
    assert.equal(ac[0].pairsLost, lostAcPairs(40, 6));
    assert.ok(ac[0].oee > 78);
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
    assert.equal(plannedMinutesPerDay([{ start: '07:30', end: '16:30', breakMin: 60 }]), 480);
    assert.equal(plannedMinutesPerDay(undefined), 480);
  });

  it('joins output with DT and flags significant lost pairs', () => {
    const { points, regression } = buildDailyPoints(recs, out, 'Assembly', 480);
    assert.equal(points.length, 3);
    assert.equal(points[0].dtRatePct, 6.3);
    assert.equal(regression.significant, true);
    assert.ok(regression.lostPairs > 0);
    assert.ok(points[0].fitPct > 0);
  });

  it('builds heatmap with pct and blank (null) cells', () => {
    const hm = computeDtHeatmap(recs, 480);
    assert.deepEqual(hm.dates, ['2026-12-01', '2026-12-02', '2026-12-03']);
    assert.equal(hm.cells.get('16|2026-12-01'), 6.3);
    assert.equal(hm.lineTotals[0].minutes, 45);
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
    assert.equal(pts.length, 1);
    const { date, dp, line, actual } = pts[0];
    assert.deepEqual({ date, dp, line, actual }, { date: '2026-12-01', dp: 'Assembly', line: '16', actual: 960 });
    assert.equal(invalid, 1);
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
    assert.equal(r.taktSec, 28.8);
    assert.equal(r.totalCT, 28.8);
    assert.equal(r.theoretical, 1);
    assert.equal(r.actualWorkers, 3);
    assert.equal(r.vaCT, 20);
  });

  it('suggests mode by keyword', () => {
    assert.equal(suggestMode('may hu dong co', [{ keyword: 'may hu', mode: 'T1' }]), 'T1');
    assert.equal(suggestMode('ok', [{ keyword: 'may hu', mode: 'T1' }]), null);
  });

  it('parses record rows with time fractions', () => {
    const { records: recs, invalid } = parseRecordRows([
      ['date', 'dp', 'line', 'machine', 'process', 'start', 'end', 'mode', 'note'],
      ['2026-12-01', 'Assembly', 'A16', 'M1', 'Lasting', 8 / 24, 8.5 / 24, 't1', 'x'],
      ['bad', 'Assembly', '16', 'M1', 'Lasting', '08:00', '08:30', 'T1', ''],
    ]);
    assert.equal(recs.length, 1);
    const { d, dp, l, s, e, md } = recs[0];
    assert.deepEqual({ d, dp, l, s, e, md }, { d: '2026-12-01', dp: 'Assembly', l: '16', s: '08:00', e: '08:30', md: 'T1' });
    assert.equal(invalid, 1);
  });
});

describe('validation', () => {
  it('flags invalid time, zero duration, and missing line', () => {
    const issues = auditRecords([
      { id: 'bad', dp: 'CS', d: 'bad-date', l: '', m: '', p: '', o: '', s: '99:00', e: '09:00', md: '', n: '', g: '' },
      { id: 'zero', dp: 'CS', d: '2026-12-01', l: '12', m: 'M1', p: 'Cut', o: '', s: '08:00', e: '08:00', md: 'T1', n: '', g: '' },
    ]);
    const codes = issues.map((i) => i.code);
    assert.ok(codes.includes('INVALID_DATE'));
    assert.ok(codes.includes('INVALID_START'));
    assert.ok(codes.includes('MISSING_LINE'));
    assert.ok(codes.includes('ZERO_DURATION'));
  });
});

describe('normalize', () => {
  it('swaps legacy md=model and g=modeCode, maps A16->16, extracts oee|shift and Andon tag', () => {
    assert.equal(normalizeLineCode('A16'), '16');
    const cs = normalizeRecord(
      { dp: 'CS', d: '2026-11-02', l: 'A16', m: 'M4', p: 'Cutting', o: '', s: '08:27', e: '08:50', md: '530', n: '[Andon 08:27>08:30>08:45]', g: 'T1' },
      'fb-1',
      'test',
      '2026-12-22T00:00:00Z'
    );
    assert.equal(cs.lineCode, '16');
    assert.equal(cs.lineId, 'CS|16');
    assert.equal(cs.modeCode, 'T1');
    assert.equal(cs.model, '530');
    assert.equal(cs.andonCall, '08:27');
    assert.equal(cs.andonArrive, '08:30');
    assert.equal(cs.andonRepair, '08:45');

    const ac = normalizeRecord(
      { dp: 'Autocut', d: '2026-11-02', l: 'ATOM-01', m: 'ATOM-01', p: '', o: 'oee|1', s: '09:44', e: '09:59', md: '', n: 'demo', g: 'C1' },
      'fb-2',
      'test',
      '2026-12-22T00:00:00Z'
    );
    assert.equal(ac.modeCode, 'C1');
    assert.equal(ac.shiftId, 'S1');
    assert.equal(ac.operator, '');
  });
});
