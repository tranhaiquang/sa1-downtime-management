import { NextRequest, NextResponse } from 'next/server';
import { replaceDeptAction } from '@/lib/actions';
import { requireWriteAccess } from '@/lib/db';

export async function POST(req: NextRequest) {
  if (!requireWriteAccess(req)) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await req.json().catch(() => null)) as { dp?: string; records?: unknown; user?: string } | null;
  if (!body || typeof body.dp !== 'string' || !Array.isArray(body.records)) {
    return NextResponse.json({ ok: false, error: 'Invalid payload' }, { status: 400 });
  }
  const res = await replaceDeptAction(
    body.dp,
    body.records as Parameters<typeof replaceDeptAction>[1],
    body.user ?? ''
  );
  return NextResponse.json(res, { status: res.ok ? 200 : 400 });
}
