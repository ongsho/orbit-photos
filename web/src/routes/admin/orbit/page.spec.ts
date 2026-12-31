import { afterEach, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Page from './+page.svelte';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('issues only the requested plan, duration and quantity and displays the result once', async () => {
  const posts: unknown[] = [];
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  vi.stubGlobal('fetch', async (path: string, options?: RequestInit) => {
    if (path === '/api/server/features') return Response.json({ email: false });
    if (path === '/api/orbit/plans')
      return Response.json({
        config: { name: 'Orbit', currency: 'BDT' },
        gateways: [],
        plans: [{ name: 'Lite', code: 'lite', months: 1, upload: true, capacity: 1e10, amount: 2500, currency: 'BDT' }],
      });
    if (path === '/api/orbit/codes' && options?.method === 'POST') {
      posts.push(JSON.parse(String(options.body)));
      return Response.json({ code: 'lite', months: 3, codes: ['sample-a', 'sample-b'] });
    }
    throw new Error('Unexpected request');
  });
  const page = await render(Page);
  const submit = page.getByRole('button', { name: 'Generate codes' });
  await expect.element(submit).toBeVisible();
  await page.getByRole('combobox', { name: 'Duration' }).selectOptions('3');
  await page.getByRole('spinbutton', { name: 'Quantity' }).fill('2');
  await submit.click();
  expect(posts).toEqual([{ code: 'lite', months: 3, count: 2 }]);
  await expect.element(page.getByRole('textbox', { name: 'Generated codes' })).toHaveValue('sample-a\nsample-b');
  await expect.element(submit).toBeDisabled();
});
