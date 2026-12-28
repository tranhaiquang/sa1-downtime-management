import { AnalyticsClient } from './client';

import { getMetrics } from '@/lib/metrics';
export default async function Page() {
  return <AnalyticsClient records={await getMetrics('analytics')} />;
}
