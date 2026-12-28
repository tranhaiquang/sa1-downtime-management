'use client';

import { useAppShell } from '@/components/AppShell';
import { LayoutPage } from '@/features/layout/LayoutPage';

export function LayoutClient() {
  const { records, config, t, onSaveConfig } = useAppShell();
  return (
    <LayoutPage
      records={records}
      config={config}
      t={t}
      onSaveConfig={onSaveConfig}
    />
  );
}
