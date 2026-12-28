import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getDb } from '../src/lib/db';
import { getRecordPage } from '../src/lib/data';
import { getMetrics } from '../src/lib/metrics';
import { computeKpis } from '../src/domain/analytics';

test('SQL summaries preserve event counts, overnight duration and pagination at scale', async () => {
  process.env.TURSO_DATABASE_URL = 'file::memory:';
  delete process.env.TURSO_AUTH_TOKEN;
  const db = getDb();
  try {
    await db.executeMultiple(readFileSync('db/schema.sql', 'utf8'));
    await db.executeMultiple(`
      INSERT INTO departments(code,name) VALUES ('CS','CS');
      INSERT INTO lines VALUES ('CS|F01','CS','F01');
    `);
    for (const [start, total] of [[1, 10000], [10001, 100000]]) {
      await db.execute(`WITH RECURSIVE seq(i) AS (SELECT ${start} UNION ALL SELECT i+1 FROM seq WHERE i<${total})
        INSERT INTO records(id,dept_code,line_id,work_date,start_time,end_time,updated_at)
        SELECT printf('%06d',i),'CS','CS|F01','2026-12-01','23:55','0:05','test' FROM seq`);
      const kpi = computeKpis(await getMetrics('analytics'));
      assert.equal(kpi.eventCount, total);
      assert.equal(kpi.totalMin, total * 10);
      const last = await getRecordPage({ dp: 'CS' }, total / 50);
      assert.equal(last.total, total);
      assert.equal(last.records.length, 50);
      assert.equal(last.records.at(-1)?.id, '000001');
    }
  } finally {
    db.close();
  }
});
