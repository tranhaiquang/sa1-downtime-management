import { readFileSync } from 'node:fs';
import { getDb } from '../src/lib/db.js';
import { buildDimensionSeedStatements } from '../src/lib/normalize.js';

// Provision the application schema without importing historical downtime records.
const db = getDb();
try {
  await db.executeMultiple(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  await db.batch(buildDimensionSeedStatements('ignore'), 'write');
  await db.execute('SELECT * FROM records_v LIMIT 0');
  await db.execute('SELECT key, json_value FROM config_kv LIMIT 0');
  console.log('SA1 schema and reference data ready.');
} finally {
  db.close();
}
