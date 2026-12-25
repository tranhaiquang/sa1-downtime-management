import { DEPTS, qLineKey } from './constants';
import type { DailyOutputPoint, Dept, DowntimeRecord } from './types';

const HEADER_ALIASES: Record<string, string> = {
  date: 'date', ngay: 'date', ngày: 'date',
  dp: 'dp', dept: 'dp', department: 'dp', 'bộ phận': 'dp', bo_phan: 'dp',
  line: 'line', l: 'line', chuyền: 'line', chuyen: 'line',
  actual: 'actual', output: 'actual', 'thực tế': 'actual', thuc_te: 'actual', 'sản lượng': 'actual',
  target: 'target', 'kế hoạch': 'target', ke_hoach: 'target', plan: 'target',
};

const DEPT_ALIASES: Record<string, Dept> = {
  cs: 'CS', stitching: 'Stitching', stt: 'Stitching', may: 'Stitching', 'may (stt)': 'Stitching',
  stockfitting: 'Stockfitting', stf: 'Stockfitting', 'ga de (stf)': 'Stockfitting',
  assembly: 'Assembly', assy: 'Assembly', ass: 'Assembly', 'go (assy)': 'Assembly', 'go (ass)': 'Assembly',
  autocut: 'Autocut', ac: 'Autocut',
};

function normHeader(v: unknown): string {
  return String(v ?? '').trim().toLowerCase().replace(/\s+/g, '_');
}

function normDate(v: unknown): string | null {
  if (v instanceof Date && !Number.isNaN(v.getTime())) return v.toISOString().slice(0, 10);
  const s = String(v ?? '').trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const dmy = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(s);
  if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  return null;
}

function normNum(v: unknown): number {
  if (typeof v === 'number') return Number.isFinite(v) ? v : NaN;
  return Number(String(v ?? '').replace(/,/g, '').trim());
}

/** Parses raw sheet rows (header row detected anywhere in first 5 rows) into DailyOutputPoint[]. */
export function parseOutputRows(rows: unknown[][]): { points: DailyOutputPoint[]; invalid: number } {
  let headerIdx = -1;
  let col: Record<string, number> = {};
  for (let i = 0; i < Math.min(rows.length, 5); i++) {
    const map: Record<string, number> = {};
    rows[i].forEach((cell, j) => {
      const key = HEADER_ALIASES[normHeader(cell)];
      if (key && !(key in map)) map[key] = j;
    });
    if ('date' in map && 'actual' in map) { headerIdx = i; col = map; break; }
  }
  if (headerIdx < 0) return { points: [], invalid: rows.filter((r) => r.some((c) => c != null && c !== '')).length };

  const byKey = new Map<string, DailyOutputPoint>();
  let invalid = 0;
  for (const row of rows.slice(headerIdx + 1)) {
    if (!row.some((c) => c != null && String(c).trim() !== '')) continue;
    const date = normDate(row[col.date]);
    const dpRaw = String(row[col.dp] ?? '').trim().toLowerCase();
    const dp = DEPT_ALIASES[dpRaw] ?? (DEPTS as string[]).find((d) => d.toLowerCase() === dpRaw);
    const line = qLineKey(String(row[col.line] ?? '').trim());
    const actual = normNum(row[col.actual]);
    const target = col.target != null ? normNum(row[col.target]) : NaN;
    if (!date || !dp || !line || !Number.isFinite(actual) || actual < 0 || !Number.isFinite(target) || target <= 0) {
      invalid++;
      continue;
    }
    byKey.set(`${date}|${dp}|${line}`, {
      date, line, dp: dp as Dept, actual, target,
      downtimeMin: 0,
      planPct: Math.round((actual / target) * 1000) / 10,
    });
  }
  return { points: [...byKey.values()].sort((a, b) => `${a.date}${a.dp}${a.line}`.localeCompare(`${b.date}${b.dp}${b.line}`)), invalid };
}

const REC_ALIASES: Record<string, string> = {
  date: 'date', ngay: 'date', ngày: 'date',
  dp: 'dp', dept: 'dp', department: 'dp', 'bộ phận': 'dp',
  line: 'line', l: 'line', chuyền: 'line',
  machine: 'm', m: 'm', 'số máy': 'm', may: 'm', máy: 'm',
  process: 'p', p: 'p', 'công đoạn': 'p', cong_doan: 'p', station: 'p',
  note: 'n', n: 'n', 'ghi_chú': 'n', ghi_chu: 'n',
  start: 's', s: 's', bắt_đầu: 's', bat_dau: 's', begin: 's',
  end: 'e', e: 'e', hoàn_thành: 'e', hoan_thanh: 'e', finish: 'e',
  model: 'model',
  mode: 'md', md: 'md', modecode: 'md',
};

function normTime(v: unknown): string | null {
  if (v instanceof Date && !Number.isNaN(v.getTime())) {
    return `${String(v.getHours()).padStart(2, '0')}:${String(v.getMinutes()).padStart(2, '0')}`;
  }
  if (typeof v === 'number' && v >= 0 && v < 1) {
    const mins = Math.round(v * 1440) % 1440;
    return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
  }
  const m = /^([01]?\d|2[0-3]):([0-5]\d)(?::\d{2})?$/.exec(String(v ?? '').trim());
  return m ? `${m[1].padStart(2, '0')}:${m[2]}` : null;
}

/** Parses downtime record rows (Excel/CSV) into records without id (caller assigns ids). */
export function parseRecordRows(rows: unknown[][]): { records: Array<Omit<DowntimeRecord, 'id'>>; invalid: number } {
  let headerIdx = -1;
  let col: Record<string, number> = {};
  for (let i = 0; i < Math.min(rows.length, 5); i++) {
    const map: Record<string, number> = {};
    rows[i].forEach((cell, j) => {
      const key = REC_ALIASES[normHeader(cell)];
      if (key && !(key in map)) map[key] = j;
    });
    if ('date' in map && 's' in map && 'e' in map) { headerIdx = i; col = map; break; }
  }
  if (headerIdx < 0) return { records: [], invalid: rows.filter((r) => r.some((c) => c != null && c !== '')).length };

  const out: Array<Omit<DowntimeRecord, 'id'>> = [];
  let invalid = 0;
  for (const row of rows.slice(headerIdx + 1)) {
    if (!row.some((c) => c != null && String(c).trim() !== '')) continue;
    const date = normDate(row[col.date]);
    const dpRaw = String(row[col.dp] ?? '').trim().toLowerCase();
    const dp = (col.dp != null ? DEPT_ALIASES[dpRaw] ?? (DEPTS as string[]).find((d) => d.toLowerCase() === dpRaw) : undefined) as Dept | undefined;
    const line = qLineKey(String(row[col.line] ?? '').trim());
    const s = normTime(row[col.s]); const e = normTime(row[col.e]);
    if (!date || !dp || !line || !s || !e) { invalid++; continue; }
    const val = (k: string) => (col[k] != null ? String(row[col[k]] ?? '').trim() : '');
    out.push({
      dp, d: date, l: line, m: val('m'), p: val('p'), o: '', s, e,
      md: val('md').toUpperCase(), n: val('n'), g: 'T1',
      model: val('model'), updatedAt: new Date().toISOString(), deletedAt: null,
    });
  }
  return { records: out, invalid };
}
