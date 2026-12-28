import { defineConfig } from '@playwright/test';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const baseURL = 'http://127.0.0.1:3189';
const dir = (process.env.SA1_TEST_DIR ??= mkdtempSync(join(tmpdir(), 'sa1-test-')));

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  workers: 1,
  outputDir: join(dir, 'results'),
  use: { baseURL, channel: process.env.CI ? undefined : 'chrome' },
  webServer: {
    command: 'npm run migrate:schema && npm run start -- --hostname 127.0.0.1 --port 3189',
    url: `${baseURL}/api/health`,
    env: { TURSO_DATABASE_URL: pathToFileURL(join(dir, 'test.db')).href, TURSO_AUTH_TOKEN: '' },
    reuseExistingServer: false,
  },
});
