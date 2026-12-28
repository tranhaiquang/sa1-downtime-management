'use client';

import { useAppShell } from '@/components/AppShell';
import { AutocutPage } from '@/features/autocut/AutocutPage';

export function AutocutClient({ records }: { records: import('@/domain/types').MetricRow[] }) {
  const { t } = useAppShell();
  return <AutocutPage records={records} t={t} />;
}
