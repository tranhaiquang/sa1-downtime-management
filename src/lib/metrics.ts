import type { Dept, MetricRow } from '@/domain/types';
import { calcDurationMinutes } from '@/domain/duration';
import { auditRecords } from '@/domain/validation';
import { getDb } from './db';
import { getServerData, mapRecordRow } from './data';
import { unstable_cache } from 'next/cache';

// The dashboard needs drill-downs and audit counts, but no operator names, notes or IDs.
export async function dashboardMetrics(): Promise<MetricRow[]> {
  if (!(await getServerData()).dbConnected) return [];
  return cachedDashboard();
}

const cachedDashboard = unstable_cache(
  async (): Promise<MetricRow[]> => {
    const rs = await getDb().execute(`SELECT id,dp,d,l,m,p,md,model,s,e FROM records_v
    WHERE deleted_at IS NULL ORDER BY d DESC,s DESC,id DESC`);
    const rows = rs.rows.map(mapRecordRow);
    const counts = new Map<string, number>();
    for (const { recordId } of auditRecords(rows)) counts.set(recordId, (counts.get(recordId) ?? 0) + 1);
    const groups = new Map<string, MetricRow>();
    for (const { id, dp, d, l, m, p, md, model, s, e } of rows) {
      const key = JSON.stringify([dp, d, l, m, p, md, model]);
      const group = groups.get(key) ?? { dp, d, l, m, p, md, model, events: 0, minutes: 0, issues: 0 };
      group.events++;
      group.minutes += calcDurationMinutes(s, e);
      group.issues += counts.get(id) ?? 0;
      groups.set(key, group);
    }
    return [...groups.values()];
  },
  ['sa1-dashboard', process.env.TURSO_DATABASE_URL ?? ''],
  { tags: ['sa1-records'], revalidate: 30 }
);

// Match calcDurationMinutes for H:mm, HH:mm, overnight stops and invalid times.
const time = (field: 's' | 'e') => `CASE WHEN trim(${field}) GLOB '[0-9]:[0-5][0-9]'
  OR trim(${field}) GLOB '[01][0-9]:[0-5][0-9]' OR trim(${field}) GLOB '2[0-3]:[0-5][0-9]'
  THEN CAST(${field} AS INTEGER)*60 + CAST(substr(trim(${field}),-2) AS INTEGER) END`;

export async function getMetrics(
  scope: 'analytics' | 'layout' | 'lb' | 'input' | 'autocut'
): Promise<MetricRow[]> {
  if (!(await getServerData()).dbConnected) return [];
  const group = {
    analytics: 'dp,d,l,md',
    layout: 'dp,d,l,m,md',
    lb: 'dp,p',
    input: 'dp,d,l',
    autocut: 'dp,d,l,md',
  }[scope];
  const where = {
    analytics: '',
    layout: '',
    lb: " AND dp <> 'Autocut' AND trim(p) <> ''",
    input: " AND d = date('now', '+7 hours')",
    autocut: " AND dp = 'Autocut'",
  }[scope];
  const result = await getDb().execute(`SELECT ${group}, count(*) AS events,
    sum(coalesce((${time('e')} - ${time('s')} + 1440) % 1440, 0)) AS minutes
    FROM records_v WHERE deleted_at IS NULL${where} GROUP BY ${group}`);
  return result.rows.map((r) => ({
    dp: r.dp as Dept,
    d: String(r.d ?? ''),
    l: String(r.l ?? ''),
    md: String(r.md ?? ''),
    m: String(r.m ?? ''),
    p: String(r.p ?? ''),
    minutes: Number(r.minutes),
    events: Number(r.events),
    issues: 0,
  }));
}
