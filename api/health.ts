import { getDb, handlePreflight, jsonError, type ApiRequest, type ApiResponse } from './_lib/db.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (handlePreflight(req, res)) return;
  if (req.method !== 'GET') return jsonError(res, 405, 'Method not allowed');

  try {
    const db = getDb();
    await db.execute('SELECT 1');
    res.status(200).json({ ok: true, mode: 'turso', serverTime: new Date().toISOString() });
  } catch (err) {
    jsonError(res, 500, err instanceof Error ? err.message : 'Database connection error');
  }
}
