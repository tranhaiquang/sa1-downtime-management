import { AndonClient } from './client';

import { getRecordsFromDb, getServerData } from '@/lib/data';
export default async function Page() {
  return <AndonClient records={(await getServerData()).dbConnected ? await getRecordsFromDb({ andon: true }) : []} />;
}
