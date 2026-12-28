'use client';

import { useAppShell } from '@/components/AppShell';
import { QuickEntryPage } from '@/features/quick-entry/QuickEntryPage';

export function QuickEntryClient() {
  const { records, config, t, lang, onSaveRecord } = useAppShell();
  return (
    <QuickEntryPage
      records={records}
      config={config}
      t={t}
      lang={lang}
      onSave={onSaveRecord}
    />
  );
}
