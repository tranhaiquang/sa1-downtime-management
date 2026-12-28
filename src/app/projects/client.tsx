'use client';

import { useAppShell } from '@/components/AppShell';
import { ProjectsPage } from '@/features/projects/ProjectsPage';

export function ProjectsClient() {
  const { config, t, onSaveConfig } = useAppShell();
  return <ProjectsPage config={config} t={t} onSaveConfig={onSaveConfig} />;
}
