'use client';

import { useAppShell } from '@/components/AppShell';
import { AndonPage } from '@/features/andon/AndonPage';

export function AndonClient({ records }: { records: import('@/domain/types').DowntimeRecord[] }) {
  const { t } = useAppShell();
  return <AndonPage records={records} t={t} />;
}
