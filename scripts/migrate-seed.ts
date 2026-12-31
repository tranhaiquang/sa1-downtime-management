import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@libsql/client';
import { buildDimensionSeedStatements } from '../src/lib/normalize.js';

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

  console.log(`Updated ${dimStmts.length} reference rows.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
