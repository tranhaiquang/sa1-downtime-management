'use client';

import { useAppShell } from '@/components/AppShell';
import { AutocutPage } from '@/features/autocut/AutocutPage';

export function AutocutClient() {
  const { records, t } = useAppShell();
  return <AutocutPage records={records} t={t} />;
}
