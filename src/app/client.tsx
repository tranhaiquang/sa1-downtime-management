'use client';

import { useAppShell } from '@/components/AppShell';
import { DashboardPage } from '@/features/dashboard/DashboardPage';

export function DashboardClient({ records }: { records: import('@/domain/types').MetricRow[] }) {
  const { config, loading, t, lang, viewDept, setViewDept } = useAppShell();
  return (
    <DashboardPage
      records={records}
      config={config}
      loading={loading}
      t={t}
      lang={lang}
      viewDept={viewDept}
      onChangeDept={setViewDept}
    />
  );
}
