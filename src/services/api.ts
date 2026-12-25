import { DEFAULT_CONFIG, MODE_MAP } from '../domain/constants';
import { parseAndonTag } from '../domain/duration';
import type { AppConfig, Dept, DowntimeRecord, UpsertResult } from '../domain/types';

// Exact SA2 v1.46.0 live Google Apps Script endpoint
export const SHEET_URL =
  'https://script.google.com/macros/s/AKfycbzqhO6mgJn7yszUrk2x_PdylYDdTJ3BYf_Jg_6HUAc9qtfeouUgn5b_9lvn2QSRp7va8w/exec';

const LS_RECORDS = 'dtmgmt_records_cache_v3';
const LS_CONFIG = 'dtmgmt_cfg_cache_v2';
const LS_QUEUE = 'dtmgmt_queue';

export type BackendMode = 'sheet' | 'turso' | 'offline';
export type SyncStatus = 'ok' | 'syncing' | 'error' | 'off';

interface SheetOp {
  action: 'upsert' | 'delete' | 'saveConfig';
  records?: Array<Record<string, unknown>>;
  ids?: string[];
  set?: Record<string, unknown>;
  del?: string[];
}

function normalizeRecords(raw: Array<Record<string, unknown>>): DowntimeRecord[] {
  return raw.map((r, i) => {
    const n = String(r.n || '');
    const andon = parseAndonTag(n);
    const mdRaw = String(r.md || '').trim();
    const gRaw = String(r.g || '').trim();
    const oRaw = String(r.o || '').trim();
    // SA2 live Sheet stores shoe model (e.g. "530", "740") in `md` and real mode code (e.g. "T1", "C3") in `g`
    const gUpper = gRaw.toUpperCase();
    const mdUpper = mdRaw.toUpperCase();
    const gIsMode = MODE_MAP.has(gUpper) || /^[TQMCOP]\d+$/i.test(gUpper);
    const mdIsMode = MODE_MAP.has(mdUpper) || /^[TQMCOP]\d+$/i.test(mdUpper);
    const modeCode = gIsMode ? gUpper : mdIsMode ? mdUpper : '';
    const model = r.model
      ? String(r.model)
      : !mdIsMode && mdRaw
        ? mdRaw
        : !gIsMode && gRaw && !mdIsMode
          ? ''
          : '';
    const shiftId = r.shiftId
      ? String(r.shiftId)
      : oRaw.toLowerCase().startsWith('oee|')
        ? oRaw.slice(4)
        : undefined;
    return {
      id: String(r.id || `rec-${r.dp || 'CS'}-${r.d || '0'}-${r.l || '0'}-${r.s || '0'}-${i}`),
      dp: (String(r.dp || 'CS') as Dept),
      d: String(r.d || ''),
      l: String(r.l || ''),
      m: String(r.m || ''),
      p: String(r.p || ''),
      o: oRaw,
      s: String(r.s || '00:00'),
      e: String(r.e || '00:00'),
      md: modeCode,
      n,
      g: gIsMode ? '' : gRaw,
      model,
      shiftId,
      andonCall: String(r.andonCall || andon.call || ''),
      andonArrive: String(r.andonArrive || andon.arrive || ''),
      andonRepair: String(r.andonRepair || andon.repair || ''),
      user: r.user ? String(r.user) : '',
      updatedAt: String(r.updatedAt || r.at || new Date().toISOString()),
      deletedAt: r.deletedAt ? String(r.deletedAt) : null,
    };
  });
}

