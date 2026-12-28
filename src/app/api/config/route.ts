import { NextRequest, NextResponse } from 'next/server';
import { getConfigFromDb } from '@/lib/data';
import { saveConfigPatchAction } from '@/lib/actions';
import { requireWriteAccess } from '@/lib/db';

export async function GET() {
  try {
    const data = await getConfigFromDb();
    return NextResponse.json({ ok: true, ...data });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Config error' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  if (!requireWriteAccess(req)) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await req.json().catch(() => null)) as {
    set?: Record<string, unknown>;
    del?: string[];
    user?: string;
  } | null;
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ ok: false, error: 'Invalid payload' }, { status: 400 });
  }
  const res = await saveConfigPatchAction(body.set ?? {}, body.del ?? [], body.user ?? '');
  return NextResponse.json(res, { status: res.ok ? 200 : 400 });
}
