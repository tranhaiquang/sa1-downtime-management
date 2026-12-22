import { describe, expect, it } from 'vitest';
import {
  computeAutocutStats,
  computeCorrelation,
  computeKpis,
  computeModePareto,
  computeTrendWithUcl,
  filterByViewDept,
  lostAcPairs,
} from './analytics';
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
  it('excludes Autocut from All and keeps only STT/STF/ASS in C2B', () => {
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
