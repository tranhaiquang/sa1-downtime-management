import { getDb, handlePreflight, jsonError, requireWriteAccess, type ApiRequest, type ApiResponse } from './_lib/db.js';
import { buildUpsertRecordStatements, normalizeRecord } from './_lib/normalize.js';
import { IdsPayloadSchema, UpsertPayloadSchema } from './_lib/validate.js';

function mapRow(row: Record<string, unknown>) {
  return {
    id: String(row.id ?? ''),
    dp: String(row.dp ?? 'CS'),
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

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (handlePreflight(req, res)) return;

  const db = getDb();
  try {
    if (req.method === 'GET') {
      const clauses = ['deleted_at IS NULL'];
      const args: Array<string> = [];
      const dp = typeof req.query.dp === 'string' ? req.query.dp : '';
      const from = typeof req.query.from === 'string' ? req.query.from : '';
      const to = typeof req.query.to === 'string' ? req.query.to : '';
      const since = typeof req.query.since === 'string' ? req.query.since : '';

      if (dp) {
        clauses.push('dp = ?');
        args.push(dp);
      }
      if (from) {
        clauses.push('d >= ?');
        args.push(from);
      }
      if (to) {
        clauses.push('d <= ?');
        args.push(to);
      }
      if (since) {
        clauses.push('updated_at > ?');
        args.push(since);
      }

      const rs = await db.execute({
        sql: `SELECT * FROM records_v WHERE ${clauses.join(' AND ')} ORDER BY d DESC, s DESC`,
        args,
      });
      res.status(200).json({
        ok: true,
        records: rs.rows.map((r) => mapRow(r as unknown as Record<string, unknown>)),
        serverTime: new Date().toISOString(),
      });
      return;
    }

    if (!requireWriteAccess(req)) return jsonError(res, 401, 'Unauthorized');

    if (req.method === 'POST') {
      const parsed = UpsertPayloadSchema.safeParse(req.body);
      if (!parsed.success) return jsonError(res, 400, parsed.error.issues[0]?.message ?? 'Invalid payload');

      const { records, user } = parsed.data;
      const now = new Date().toISOString();
      const conflicts: string[] = [];
      const at: Record<string, string> = {};
      let n = 0;

      const ids = records.map((r) => r.id);
      const placeholders = ids.map(() => '?').join(',');
      const existingRs = await db.execute({
        sql: `SELECT id, updated_at, deleted_at FROM records WHERE id IN (${placeholders})`,
        args: ids,
      });
      const existing = new Map<string, { u: string; del: string | null }>();
      for (const row of existingRs.rows) {
        existing.set(String(row.id), {
          u: String(row.updated_at ?? ''),
          del: row.deleted_at ? String(row.deleted_at) : null,
        });
      }

      const statements = [];
      for (const r of records) {
        const cur = existing.get(r.id);
        if (r.at && (!cur || cur.del !== null || (cur.u && cur.u !== r.at))) {
          conflicts.push(r.id);
          continue;
        }
        const norm = normalizeRecord({ ...r, updatedAt: now }, r.id, user, now);
        statements.push(...buildUpsertRecordStatements(norm, 'update'));
        at[r.id] = now;
        n += 1;
      }

      if (statements.length) await db.batch(statements, 'write');
      res.status(200).json({ ok: true, n, conflicts, at });
      return;
    }

    if (req.method === 'DELETE' || req.method === 'PATCH') {
      const parsed = IdsPayloadSchema.safeParse(req.body);
      if (!parsed.success) return jsonError(res, 400, parsed.error.issues[0]?.message ?? 'Invalid payload');

      const { ids, user, action } = parsed.data;
      const now = new Date().toISOString();
      const isRestore = req.method === 'PATCH' && action === 'restore';
      const placeholders = ids.map(() => '?').join(',');

      const result = await db.execute({
        sql: isRestore
          ? `UPDATE records SET deleted_at = NULL, updated_at = ?, user_name = ? WHERE id IN (${placeholders})`
          : `UPDATE records SET deleted_at = ?, updated_at = ?, user_name = ? WHERE id IN (${placeholders})`,
        args: isRestore ? [now, user, ...ids] : [now, now, user, ...ids],
      });

      await db.execute({
        sql: `INSERT INTO audit_log (action, scope, payload, user_name, created_at) VALUES (?, ?, ?, ?, ?)`,
        args: [isRestore ? 'restore' : 'delete', `${ids.length} records`, JSON.stringify(ids), user, now],
      });

      res.status(200).json({ ok: true, n: result.rowsAffected });
      return;
    }

    jsonError(res, 405, 'Method not allowed');
  } catch (err) {
    jsonError(res, 500, err instanceof Error ? err.message : 'Server error');
  }
}
