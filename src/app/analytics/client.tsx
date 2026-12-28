'use client';

import { useAppShell } from '@/components/AppShell';
import { AnalyticsPage } from '@/features/analytics/AnalyticsPage';

export function AnalyticsClient() {
  const { records, config, t, viewDept, setViewDept, onSaveConfig } = useAppShell();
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
