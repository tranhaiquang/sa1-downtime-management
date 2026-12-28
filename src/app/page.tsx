import { DashboardClient } from './client';

import { dashboardMetrics } from '@/lib/metrics';
export default async function Page() {
  return <DashboardClient records={await dashboardMetrics()} />;
}
