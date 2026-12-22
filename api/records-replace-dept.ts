import { getDb, handlePreflight, jsonError, requireWriteAccess, type ApiRequest, type ApiResponse } from './_lib/db.js';
import { buildUpsertRecordStatements, normalizeRecord } from './_lib/normalize.js';
import { ReplaceDeptSchema } from './_lib/validate.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (handlePreflight(req, res)) return;
  if (req.method !== 'POST') return jsonError(res, 405, 'Method not allowed');
  if (!requireWriteAccess(req)) return jsonError(res, 401, 'Unauthorized');

  const parsed = ReplaceDeptSchema.safeParse(req.body);
  if (!parsed.success) return jsonError(res, 400, parsed.error.issues[0]?.message ?? 'Invalid payload');

  const { dp, records, user } = parsed.data;
  const db = getDb();
  const now = new Date().toISOString();

  try {
    const prev = await db.execute({
      sql: 'SELECT * FROM records_v WHERE dp = ? AND deleted_at IS NULL',
      args: [dp],
    });

    const stmts = [
      {
        sql: 'INSERT INTO audit_log (action, scope, payload, user_name, created_at) VALUES (?, ?, ?, ?, ?)',
        args: ['replaceDept', dp, JSON.stringify(prev.rows), user, now],
      },
      {
        sql: 'UPDATE records SET deleted_at = ?, updated_at = ? WHERE dept_code = ? AND deleted_at IS NULL',
        args: [now, now, dp],
      },
      ...records.flatMap((r) =>
        buildUpsertRecordStatements(normalizeRecord({ ...r, updatedAt: now }, r.id, user, now), 'update')
      ),
    ];

    await db.batch(stmts, 'write');
    res.status(200).json({ ok: true, n: records.length, backedUp: prev.rows.length });
  } catch (err) {
    jsonError(res, 500, err instanceof Error ? err.message : 'Replace department failed');
  }
}
