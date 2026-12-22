import { MODE_MAP } from './constants';
import { calcDurationMinutes, parseTimeToMinutes } from './duration';
import type { AuditIssue, DowntimeRecord } from './types';

export function auditRecords(records: DowntimeRecord[]): AuditIssue[] {
  const issues: AuditIssue[] = [];
  const seen = new Set<string>();

  for (const r of records) {
    if (r.deletedAt) continue;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.d || '')) {
      issues.push({
        recordId: r.id,
        field: 'd',
        severity: 'error',
        code: 'INVALID_DATE',
        message: `Invalid date "${r.d}"`,
      });
    }

    const s = parseTimeToMinutes(r.s || '');
    const e = parseTimeToMinutes(r.e || '');
    if (s === null) {
      issues.push({
        recordId: r.id,
        field: 's',
        severity: 'error',
        code: 'INVALID_START',
        message: `Invalid start time "${r.s}"`,
      });
    }
    if (e === null) {
      issues.push({
        recordId: r.id,
        field: 'e',
        severity: 'error',
        code: 'INVALID_END',
        message: `Invalid end time "${r.e}"`,
      });
    }
    if (s !== null && e !== null) {
      const dur = calcDurationMinutes(r.s, r.e);
      if (dur === 0) {
        issues.push({
          recordId: r.id,
          field: 'e',
          severity: 'warn',
          code: 'ZERO_DURATION',
          message: 'Start and end time are identical (0 min)',
        });
      } else if (dur > 480) {
        issues.push({
          recordId: r.id,
          field: 'e',
          severity: 'warn',
          code: 'LONG_DURATION',
          message: `Duration ${dur} min exceeds 8h shift`,
        });
      }
    }

    if (!r.l?.trim()) {
      issues.push({
        recordId: r.id,
        field: 'l',
        severity: 'error',
        code: 'MISSING_LINE',
        message: 'Line / machine unit is required',
      });
    }

    const md = (r.md || '').trim().toUpperCase();
    if (!md) {
      issues.push({
        recordId: r.id,
        field: 'md',
        severity: 'warn',
        code: 'MISSING_MODE',
        message: 'Downtime mode code is blank',
      });
    } else if (!MODE_MAP.has(md) && !/^\d+$/.test(md)) {
      issues.push({
        recordId: r.id,
        field: 'md',
        severity: 'warn',
        code: 'UNKNOWN_MODE',
        message: `Unrecognized mode "${r.md}"`,
      });
    }

    if (r.dp !== 'Autocut' && !r.p?.trim()) {
      issues.push({
        recordId: r.id,
        field: 'p',
        severity: 'warn',
        code: 'MISSING_PROCESS',
        message: 'Process name is blank',
      });
    }

    const sig = `${r.dp}|${r.d}|${r.l}|${r.m}|${r.s}|${r.e}`;
    if (seen.has(sig)) {
      issues.push({
        recordId: r.id,
        field: 'duplicate',
        severity: 'warn',
        code: 'POSSIBLE_DUPLICATE',
        message: 'Matches another record (same dept, date, line, machine, times)',
      });
    } else {
      seen.add(sig);
    }
  }

  return issues;
}
