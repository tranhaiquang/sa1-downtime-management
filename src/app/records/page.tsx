import { Suspense } from 'react';
import { RecordsClient } from './client';

import { getRecordPage, getServerData } from '@/lib/data';

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { dp, q, page } = await searchParams;
  const filters = { dp: typeof dp === 'string' ? dp : '', q: typeof q === 'string' ? q : '' };
  const index = Math.min(1e7, Math.max(1, Math.floor(Number(page)) || 1));
  const result = (await getServerData()).dbConnected ? await getRecordPage(filters, index)
    : { page: 1, size: 50, total: 0, records: [] };
  return (
    <Suspense>
      <RecordsClient result={result} />
    </Suspense>
  );
}
