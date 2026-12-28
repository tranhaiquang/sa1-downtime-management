import { cache } from 'react';
import { DEFAULT_CONFIG } from '@/domain/constants';
import type { AppConfig, Dept, DowntimeRecord } from '@/domain/types';
import { getDb, isDbConfigured } from './db';

export function mapRecordRow(row: Record<string, unknown>): DowntimeRecord {
  return {
    id: String(row.id ?? ''),
    dp: String(row.dp ?? 'CS') as Dept,
    d: String(row.d ?? ''),
    l: String(row.l ?? ''),
    m: String(row.m ?? ''),
    p: String(row.p ?? ''),
    o: String(row.o ?? ''),
    s: String(row.s ?? ''),
    e: String(row.e ?? ''),
    md: String(row.md ?? ''),
    n: String(row.n ?? ''),
    g: String(row.g ?? ''),
    model: String(row.model ?? ''),
    shiftId: String(row.shift_id ?? ''),
    andonCall: String(row.andon_call ?? ''),
    andonArrive: String(row.andon_arrive ?? ''),
    andonRepair: String(row.andon_repair ?? ''),
    user: String(row.user_name ?? ''),
    updatedAt: String(row.updated_at ?? ''),
    deletedAt: row.deleted_at ? String(row.deleted_at) : null,
  };
}

export function unflattenConfig(flat: Record<string, string>) {
  const cfg: Record<string, unknown> = {};
  const lb: Record<string, Record<string, unknown>> = {};

  for (const [k, raw] of Object.entries(flat)) {
    const p = k.split('|');
    if (p[0] !== 'cfg' && p[0] !== 'lb') continue;
    let v: unknown;
    try {
      v = JSON.parse(raw);
    } catch {
      continue;
    }
    if (p[0] === 'cfg') {
      if (p[1] === 'g' && v && typeof v === 'object') Object.assign(cfg, v);
      else if (p[1] === 'd') {
        const depts = (cfg.depts as Record<string, unknown>) ?? {};
        depts[p.slice(2).join('|')] = v;
        cfg.depts = depts;
      }
    } else if (p.length >= 4) {
      const [, dept, type, ...rest] = p;
      const name = rest.join('|');
      const bucket = (lb[dept] = lb[dept] ?? {});
      if (type === 'M') {
        const models = (bucket._models as Record<string, unknown>) ?? {};
        models[name] = v;
        bucket._models = models;
      } else if (type === 'map') {
        const map = (bucket._map as Record<string, unknown>) ?? {};
        map[name] = v;
        bucket._map = map;
      } else if (type === 'L') {
        bucket[name] = v;
      }
    }
  }
  return { cfg, lb };
}

export interface ServerDataSnapshot {
  records: DowntimeRecord[];
  config: AppConfig;
  dbConfigured: boolean;
  dbConnected: boolean;
  dbError: string;
  serverTime: string;
}

export const getRecordsFromDb = async (filters?: {
  dp?: string;
  from?: string;
  to?: string;
  since?: string;
}): Promise<DowntimeRecord[]> => {
  const db = getDb();
  const clauses = ['deleted_at IS NULL'];
  const args: string[] = [];

  if (filters?.dp) {
    clauses.push('dp = ?');
    args.push(filters.dp);
  }
  if (filters?.from) {
    clauses.push('d >= ?');
    args.push(filters.from);
  }
  if (filters?.to) {
    clauses.push('d <= ?');
    args.push(filters.to);
  }
  if (filters?.since) {
    clauses.push('updated_at > ?');
    args.push(filters.since);
  }

  const rs = await db.execute({
    sql: `SELECT * FROM records_v WHERE ${clauses.join(' AND ')} ORDER BY d DESC, s DESC`,
    args,
  });
  return rs.rows.map((r) => mapRecordRow(r as unknown as Record<string, unknown>));
};

export const getConfigFromDb = async () => {
  const db = getDb();
  const rs = await db.execute('SELECT key, json_value FROM config_kv');
  const flat: Record<string, string> = {};
  for (const row of rs.rows) flat[String(row.key)] = String(row.json_value);
  return unflattenConfig(flat);
};

// Cached per request so layout + page hit Turso once.
export const getServerData = cache(async (): Promise<ServerDataSnapshot> => {
  const serverTime = new Date().toISOString();
  if (!isDbConfigured()) {
    return {
      records: [],
      config: DEFAULT_CONFIG as AppConfig,
      dbConfigured: false,
      dbConnected: false,
      dbError: 'TURSO_DATABASE_URL is not configured. Add it to .env.local and restart.',
      serverTime,
    };
  }

  try {
    const [records, cfgData] = await Promise.all([getRecordsFromDb(), getConfigFromDb()]);
    const merged: AppConfig = { ...DEFAULT_CONFIG, ...(cfgData.cfg as Partial<AppConfig>) };
    return {
      records,
      config: merged,
      dbConfigured: true,
      dbConnected: true,
      dbError: '',
      serverTime,
    };
  } catch (err) {
    return {
      records: [],
      config: DEFAULT_CONFIG as AppConfig,
      dbConfigured: true,
      dbConnected: false,
      dbError: err instanceof Error ? err.message : 'Database connection error',
      serverTime,
    };
  }
});
