import { createClient, type Client } from '@libsql/client';

let cached: Client | null = null;

export function getDb(): Client {
  if (cached) return cached;
  const url = process.env.TURSO_DATABASE_URL;
  if (!url) {
    throw new Error('TURSO_DATABASE_URL is not configured');
  }
  cached = createClient({
    url,
    authToken: process.env.TURSO_AUTH_TOKEN,
  });
  return cached;
}

export interface ApiRequest {
  method?: string;
  query: Record<string, string | string[] | undefined>;
  body?: unknown;
}

export interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

export function jsonError(res: ApiResponse, status: number, error: string): void {
  res.status(status).json({ ok: false, error });
}

export function handlePreflight(req: ApiRequest, res: ApiResponse): boolean {
  res.setHeader('Content-Type', 'application/json');
  if (req.method === 'OPTIONS') {
    res.status(204).json({});
    return true;
  }
  return false;
}

// Placeholder slot for future auth middleware (deferred per user decision).
export function requireWriteAccess(_req: ApiRequest): boolean {
  return true;
}