function mergeSheetConfig(rawCfg: unknown): AppConfig {
  const base: AppConfig = { ...DEFAULT_CONFIG };
  if (!rawCfg || typeof rawCfg !== 'object') return base;
  const obj = rawCfg as Record<string, unknown>;
  const nested = (obj.cfg && typeof obj.cfg === 'object' ? obj.cfg : obj) as Record<string, unknown>;
  const merged: AppConfig = { ...base, dtLim: { ...DEFAULT_CONFIG.dtLim }, lines: { ...DEFAULT_CONFIG.lines } };

  // SA2 stores dtLim entries as { tg: number }; React app expects { target: number, ucl?: number }
  if (nested.dtLim && typeof nested.dtLim === 'object' && !Array.isArray(nested.dtLim)) {
    for (const [k, rawLim] of Object.entries(nested.dtLim as Record<string, unknown>)) {
      if (rawLim && typeof rawLim === 'object') {
        const lim = rawLim as { target?: unknown; tg?: unknown; ucl?: unknown };
        const val = Number(lim.target ?? lim.tg);
        if (Number.isFinite(val) && val > 0) {
          merged.dtLim[k] = {
            target: val,
            ...(Number.isFinite(Number(lim.ucl)) ? { ucl: Number(lim.ucl) } : {}),
          };
        }
      } else if (Number.isFinite(Number(rawLim)) && Number(rawLim) > 0) {
        merged.dtLim[k] = { target: Number(rawLim) };
      }
    }
  }

  // Only copy array fields when shape matches; SA2 Sheet stores proj as { name, phases, tasks } dict
  for (const key of ['shifts', 'models', 'proj', 'projAc', 'acCt', 'output', 'lbModels', 'layout', 'kwRules'] as const) {
    if (Array.isArray(nested[key])) {
      (merged as Record<string, unknown>)[key] = nested[key];
    }
  }

  // Map SA2 top-level shiftStart / shiftEnd / brk when no shifts array exists
  if (!Array.isArray(nested.shifts) && typeof nested.shiftStart === 'string' && typeof nested.shiftEnd === 'string') {
    merged.shifts = [
      { id: 'S1', name: 'Shift 1', start: nested.shiftStart, end: nested.shiftEnd, breakMin: Number(nested.brk) || 60 },
      ...DEFAULT_CONFIG.shifts.slice(1),
    ];
  }

  // SA2 sheet config stores per-dept models/lines inside nested.depts
  const depts = nested.depts as Record<string, { lines?: string[]; models?: string[] }> | undefined;
  if (depts && typeof depts === 'object') {
    const lineMap: Record<string, string[]> = { ...merged.lines };
    const modelSet = new Set<string>(Array.isArray(merged.models) ? merged.models : []);
    for (const [dp, dVal] of Object.entries(depts)) {
      if (dVal && Array.isArray(dVal.lines) && dVal.lines.length) lineMap[dp] = dVal.lines.map(String);
      if (dVal && Array.isArray(dVal.models)) dVal.models.forEach((m) => m && modelSet.add(String(m)));
    }
    merged.lines = lineMap;
    if (modelSet.size) merged.models = [...modelSet];
  }
  return merged;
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
    // storage quota or unavailable
  }
}

async function sheetPost(op: SheetOp): Promise<{ ok: boolean; at?: Record<string, string>; conflicts?: string[]; error?: string }> {
  const res = await fetch(SHEET_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ ...op, key: '', user: '' }),
  });
  const json = (await res.json()) as { ok: boolean; at?: Record<string, string>; conflicts?: string[]; error?: string };
  if (!json.ok) throw new Error(json.error || 'Sheet API error');
  return json;
}

export async function flushSheetQueue(): Promise<number> {
  const q = readLocal<SheetOp[]>(LS_QUEUE, []);
  if (!q.length) return 0;
  let remaining = [...q];
  let conflicts = 0;
  while (remaining.length) {
    const op = remaining[0];
    const j = await sheetPost(op);
    if (j.conflicts?.length) conflicts += j.conflicts.length;
    remaining = remaining.slice(1);
    writeLocal(LS_QUEUE, remaining);
  }
  return conflicts;
}

export async function fetchFromSheet(): Promise<{ records: DowntimeRecord[]; config: AppConfig }> {
  const url = `${SHEET_URL}?action=list&key=`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const j = (await res.json()) as { ok: boolean; records?: Array<Record<string, unknown>>; config?: unknown; error?: string };
  if (!j.ok) throw new Error(j.error || 'Sheet read failed');
  const records = normalizeRecords(j.records ?? []);
  const config = mergeSheetConfig(j.config);
  writeLocal(LS_RECORDS, records);
  writeLocal(LS_CONFIG, config);
  return { records, config };
}

