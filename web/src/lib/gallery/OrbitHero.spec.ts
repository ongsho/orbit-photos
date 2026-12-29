import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import OrbitHero from './OrbitHero.svelte';

it.each([
  { signedIn: false, canRegister: true, destination: '/register' },
  { signedIn: false, canRegister: false, destination: '/auth/login' },
  { signedIn: true, canRegister: true, destination: '/photos' },
])('links to $destination from the public gallery', async ({ signedIn, canRegister, destination }) => {
  const { baseElement } = await render(OrbitHero, { signedIn, canRegister, bn: false });
  expect(baseElement.querySelector('a')?.getAttribute('href')).toBe(destination);
});

it('lets visitors browse sample photos without leaving the landing page', async () => {
  const screen = await render(OrbitHero, { signedIn: false, canRegister: true, bn: false });
  await screen.getByRole('button', { name: 'Golden retriever' }).click();
  const dialog = screen.getByRole('dialog');
  await expect.element(dialog.getByRole('img', { name: 'Golden retriever' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Previous' }).click();
  await expect.element(dialog.getByRole('img', { name: 'A cabin on a mountain lake' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect.element(dialog).not.toBeInTheDocument();
});

it('cycles the lens preview and opens the selected photo', async () => {
  const screen = await render(OrbitHero, { signedIn: false, canRegister: false, bn: false });
  const next = screen.getByRole('button', { name: 'Next preview' });
  await screen.getByRole('button', { name: 'Previous preview' }).click();
  await expect
    .element(screen.getByRole('button', { name: 'Waves on a sandy beach' }))
    .toHaveAttribute('aria-pressed', 'true');
  await next.click();
  await next.click();
  await screen.getByRole('button', { name: 'Enlarge photo' }).click();
  const dialog = screen.getByRole('dialog');
  await expect.element(dialog.getByRole('img', { name: 'Golden retriever' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Close' }).click();
});
