import { authManager } from '#lib/managers/auth-manager.svelte.ts';
import { Route } from '#lib/route.ts';
import { test } from '#test/unit/fixtures.ts';
import { createRawSnippet } from 'svelte';
import { expect } from 'vitest';
import { render } from 'vitest-browser-svelte';
import OrbitAccount from './OrbitAccount.svelte';

test('shows plan and usage without scrolling through tabs and expands storage details', async ({ router }) => {
  await authManager.load();
  await router.goto(Route.orbitAccount());
  const screen = await render(OrbitAccount, {
    route: Route.orbitAccount(),
    bn: false,
    zone: 'Asia/Dhaka',
    children: createRawSnippet(() => ({ render: () => '<div>Plans</div>' })),
    rights: {
      plan: { code: 'lite', name: 'Lite' },
      subscription: { status: 'active', expiresAt: null },
      storage: { limitBytes: 10e9, usedBytes: 3e9, reservedBytes: 1e9, availableBytes: 6e9 },
      features: { cloudSync: true, cloudUpload: true },
    },
  });
  expect(screen.baseElement.querySelectorAll('button[aria-expanded="false"]')).toHaveLength(5);
  await expect.element(screen.getByText('Lite · Active')).toBeVisible();
  await expect.element(screen.getByText('3 GB / 10 GB')).toBeVisible();
  await screen.getByRole('button', { name: /Cloud storage/ }).click();
  await expect.element(screen.getByText('6 GB', { exact: true })).toBeVisible();
  await expect.element(screen.getByText('1 GB', { exact: true })).toBeVisible();
});
