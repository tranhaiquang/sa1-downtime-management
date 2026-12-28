'use client';

import { useAppShell } from '@/components/AppShell';
import { AnalyticsPage } from '@/features/analytics/AnalyticsPage';

export function AnalyticsClient({ records }: { records: import('@/domain/types').MetricRow[] }) {
  const { config, t, viewDept, setViewDept, onSaveConfig } = useAppShell();
  return (
    <AnalyticsPage
      records={records}
      config={config}
      t={t}
      viewDept={viewDept}
      onChangeDept={setViewDept}
      onSaveConfig={onSaveConfig}
    />
  );
}
