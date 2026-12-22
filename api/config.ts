import { getDb, handlePreflight, jsonError, requireWriteAccess, type ApiRequest, type ApiResponse } from './_lib/db.js';
import { ConfigPatchSchema } from './_lib/validate.js';

function unflatten(flat: Record<string, string>) {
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
        const depts = ((cfg.depts as Record<string, unknown>) ?? {});
        depts[p.slice(2).join('|')] = v;
        cfg.depts = depts;
      }
    } else if (p.length >= 4) {
      const [, dept, type, ...rest] = p;
      const name = rest.join('|');
      const bucket = (lb[dept] = lb[dept] ?? {});
      if (type === 'M') {
        const models = ((bucket._models as Record<string, unknown>) ?? {});
        models[name] = v;
        bucket._models = models;
      } else if (type === 'map') {
        const map = ((bucket._map as Record<string, unknown>) ?? {});
        map[name] = v;
        bucket._map = map;
      } else if (type === 'L') {
        bucket[name] = v;
      }
    }
  }
  return { cfg, lb };
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (handlePreflight(req, res)) return;
  const db = getDb();

  try {
    if (req.method === 'GET') {
      const rs = await db.execute('SELECT key, json_value FROM config_kv');
      const flat: Record<string, string> = {};
      for (const row of rs.rows) flat[String(row.key)] = String(row.json_value);
      res.status(200).json({ ok: true, ...unflatten(flat) });
      return;
    }

    if (req.method === 'PATCH') {
      if (!requireWriteAccess(req)) return jsonError(res, 401, 'Unauthorized');
      const parsed = ConfigPatchSchema.safeParse(req.body);
      if (!parsed.success) return jsonError(res, 400, parsed.error.issues[0]?.message ?? 'Invalid payload');

      const { set, del, user } = parsed.data;
      const now = new Date().toISOString();
      const stmts = [
        ...Object.entries(set).map(([key, val]) => ({
          sql: `INSERT INTO config_kv (key, json_value, updated_at, user_name)
                VALUES (?, ?, ?, ?)
                ON CONFLICT(key) DO UPDATE SET json_value=excluded.json_value, updated_at=excluded.updated_at, user_name=excluded.user_name`,
          args: [key, JSON.stringify(val), now, user],
        })),
        ...del.map((key) => ({
          sql: 'DELETE FROM config_kv WHERE key = ?',
          args: [key],
        })),
      ];

      if (stmts.length) await db.batch(stmts, 'write');
      res.status(200).json({ ok: true, updated: Object.keys(set).length, deleted: del.length });
      return;
    }

    jsonError(res, 405, 'Method not allowed');
  } catch (err) {
    jsonError(res, 500, err instanceof Error ? err.message : 'Config error');
  }
}
