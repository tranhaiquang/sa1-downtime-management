'use client';

import { useAppShell } from '@/components/AppShell';
import { AndonPage } from '@/features/andon/AndonPage';

export function AndonClient() {
  const { records, t } = useAppShell();
  return <AndonPage records={records} t={t} />;
}
