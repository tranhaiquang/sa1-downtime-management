'use client';

import { useAppShell } from '@/components/AppShell';
import { LayoutPage } from '@/features/layout/LayoutPage';

export function LayoutClient({ records }: { records: import('@/domain/types').MetricRow[] }) {
  const { config, t, onSaveConfig } = useAppShell();
  return (
    <LayoutPage
      records={records}
      config={config}
      t={t}
      onSaveConfig={onSaveConfig}
    />
  );
}
