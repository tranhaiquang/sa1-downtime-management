'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { DEFAULT_CONFIG } from '@/domain/constants';
import type { DowntimeRecord, UpsertResult } from '@/domain/types';
import { getDb, requireWriteAccess } from './db';
import { buildUpsertRecordStatements, normalizeRecord } from './normalize';
import { ConfigPatchSchema, IdsPayloadSchema, ReplaceDeptSchema, UpsertPayloadSchema } from './validate';

export interface ActionError {
  ok: false;
  error: string;
}

export async function upsertRecordsAction(
  records: DowntimeRecord[],
  user = ''
): Promise<UpsertResult | ActionError> {
  if (!requireWriteAccess()) return { ok: false, error: 'Unauthorized' };
  const parsed = UpsertPayloadSchema.safeParse({
    records: records.map((r) => ({
      ...r,
      at: r.updatedAt,
    })),
    user,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid payload' };
  }

  try {
    const db = await getDb().transaction('write');
    try {
      const conflicts: string[] = [];
      const at: Record<string, string> = {};
      let n = 0;

      const ids = parsed.data.records.map((r) => r.id);
      if (new Set(ids).size !== ids.length) return { ok: false, error: 'Duplicate ID' };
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
      for (const r of parsed.data.records) {
        const cur = existing.get(r.id);
        if (cur && (cur.del !== null || cur.u !== r.at)) {
          conflicts.push(r.id);
          continue;
        }
        const now = new Date(Math.max(Date.now(), (Date.parse(cur?.u ?? '') || 0) + 1)).toISOString();
        const norm = normalizeRecord({ ...r, updatedAt: now }, r.id, parsed.data.user, now);
        statements.push(...buildUpsertRecordStatements(norm, 'update'));
        at[r.id] = now;
        n += 1;
      }

      if (statements.length) await db.batch(statements);
      await db.commit();
      revalidateTag('sa1-records', { expire: 0 });
      revalidatePath('/', 'layout');
      return { ok: true, n, conflicts, at };
    } finally {
      db.close();
    }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Database error' };
  }
}

export async function toggleRecordsDeletedAction(
  ids: string[],
  action: 'delete' | 'restore',
  user = ''
): Promise<{ ok: true; n: number } | ActionError> {
  if (!requireWriteAccess()) return { ok: false, error: 'Unauthorized' };
  const parsed = IdsPayloadSchema.safeParse({ ids, action, user });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid payload' };
  }

  try {
    const db = getDb();
    const now = new Date().toISOString();
    const isRestore = parsed.data.action === 'restore';
    const placeholders = parsed.data.ids.map(() => '?').join(',');

    const [result] = await db.batch(
      [
        {
          sql: isRestore
            ? `UPDATE records SET deleted_at = NULL, updated_at = ?, user_name = ? WHERE id IN (${placeholders})`
            : `UPDATE records SET deleted_at = ?, updated_at = ?, user_name = ? WHERE id IN (${placeholders})`,
          args: isRestore
            ? [now, parsed.data.user, ...parsed.data.ids]
            : [now, now, parsed.data.user, ...parsed.data.ids],
        },
        {
          sql: 'INSERT INTO audit_log (action, scope, payload, user_name, created_at) VALUES (?, ?, ?, ?, ?)',
          args: [
            isRestore ? 'restore' : 'delete',
            `${parsed.data.ids.length} records`,
            JSON.stringify(parsed.data.ids),
            parsed.data.user,
            now,
          ],
        },
      ],
      'write'
    );

    revalidateTag('sa1-records', { expire: 0 });
    revalidatePath('/', 'layout');
    return { ok: true, n: result.rowsAffected };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Database error' };
  }
}

