export type Plan = {
  code: string;
  name: string;
  months: number;
  capacity: number;
  amount: number | string;
  currency: string;
  upload: boolean;
};
export type Rights = {
  plan: { code: string; name: string };
  subscription: { status: string; expiresAt: string | null };
  storage: { usedBytes: number; limitBytes: number; reservedBytes: number; availableBytes: number };
  features: { cloudUpload: boolean; cloudSync: boolean };
};
export type Receipt = {
  reference: string;
  plan: string;
  paid_at: string;
  valid_until: string;
  months: number;
  amount: string;
  currency: string;
};
export function money(p: Pick<Plan, 'amount' | 'currency'>) {
  const v = String(p.amount).padStart(3, '0');
  return p.currency + ' ' + v.slice(0, -2) + (v.endsWith('00') ? '' : '.' + v.slice(-2));
}
export function meter({ usedBytes, reservedBytes, limitBytes }: Rights['storage']) {
  const used = limitBytes > 0 ? Math.min(100, (100 * usedBytes) / limitBytes) : 0;
  const pending = limitBytes > 0 ? Math.min(100 - used, (100 * reservedBytes) / limitBytes) : 0;
  return { used, pending };
}
export function amountMinor(input: string, digits = 2) {
  const [whole, part = ''] = input.split('.', 2);
  if (!/^\d+(\.\d+)?$/.test(input) || part.length > digits) return;
  const n = Number(whole + part.padEnd(digits, '0'));
  if (Number.isSafeInteger(n) && n > 0) return n;
}
export function decimal(input: number | string, digits = 2) {
  const v = String(input).padStart(digits + 1, '0');
  const part = v.slice(-digits).replace(/0+$/, '');
  return v.slice(0, -digits) + (part ? '.' + part : '');
}
/** A price for display, such as ৳39 or ৳৩৯. Amounts arrive as integer minor units. */
export function priceLabel({ amount, currency }: Pick<Plan, 'amount' | 'currency'>, bn = false) {
  const minor = BigInt(amount);
  const digits = new Intl.NumberFormat(bn ? 'bn-BD' : 'en');
  const cents = minor % 100n;
  const symbol = new Intl.NumberFormat('en', { style: 'currency', currency, currencyDisplay: 'narrowSymbol' })
    .formatToParts(0)
    .find((part) => part.type === 'currency')?.value;
  // bn-BD puts the symbol last, but prices in Bangladesh are written ৳৩৯.
  const suffix = cents === 0n ? '' : '.' + (cents < 10n ? digits.format(0) : '') + digits.format(cents);
  return symbol + digits.format(minor / 100n) + suffix;
}
export function gigabytes(bytes: number, bn = false, maximumFractionDigits = 3) {
  return new Intl.NumberFormat(bn ? 'bn-BD' : 'en', { maximumFractionDigits }).format(bytes / 1e9) + ' GB';
}
/** The smallest paid plan of a term that holds `bytes`. */
export function smallestFit(plans: Plan[], bytes: number, months = 1) {
  return plans
    .filter((plan) => plan.upload && plan.months === months && plan.capacity >= bytes)
    .sort((a, b) => a.capacity - b.capacity)[0] as Plan | undefined;
}
