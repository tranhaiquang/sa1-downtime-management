import { Suspense } from 'react';
import { QuickEntryClient } from './client';

import { getMetrics } from '@/lib/metrics';
export default async function Page() {
  return (
    <Suspense>
      <QuickEntryClient records={await getMetrics('input')} />
    </Suspense>
  );
}
