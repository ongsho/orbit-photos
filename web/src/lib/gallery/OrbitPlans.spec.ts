import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import OrbitPlans from './OrbitPlans.svelte';
import type { Plan } from './orbit-plan.ts';

const plans: Plan[] = [1, 3].flatMap((months) => [
  { code: 'free', name: 'Free', months, capacity: 0, amount: 0, currency: 'BDT', upload: false },
  { code: 'lite', name: 'Lite', months, capacity: 10e9, amount: 2500 * months, currency: 'BDT', upload: true },
  { code: 'standard', name: 'Standard', months, capacity: 20e9, amount: 3900 * months, currency: 'BDT', upload: true },
]);
const base = { bn: false, plans, gateways: [], ready: true };

it('shows the API total for the chosen term', async () => {
  const screen = await render(OrbitPlans, base);
  await expect.element(screen.getByText('৳39')).toBeVisible();
  await screen.getByRole('radio', { name: '3 months' }).click();
  await expect.element(screen.getByText('৳117')).toBeVisible();
});

it('cannot start a payment while every gateway is off', async () => {
  const { baseElement } = await render(OrbitPlans, { ...base, canPay: true });
  expect(baseElement.querySelector('#checkout')).toBeNull();
  expect(baseElement.querySelector(':scope article button, :scope article a')).toBeNull();
  expect(baseElement.textContent).toContain('Online payment is not open yet.');
});

it('marks the smallest plan that holds the picked albums', async () => {
  const { baseElement } = await render(OrbitPlans, { ...base, need: 17.3e9 });
  expect(baseElement.querySelector(':scope article.marked h3')?.textContent).toContain('Standard');
});

it('keeps redemption in the signed-in account when EPS is off', async () => {
  const screen = await render(OrbitPlans, { ...base, canPay: true });
  const submit = screen.getByRole('button', { name: 'Activate with code' });
  await expect.element(submit).toBeDisabled();
  await screen.getByLabelText('Payment code').fill('test');
  await expect.element(submit).toBeEnabled();
});

it('selects EPS when it is available', async () => {
  const screen = await render(OrbitPlans, { ...base, canPay: true, gateways: [{ provider: 'eps', mode: 'sandbox' }] });
  await expect.element(screen.getByRole('combobox', { name: 'Pay with' })).toHaveValue('eps');
});
