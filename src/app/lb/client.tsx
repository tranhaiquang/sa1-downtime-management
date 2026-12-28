'use client';

import { useAppShell } from '@/components/AppShell';
import { BalancingPage } from '@/features/balancing/BalancingPage';

export function BalancingClient({ records }: { records: import('@/domain/types').MetricRow[] }) {
  const { config, t, onSaveConfig } = useAppShell();
  return (
    <BalancingPage
      records={records}
      config={config}
      t={t}
      onSaveConfig={onSaveConfig}
    />
  );
}
