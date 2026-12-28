import { Suspense } from 'react';
import { QuickEntryClient } from './client';

export default function Page() {
  return (
    <Suspense>
      <QuickEntryClient />
    </Suspense>
  );
}
