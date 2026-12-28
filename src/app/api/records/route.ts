import { NextRequest, NextResponse } from 'next/server';
import { getRecordsFromDb } from '@/lib/data';
import { requireWriteAccess } from '@/lib/db';
import { toggleRecordsDeletedAction, upsertRecordsAction } from '@/lib/actions';

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const records = await getRecordsFromDb({
      dp: sp.get('dp') ?? undefined,
      from: sp.get('from') ?? undefined,
      to: sp.get('to') ?? undefined,
      since: sp.get('since') ?? undefined,
    });
    return NextResponse.json({
      ok: true,
      records,
      serverTime: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!requireWriteAccess(req)) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await req.json().catch(() => null)) as { records?: unknown; user?: string } | null;
  if (!body || !Array.isArray(body.records)) {
    return NextResponse.json({ ok: false, error: 'Invalid payload' }, { status: 400 });
  }
  const res = await upsertRecordsAction(body.records as Parameters<typeof upsertRecordsAction>[0], body.user ?? '');
  return NextResponse.json(res, { status: res.ok ? 200 : 400 });
}

export async function DELETE(req: NextRequest) {
  if (!requireWriteAccess(req)) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await req.json().catch(() => null)) as { ids?: string[]; user?: string } | null;
  if (!body || !Array.isArray(body.ids)) {
    return NextResponse.json({ ok: false, error: 'Invalid payload' }, { status: 400 });
  }
  const res = await toggleRecordsDeletedAction(body.ids, 'delete', body.user ?? '');
  return NextResponse.json(res, { status: res.ok ? 200 : 400 });
}

export async function PATCH(req: NextRequest) {
  if (!requireWriteAccess(req)) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await req.json().catch(() => null)) as { ids?: string[]; action?: 'delete' | 'restore'; user?: string } | null;
  if (!body || !Array.isArray(body.ids)) {
    return NextResponse.json({ ok: false, error: 'Invalid payload' }, { status: 400 });
  }
  const res = await toggleRecordsDeletedAction(body.ids, body.action ?? 'restore', body.user ?? '');
  return NextResponse.json(res, { status: res.ok ? 200 : 400 });
}
