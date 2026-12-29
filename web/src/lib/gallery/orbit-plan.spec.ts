import { expect, it } from 'vitest';
import { amountMinor, decimal, meter, money } from './orbit-plan.ts';

it('preserves minor units and decimal GB without floating point multiplication', () => {
  expect(amountMinor('39.05')).toBe(3905);
  expect(amountMinor('25')).toBe(2500);
  expect(amountMinor('0.001')).toBeUndefined();
  expect(amountMinor('1e3')).toBeUndefined();
  expect(amountMinor('99999999999999999')).toBeUndefined();
  expect(amountMinor('10.5', 9)).toBe(10500000000);
  expect(decimal(10500000000, 9)).toBe('10.5');
  expect(money({ currency: 'BDT', amount: '5' })).toBe('BDT 0.05');
});
it('never divides by a free limit or renders beyond the meter', () => {
  const usage = { usedBytes: 12, limitBytes: 0, reservedBytes: 4, availableBytes: 0 };
  expect(meter(usage)).toEqual({ used: 0, pending: 0 });
  expect(meter({ ...usage, limitBytes: 10 })).toEqual({ used: 100, pending: 0 });
  expect(meter({ ...usage, limitBytes: 20 })).toEqual({ used: 60, pending: 20 });
});
