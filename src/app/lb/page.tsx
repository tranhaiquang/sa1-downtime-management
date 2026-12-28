import { BalancingClient } from './client';

import { getMetrics } from '@/lib/metrics';
export default async function Page() {
  return <BalancingClient records={await getMetrics('lb')} />;
}
