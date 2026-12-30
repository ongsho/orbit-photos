import RailStorage from '#lib/components/shared-components/side-bar/rail-storage.svelte';
import { authManager } from '#lib/managers/auth-manager.svelte.ts';
import { test } from '#test/unit/fixtures.ts';
import { expect } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';

for (const [capacity, used] of [
  [0, 0],
  [10_000_000_000, 4_000_000_000],
  [20_000_000_000, 21_000_000_000],
]) {
  test(`compact storage uses plan limit ${capacity} instead of legacy quota`, async ({ data, api }) => {
    data.user.isAdmin = false;
    data.user.quotaSizeInBytes = 999_999;
    data.storage.diskSizeRaw = capacity;
    data.storage.diskUseRaw = used;
    await authManager.load();
    await render(RailStorage);
    const icon = page.getByTestId('rail-storage');
    await expect.element(icon).toHaveAttribute('title', 'storage_usage');
    await expect.element(icon).toHaveAttribute('data-used', String(used));
    await expect.element(icon).toHaveAttribute('data-available', String(capacity));
    await expect.element(page.getByRole('img', { name: 'storage' })).toBeInTheDocument();
    expect(api.getStorage).toHaveBeenCalled();
  });
}
