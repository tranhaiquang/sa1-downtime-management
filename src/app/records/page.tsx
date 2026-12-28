import { Suspense } from 'react';
import { RecordsClient } from './client';

export default function Page() {
  return (
    <Suspense>
      <RecordsClient />
    </Suspense>
  );
}
