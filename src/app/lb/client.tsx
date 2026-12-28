'use client';

import { useAppShell } from '@/components/AppShell';
import { BalancingPage } from '@/features/balancing/BalancingPage';

export function BalancingClient() {
  const { records, config, t, onSaveConfig } = useAppShell();
  return (
    <BalancingPage
      records={records}
      config={config}
      t={t}
      onSaveConfig={onSaveConfig}
    />
  );
}
