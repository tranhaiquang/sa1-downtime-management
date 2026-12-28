'use client';

import { useAppShell } from '@/components/AppShell';

export default function PageError({ reset }: { reset: () => void }) {
  const { t } = useAppShell();
  return (
    <div role="alert" className="flex items-center gap-4 p-4">
      {t.records.error}
      <button type="button" className="min-h-11 bg-brand px-4 text-white hover:bg-brand-hover" onClick={reset}>
        {t.common.refresh}
      </button>
    </div>
  );
}