export async function probeBackend(): Promise<BackendMode> {
  try {
    const res = await fetch('/api/health', { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as { ok?: boolean; mode?: string };
      if (data.ok && data.mode === 'turso') return 'turso';
    }
  } catch {
    // ignore and use SA2 live Google Sheet
  }
  return SHEET_URL ? 'sheet' : 'offline';
}

export async function loadInitialData(): Promise<{
  mode: BackendMode;
  records: DowntimeRecord[];
  config: AppConfig;
  syncStatus: SyncStatus;
  syncAt: string;
}> {
  const mode = await probeBackend();

  if (mode === 'turso') {
    try {
      const [recRes, cfgRes] = await Promise.all([fetch('/api/records'), fetch('/api/config')]);
      if (recRes.ok && cfgRes.ok) {
        const recData = (await recRes.json()) as { records: DowntimeRecord[] };
        const cfgData = (await cfgRes.json()) as { cfg?: Partial<AppConfig> };
        const merged: AppConfig = { ...DEFAULT_CONFIG, ...(cfgData.cfg ?? {}) };
        writeLocal(LS_RECORDS, recData.records);
        writeLocal(LS_CONFIG, merged);
        return { mode, records: recData.records, config: merged, syncStatus: 'ok', syncAt: new Date().toISOString() };
      }
    } catch {
      // fall through
    }
  }

  if (mode === 'sheet') {
    try {
      await flushSheetQueue().catch(() => 0);
      const live = await fetchFromSheet();
      return {
        mode: 'sheet',
        records: live.records,
        config: live.config,
        syncStatus: 'ok',
        syncAt: new Date().toISOString(),
      };
    } catch {
      const cachedRecs = readLocal<DowntimeRecord[] | null>(LS_RECORDS, null);
      const cachedCfg = readLocal<AppConfig>(LS_CONFIG, DEFAULT_CONFIG as AppConfig);
      if (cachedRecs && cachedRecs.length) {
        return {
          mode: 'sheet',
          records: cachedRecs,
          config: { ...DEFAULT_CONFIG, ...cachedCfg },
          syncStatus: 'error',
          syncAt: '',
        };
      }
    }
  }

  let localRecords = readLocal<DowntimeRecord[] | null>(LS_RECORDS, null);
  if (!localRecords || localRecords.length === 0) {
    try {
      const res = await fetch('/seed-normalized.json');
      if (res.ok) {
        const raw = (await res.json()) as Array<Record<string, unknown>>;
        localRecords = normalizeRecords(raw);
        writeLocal(LS_RECORDS, localRecords);
      } else {
        localRecords = [];
      }
    } catch {
      localRecords = [];
    }
  }

  const localCfg = readLocal<AppConfig>(LS_CONFIG, DEFAULT_CONFIG as AppConfig);
  return {
    mode: mode === 'sheet' ? 'sheet' : 'offline',
    records: localRecords,
    config: { ...DEFAULT_CONFIG, ...localCfg },
    syncStatus: mode === 'sheet' ? 'error' : 'off',
    syncAt: '',
  };
}

export async function upsertRecords(
  mode: BackendMode,
  records: DowntimeRecord[],
  allLocal: DowntimeRecord[],
  user = ''
): Promise<UpsertResult> {
  writeLocal(LS_RECORDS, allLocal);
  const now = new Date().toISOString();

  if (mode === 'sheet') {
    const payload = records.map((r) => ({
      id: r.id,
      dp: r.dp,
      d: r.d,
      l: r.l,
      m: r.m,
      p: r.p,
      o: r.o,
      s: r.s,
      e: r.e,
      md: r.md,
      n: r.n,
      g: r.g || '',
      user: r.user || user || '',
      at: r.updatedAt || now,
    }));
    try {
      const res = await sheetPost({ action: 'upsert', records: payload });
      return { ok: true, n: records.length, conflicts: res.conflicts ?? [], at: res.at ?? {} };
    } catch {
      const q = readLocal<SheetOp[]>(LS_QUEUE, []);
      writeLocal(LS_QUEUE, [...q, { action: 'upsert', records: payload }]);
      return { ok: true, n: records.length, conflicts: [], at: {} };
    }
  }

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
      // ignore offline
    }
  }

  const at: Record<string, string> = {};
  for (const r of records) at[r.id] = now;
  return { ok: true, n: records.length, conflicts: [], at };
}

export async function softDeleteRecords(
  mode: BackendMode,
  ids: string[],
  allLocal: DowntimeRecord[],
  action: 'delete' | 'restore' = 'delete'
): Promise<void> {
  writeLocal(LS_RECORDS, allLocal);

  if (mode === 'sheet') {
    if (action === 'delete') {
      try {
        await sheetPost({ action: 'delete', ids });
      } catch {
        const q = readLocal<SheetOp[]>(LS_QUEUE, []);
        writeLocal(LS_QUEUE, [...q, { action: 'delete', ids }]);
      }
    } else {
      const restored = allLocal.filter((r) => ids.includes(r.id));
      if (restored.length) await upsertRecords('sheet', restored, allLocal);
    }
    return;
  }

  if (mode === 'turso') {
    await fetch('/api/records', {
      method: action === 'restore' ? 'PATCH' : 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids, action }),
    }).catch(() => undefined);
  }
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
  // shortcut: live SA2 Sheet config uses split flat keys (cfg|g, cfg|d|*, lb|*); avoid overwriting cfg|g with partial React schema until full flatCfg parity is wired
}

export async function resetSeedData(): Promise<DowntimeRecord[]> {
  const res = await fetch('/seed-normalized.json');
  const raw = (await res.json()) as Array<Record<string, unknown>>;
  const normalized = normalizeRecords(raw);
  writeLocal(LS_RECORDS, normalized);
  return normalized;
}
