import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET() {
  try {
    const db = getDb();
    await db.execute('SELECT r.id, c.key, c.json_value FROM records_v r, config_kv c LIMIT 0');
    return NextResponse.json({
      ok: true,
      mode: 'turso',
      serverTime: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Database connection error' },
      { status: 500 }
    );
  }
}
