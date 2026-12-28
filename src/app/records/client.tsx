'use client';

import { useAppShell } from '@/components/AppShell';
import { RecordsPage } from '@/features/records/RecordsPage';

export function RecordsClient({ result }: { result: Awaited<ReturnType<typeof import('@/lib/data').getRecordPage>> }) {
  const { t, lang, onSaveRecord, onDeleteRecord } = useAppShell();
  return (
    <RecordsPage
      result={result}
      t={t}
      lang={lang}
      onAdd={onSaveRecord}
      onDelete={onDeleteRecord}
    />
  );
}
