import { NextRequest, NextResponse } from 'next/server';
import { getRecordPage, getRecordsFromDb } from '@/lib/data';
import { requireWriteAccess } from '@/lib/db';
import { toggleRecordsDeletedAction, upsertRecordsAction } from '@/lib/actions';

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const filters = {
      dp: sp.get('dp') ?? undefined,
      from: sp.get('from') ?? undefined,
      to: sp.get('to') ?? undefined,
      since: sp.get('since') ?? undefined,
      q: sp.get('q') ?? undefined,
    };
    const page = Number(sp.get('page') ?? 1);
    const size = Number(sp.get('size') ?? 50);
    if (!Number.isSafeInteger(page) || page < 1 || page > 1e7 || !Number.isInteger(size) || size < 1 || size > 500) {
      return NextResponse.json({ ok: false, error: 'Invalid page or size' }, { status: 400 });
    }
    const result = sp.has('page') ? await getRecordPage(filters, page, size) : { records: await getRecordsFromDb(filters) };
    return NextResponse.json({
      ok: true,
      ...result,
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
