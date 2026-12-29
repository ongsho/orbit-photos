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
  const [whole, part = ''] = input.split('.');
  if (!/^\d+(\.\d+)?$/.test(input) || part.length > digits) return;
  const n = Number(whole + part.padEnd(digits, '0'));
  if (Number.isSafeInteger(n) && n > 0) return n;
}
export function decimal(input: number | string, digits = 2) {
  const v = String(input).padStart(digits + 1, '0');
  const part = v.slice(-digits).replace(/0+$/, '');
  return v.slice(0, -digits) + (part ? '.' + part : '');
}
