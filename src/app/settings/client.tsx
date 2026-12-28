'use client';

import { useAppShell } from '@/components/AppShell';
import { SettingsPage } from '@/features/settings/SettingsPage';

export function SettingsClient() {
  const { config, records, dbConfigured, dbConnected, dbError, t, onSaveConfig, demo } = useAppShell();
  return (
    <SettingsPage
      demo={demo}
      config={config}
      records={records}
      dbConfigured={dbConfigured}
      dbConnected={dbConnected}
      dbError={dbError}
      t={t}
      onSaveConfig={onSaveConfig}
    />
  );
}
