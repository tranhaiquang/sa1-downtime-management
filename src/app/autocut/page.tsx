import { AutocutClient } from './client';

import { getMetrics } from '@/lib/metrics';
export default async function Page() {
  return <AutocutClient records={await getMetrics('autocut')} />;
}
