import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@libsql/client';
import {
  buildDimensionSeedStatements,
  buildUpsertRecordStatements,
  normalizeRecord,
  type RawRecord,
} from '../api/_lib/normalize.js';

const url = process.env.TURSO_DATABASE_URL;
if (!url) {
  console.error('Missing TURSO_DATABASE_URL in environment.');
  process.exit(1);
}

const db = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });

async function main() {
  const schemaPath = path.resolve('db/schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
  await db.executeMultiple(schemaSql);

  const dimStmts = buildDimensionSeedStatements();
  await db.batch(dimStmts, 'write');

  const normalizedPath = path.resolve('public/seed-normalized.json');
  const seedPath = fs.existsSync(normalizedPath) ? normalizedPath : path.resolve('public/seed.json');
  const raw = JSON.parse(fs.readFileSync(seedPath, 'utf-8')) as RawRecord[];
  const now = new Date().toISOString();

  const stmts = raw.flatMap((r, idx) => {
    const fallbackId = `seed-${r.dp || 'CS'}-${r.d || '0'}-${r.l || '0'}-${r.s || '0'}-${idx}`;
    const rec = normalizeRecord(r, fallbackId, 'seed-migration', now);
    return buildUpsertRecordStatements(rec, 'ignore');
  });

  // Execute in chunks of 100 for safe Turso batch size
  for (let i = 0; i < stmts.length; i += 100) {
    await db.batch(stmts.slice(i, i + 100), 'write');
  }
  console.log(`Seeded ${dimStmts.length} dimension rows and migrated ${raw.length} records from ${path.basename(seedPath)} into Turso.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
