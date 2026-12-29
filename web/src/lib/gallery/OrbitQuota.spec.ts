import OrbitQuota from '#lib/gallery/OrbitQuota.svelte';
import { test } from '#test/unit/fixtures.ts';
import { expect } from 'vitest';
import { render } from 'vitest-browser-svelte';

test('admin storage shows decimal plan capacity and deducts reservations', async ({ data }) => {
  const user = {
    ...data.user,
    orbitPlan: 'Standard',
    quotaSizeInBytes: 20e9,
    quotaUsageInBytes: 3.2e9,
    orbitReservedBytes: 8e8,
  };
  const { baseElement } = await render(OrbitQuota, { user, detail: true });
  expect(baseElement.textContent).toContain('Standard');
  expect(baseElement.textContent).toContain('3.2 GB / 20 GB');
  expect(baseElement.textContent).toContain('16 GB');
  expect(baseElement.querySelector('progress')?.value).toBeCloseTo(0.16);
});
test('a Free plan with retained data has a finite zero meter', async ({ data }) => {
  const user = { ...data.user, orbitPlan: 'Free', quotaSizeInBytes: 0, quotaUsageInBytes: 1e9, orbitReservedBytes: 0 };
  const { baseElement } = await render(OrbitQuota, { user, detail: true });
  expect(baseElement.textContent).toContain('1 GB / 0 GB');
  expect(baseElement.querySelector('progress')?.value).toBe(0);
});
test('legacy server values are hidden if the plan is unknown', async ({ data }) => {
  const user = { ...data.user, quotaSizeInBytes: 1.8e12 };
  const { baseElement } = await render(OrbitQuota, { user });
  expect(baseElement.textContent).not.toContain('GB');
});
