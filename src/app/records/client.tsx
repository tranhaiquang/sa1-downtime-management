'use client';

import { useAppShell } from '@/components/AppShell';
import { RecordsPage } from '@/features/records/RecordsPage';

export function RecordsClient() {
  const { records, t, lang, onSaveRecord, onDeleteRecord } = useAppShell();
  return (
    <RecordsPage
      records={records}
      t={t}
      lang={lang}
      onAdd={onSaveRecord}
      onDelete={onDeleteRecord}
    />
  );
}
