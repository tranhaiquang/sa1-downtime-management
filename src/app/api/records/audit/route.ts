import { auditRecords } from '@/domain/validation';
import { getRecordsFromDb } from '@/lib/data';

export async function GET() {
  return Response.json({ issues: auditRecords(await getRecordsFromDb()) });
}
