import { expect, test } from '@playwright/test';

test('batch write, version conflict, delete and restore', async ({ request }) => {
  const url = '/api/records';
  const row = { id: 'version-test', dp: 'CS', d: '2026-12-01', l: 'F01', s: '23:55', e: '0:05', md: 'T1' };
  const save = async (record: typeof row) => (await request.post(url, { data: { records: [record] } })).json();
  const first = await save(row);
  expect(first.n).toBe(1);
  const edit = { ...row, updatedAt: first.at[row.id], n: 'edited' };
  expect((await save(edit)).n).toBe(1);
  expect((await save(edit)).conflicts).toEqual([row.id]);
  const data = { ids: [row.id] };
  expect((await request.delete(url, { data })).ok()).toBeTruthy();
  expect(await (await request.get(`${url}?q=edited&page=1`)).json()).toMatchObject({ total: 0 });
  expect((await request.patch(url, { data })).ok()).toBeTruthy();
  expect(await (await request.get(`${url}?q=edited&page=1`)).json()).toMatchObject({ total: 1 });
  expect((await request.get(`${url}?page=-1`)).status()).toBe(400);
});

test('import spans two batches and pages', async ({ page }) => {
  await page.goto('/records');
  const rows = Array.from({ length: 51 }, (_, i) => `2026-12-02,CS,F02,08:00,08:10,T1,fixture${i}`);
  await page.locator('input[type=file]').setInputFiles({
    name: 'records.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(['date,dp,line,start,end,mode,note', ...rows].join('\n')),
  });
  await expect(page.getByText(/Đã nhập: 51\/51/)).toBeVisible({ timeout: 15000 });
  await page.getByRole('searchbox').fill('fixture');
  await expect(page.getByRole('tab').first()).toContainText('(51)');
  await page.getByRole('button', { name: 'Trang sau' }).click();
  await expect(page.locator('tbody tr')).toHaveCount(1);
  await page.getByRole('button', { name: 'Trang trước' }).click();
  await expect(page.locator('tbody tr')).toHaveCount(50);
  await page.getByRole('tab').last().click();
  await expect(page.locator('main ul li').first()).toBeVisible();
});

test('all modules load', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  for (const path of [
    '/',
    '/input',
    '/analytics',
    '/records',
    '/andon',
    '/autocut',
    '/lb',
    '/projects',
    '/layout',
    '/settings',
  ]) {
    expect((await page.goto(path))?.status()).toBe(200);
    await expect(page.locator('h1').first()).toBeVisible();
  }
  expect(errors).toEqual([]);
});
