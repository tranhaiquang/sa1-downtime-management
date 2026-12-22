import { DEFAULT_CONFIG } from '../domain/constants';
import { parseAndonTag } from '../domain/duration';
import type { AppConfig, Dept, DowntimeRecord, UpsertResult } from '../domain/types';

const LS_RECORDS = 'sa1.dt.records.v2';
const LS_CONFIG = 'sa1.dt.config.v2';
const LS_QUEUE = 'sa1.dt.offline_queue.v2';

export type BackendMode = 'turso' | 'offline';

function normalizeSeed(raw: Array<Record<string, string>>): DowntimeRecord[] {
  return raw.map((r, i) => {
    const andon = parseAndonTag(r.n || '');
    return {
      id: r.id || `seed-${r.dp || 'CS'}-${r.d || '0'}-${r.l || '0'}-${r.s || '0'}-${i}`,
      dp: (r.dp as Dept) || 'CS',
      d: r.d || '',
      l: r.l || '',
      m: r.m || '',
      p: r.p || '',
      o: r.o || '',
      s: r.s || '00:00',
      e: r.e || '00:00',
      md: r.md || '',
      n: r.n || '',
      g: r.g || '',
      model: r.model || '',
      shiftId: r.shiftId || '',
      andonCall: r.andonCall || andon.call || '',
      andonArrive: r.andonArrive || andon.arrive || '',
      andonRepair: r.andonRepair || andon.repair || '',
      updatedAt: r.updatedAt || new Date().toISOString(),
      deletedAt: null,
    };
  });
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full or unavailable
  }
}

export async function probeBackend(): Promise<BackendMode> {
  try {
    const res = await fetch('/api/health', { cache: 'no-store' });
    if (!res.ok) return 'offline';
    const data = (await res.json()) as { ok?: boolean; mode?: string };
    return data.ok && data.mode === 'turso' ? 'turso' : 'offline';
  } catch {
    return 'offline';
  }
}

export async function loadInitialData(): Promise<{
  mode: BackendMode;
  records: DowntimeRecord[];
  config: AppConfig;
}> {
  const mode = await probeBackend();
  if (mode === 'turso') {
    const [recRes, cfgRes] = await Promise.all([fetch('/api/records'), fetch('/api/config')]);
    if (recRes.ok && cfgRes.ok) {
      const recData = (await recRes.json()) as { records: DowntimeRecord[] };
      const cfgData = (await cfgRes.json()) as { cfg?: Partial<AppConfig> };
      const merged: AppConfig = { ...DEFAULT_CONFIG, ...(cfgData.cfg ?? {}) };
      writeLocal(LS_RECORDS, recData.records);
      writeLocal(LS_CONFIG, merged);
      return { mode, records: recData.records, config: merged };
    }
  }

  let localRecords = readLocal<DowntimeRecord[] | null>(LS_RECORDS, null);
  if (!localRecords || localRecords.length === 0) {
    try {
      const res = await fetch('/seed-normalized.json');
      if (res.ok) {
        const raw = (await res.json()) as Array<Record<string, string>>;
        localRecords = normalizeSeed(raw);
        writeLocal(LS_RECORDS, localRecords);
      } else {
        localRecords = [];
      }
    } catch {
      localRecords = [];
    }
  }

  const localCfg = readLocal<AppConfig>(LS_CONFIG, DEFAULT_CONFIG as AppConfig);
  return { mode: 'offline', records: localRecords, config: { ...DEFAULT_CONFIG, ...localCfg } };
}

export async function upsertRecords(
  mode: BackendMode,
  records: DowntimeRecord[],
  allLocal: DowntimeRecord[],
  user = ''
): Promise<UpsertResult> {
  if (mode === 'turso') {
    try {
      const res = await fetch('/api/records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          records: records.map((r) => ({ ...r, at: r.updatedAt })),
          user,
        }),
      });
      if (res.ok) return (await res.json()) as UpsertResult;
    } catch {
      // Queue for offline retry
      const q = readLocal<DowntimeRecord[]>(LS_QUEUE, []);
      writeLocal(LS_QUEUE, [...q, ...records]);
    }
  }

  const now = new Date().toISOString();
  const at: Record<string, string> = {};
  for (const r of records) at[r.id] = now;
  writeLocal(LS_RECORDS, allLocal);
  return { ok: true, n: records.length, conflicts: [], at };
}

export async function softDeleteRecords(
  mode: BackendMode,
  ids: string[],
  allLocal: DowntimeRecord[],
  action: 'delete' | 'restore' = 'delete'
): Promise<void> {
  if (mode === 'turso') {
    await fetch('/api/records', {
      method: action === 'restore' ? 'PATCH' : 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids, action }),
    }).catch(() => undefined);
  }
  writeLocal(LS_RECORDS, allLocal);
}

export async function saveConfigPatch(
  mode: BackendMode,
  nextConfig: AppConfig,
  setKeys: Record<string, unknown>
): Promise<void> {
  writeLocal(LS_CONFIG, nextConfig);
  if (mode === 'turso') {
    await fetch('/api/config', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ set: setKeys }),
    }).catch(() => undefined);
  }
}

export async function resetSeedData(): Promise<DowntimeRecord[]> {
  const res = await fetch('/seed-normalized.json');
  const raw = (await res.json()) as Array<Record<string, string>>;
  const normalized = normalizeSeed(raw);
  writeLocal(LS_RECORDS, normalized);
  return normalized;
}