export async function replaceDeptAction(
  dp: string,
  records: DowntimeRecord[],
  user = ''
): Promise<{ ok: true; n: number; backedUp: number } | ActionError> {
  if (!requireWriteAccess()) return { ok: false, error: 'Unauthorized' };
  const parsed = ReplaceDeptSchema.safeParse({ dp, records, user });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid payload' };
  }

  try {
    const ids = parsed.data.records.map((r) => r.id);
    if (new Set(ids).size !== ids.length || parsed.data.records.some((r) => r.dp !== dp)) {
      return { ok: false, error: 'Invalid department or duplicate ID' };
    }
    const db = await getDb().transaction('write');
    try {
      const now = new Date().toISOString();
      const collision = await db.execute({
        sql: 'SELECT 1 FROM records WHERE dept_code <> ? AND id IN (SELECT value FROM json_each(?)) LIMIT 1',
        args: [dp, JSON.stringify(ids)],
      });
      if (collision.rows.length) return { ok: false, error: 'ID belongs to another department' };
      const prev = await db.execute({
        sql: 'SELECT * FROM records_v WHERE dp = ? AND deleted_at IS NULL',
        args: [parsed.data.dp],
      });

      const stmts = [
        {
          sql: 'INSERT INTO audit_log (action, scope, payload, user_name, created_at) VALUES (?, ?, ?, ?, ?)',
          args: ['replaceDept', parsed.data.dp, JSON.stringify(prev.rows), parsed.data.user, now],
        },
        {
          sql: 'UPDATE records SET deleted_at = ?, updated_at = ? WHERE dept_code = ? AND deleted_at IS NULL',
          args: [now, now, parsed.data.dp],
        },
        ...parsed.data.records.flatMap((r) =>
          buildUpsertRecordStatements(
            normalizeRecord({ ...r, updatedAt: now }, r.id, parsed.data.user, now),
            'update'
          )
        ),
      ];

      await db.batch(stmts);
      await db.commit();
      revalidateTag('sa1-records', { expire: 0 });
      revalidatePath('/', 'layout');
      return { ok: true, n: parsed.data.records.length, backedUp: prev.rows.length };
    } finally {
      db.close();
    }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Database error' };
  }
}

export async function saveConfigPatchAction(
  set: Record<string, unknown>,
  del: string[] = [],
  user = '',
  base?: Partial<import('@/domain/types').AppConfig>
): Promise<{ ok: true; updated: number; deleted: number } | ActionError> {
  if (!requireWriteAccess()) return { ok: false, error: 'Unauthorized' };
  const parsed = ConfigPatchSchema.safeParse({ set, del, user });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid payload' };
  }

  try {
    const db = await getDb().transaction('write');
    try {
      if (base && parsed.data.set['cfg|g']) {
        const rs = await db.execute("SELECT json_value FROM config_kv WHERE key='cfg|g'");
        const stored = JSON.parse(String(rs.rows[0]?.json_value ?? '{}'));
        const current: Record<string, unknown> = { ...DEFAULT_CONFIG, ...stored };
        for (const [key, value] of Object.entries(parsed.data.set['cfg|g'] as object)) {
          const previous = JSON.stringify(base[key as keyof typeof base]);
          if (previous === JSON.stringify(value)) continue;
          if (previous !== JSON.stringify(current[key])) return { ok: false, error: 'CONFLICT' };
          stored[key] = value;
        }
        parsed.data.set['cfg|g'] = stored;
      }
      const now = new Date().toISOString();
      const stmts = [
        ...Object.entries(parsed.data.set).map(([key, val]) => ({
          sql: `INSERT INTO config_kv (key, json_value, updated_at, user_name)
              VALUES (?, ?, ?, ?)
              ON CONFLICT(key) DO UPDATE SET json_value=excluded.json_value, updated_at=excluded.updated_at, user_name=excluded.user_name`,
          args: [key, JSON.stringify(val), now, parsed.data.user],
        })),
        ...parsed.data.del.map((key) => ({
          sql: 'DELETE FROM config_kv WHERE key = ?',
          args: [key],
        })),
      ];

      if (stmts.length) await db.batch(stmts);
      await db.commit();
      revalidatePath('/', 'layout');
      return { ok: true, updated: Object.keys(parsed.data.set).length, deleted: parsed.data.del.length };
    } finally {
      db.close();
    }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Database error' };
  }
}
