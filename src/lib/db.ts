import { createClient, type Client } from '@libsql/client';

let cached: Client | null = null;

export function isDbConfigured(): boolean {
  return Boolean(process.env.TURSO_DATABASE_URL);
}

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

// Placeholder slot for future auth middleware (deferred per user decision).
export function requireWriteAccess(_req?: Request): boolean {
  return true;
}
