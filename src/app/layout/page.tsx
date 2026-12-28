import { LayoutClient } from './client';

import { getMetrics } from '@/lib/metrics';
export default async function Page() {
  return <LayoutClient records={await getMetrics('layout')} />;
}
