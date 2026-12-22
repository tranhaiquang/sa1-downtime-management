/**
 * Full migration script for v1 Google Apps Script JSON dump -> Turso (3NF schema).
 * Usage:
 *   curl -s "<OLD_APPS_SCRIPT_EXEC_URL>" > export.json
 *   TURSO_DATABASE_URL=... TURSO_AUTH_TOKEN=... npx tsx scripts/migrate-sheet.ts export.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@libsql/client';
import {
  buildDimensionSeedStatements,
  buildUpsertRecordStatements,
  normalizeRecord,
  type RawRecord,
} from '../api/_lib/normalize.js';

const file = process.argv[2];
if (!file) {
  console.error('Usage: npx tsx scripts/migrate-sheet.ts <export.json>');
  process.exit(1);
}
const url = process.env.TURSO_DATABASE_URL;
if (!url) {
  console.error('Missing TURSO_DATABASE_URL in environment.');
  process.exit(1);
}

const db = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });

function flattenCfg(config: { cfg?: Record<string, unknown>; lb?: Record<string, Record<string, unknown>> }) {
  const out: Record<string, unknown> = {};
  if (config.cfg) {
    const g: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(config.cfg)) {
      if (k !== 'depts') g[k] = v;
    }
    out['cfg|g'] = g;
    const depts = (config.cfg.depts as Record<string, unknown>) ?? {};
    for (const [d, v] of Object.entries(depts)) out[`cfg|d|${d}`] = v;
  }
  if (config.lb) {
    for (const [d, x] of Object.entries(config.lb)) {
      for (const [k, v] of Object.entries(x || {})) {
        if (k === '_models' && v && typeof v === 'object') {
          for (const [m, mv] of Object.entries(v as Record<string, unknown>)) out[`lb|${d}|M|${m}`] = mv;
        } else if (k === '_map' && v && typeof v === 'object') {
          for (const [l, lv] of Object.entries(v as Record<string, unknown>)) out[`lb|${d}|map|${l}`] = lv;
        } else {
          out[`lb|${d}|L|${k}`] = v;
        }
      }
    }
  }
  return out;
}

async function main() {
  const schemaSql = fs.readFileSync(path.resolve('db/schema.sql'), 'utf-8');
  await db.executeMultiple(schemaSql);

  await db.batch(buildDimensionSeedStatements(), 'write');

  const dump = JSON.parse(fs.readFileSync(path.resolve(file), 'utf-8')) as {
    records?: RawRecord[];
    config?: { cfg?: Record<string, unknown>; lb?: Record<string, Record<string, unknown>> };
  };
  const now = new Date().toISOString();
  const records = dump.records ?? [];

  const recStmts = records.flatMap((r, idx) =>
    buildUpsertRecordStatements(normalizeRecord(r, `v1-${idx}`, 'sheet-migration', now), 'update')
  );

  for (let i = 0; i < recStmts.length; i += 100) {
    await db.batch(recStmts.slice(i, i + 100), 'write');
  }

  const flat = dump.config ? flattenCfg(dump.config) : {};
  const cfgStmts = Object.entries(flat).map(([key, val]) => ({
    sql: `INSERT INTO config_kv (key, json_value, updated_at, user_name)
          VALUES (?, ?, ?, 'sheet-migration')
          ON CONFLICT(key) DO UPDATE SET json_value=excluded.json_value, updated_at=excluded.updated_at`,
    args: [key, JSON.stringify(val), now],
  }));
  if (cfgStmts.length) await db.batch(cfgStmts, 'write');

  console.log(`Migrated ${records.length} records and ${cfgStmts.length} config keys from ${file}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
