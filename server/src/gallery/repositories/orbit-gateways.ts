import { createHmac } from 'node:crypto';
import { z } from 'zod';

export const providers = ['bkash', 'sslcommerz', 'eps'] as const;
export type Provider = (typeof providers)[number];
export type Order = {
  id: string;
  owner: string;
  provider: Provider;
  amount: string;
  code: string;
  months: number;
  mode: string;
  external: string | null;
};
type Customer = {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postcode: string;
  ip: string;
};
const keys = {
  bkash: ['USERNAME', 'PASSWORD', 'APP_KEY', 'APP_SECRET'],
  sslcommerz: ['STORE_ID', 'STORE_PASSWORD'],
  eps: ['USERNAME', 'PASSWORD', 'HASH_KEY', 'MERCHANT_ID', 'STORE_ID'],
};
const env = (provider: Provider, key: string) => process.env['ORBIT_' + provider.toUpperCase() + '_' + key] || '';
export function mode(provider: Provider) {
  const value = env(provider, 'MODE');
  if (provider === 'eps' && value === 'live' && env(provider, 'SANDBOX_VERIFIED') !== 'true') return 'off';
  return ['sandbox', 'live'].includes(value) && keys[provider].every((key) => env(provider, key)) ? value : 'off';
}

async function request(
  url: string,
  body?: Record<string, string | number> | URLSearchParams,
  headers: Record<string, string> = {},
) {
  const form = body instanceof URLSearchParams;
  const result = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json', ...headers },
    body: form ? body : JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
    redirect: 'error',
  });
  if (!result.ok) throw new Error('Gateway request failed');
  return z.record(z.string(), z.unknown()).parse(await result.json());
}
const text = (v: unknown) => z.string().min(1).max(4096).parse(v);
function redirect(provider: Provider, value: unknown, external: unknown) {
  const url = new URL(text(value));
  const domain = { bkash: 'bkash.com', eps: 'eps.com.bd', sslcommerz: 'sslcommerz.com' }[provider];
  if (url.protocol !== 'https:' || !(url.hostname === domain || url.hostname.endsWith('.' + domain)))
    throw new Error('Unexpected checkout host');
  return { url: url.href, external: text(external) };
}
export function decimal(minor: string) {
  if (!/^[0-9]+$/.test(minor)) throw new Error('Invalid price');
  const s = minor.padStart(3, '0');
  return s.slice(0, -2) + '.' + s.slice(-2);
}
export function matches(value: unknown, minor: string) {
  const match = /^(\d{1,16})(?:\.(\d{1,2}))?$/.exec(String(value));
  return !!match && BigInt(match[1] + (match[2] || '').padEnd(2, '0')) === BigInt(minor);
}

async function credentials(o: Order) {
  if (o.mode === 'off' || mode(o.provider) !== o.mode) throw new Error('Gateway disabled');
  const live = o.mode === 'live';
  const key = (name: string) => env(o.provider, name);
  const username = key('USERNAME'),
    password = key('PASSWORD');
  if (o.provider === 'bkash') {
    const base = 'https://tokenized.' + (live ? '' : 'sandbox.') + 'bka.sh/v2/tokenized-checkout/';
    const auth = await request(
      base + 'auth/grant-token',
      { app_key: key('APP_KEY'), app_secret: key('APP_SECRET') },
      { username, password },
    );
    return {
      base,
      headers: { Authorization: 'Bearer ' + text(auth.id_token), 'x-app-key': key('APP_KEY') } as Record<
        string,
        string
      >,
    };
  }
  if (o.provider === 'eps') {
    const base = 'https://' + (live ? '' : 'sandbox') + 'pgapi.eps.com.bd/v1/';
    const hash = (v: string) => createHmac('sha512', key('HASH_KEY')).update(v).digest('base64');
    const auth = await request(base + 'Auth/GetToken', { userName: username, password }, { 'x-hash': hash(username) });
    return {
      base: base + 'EPSEngine/',
      headers: { Authorization: 'Bearer ' + text(auth.token), 'x-hash': hash(o.id) } as Record<string, string>,
    };
  }
  return {
    base: 'https://' + (live ? 'securepay' : 'sandbox') + '.sslcommerz.com/',
    headers: {} as Record<string, string>,
  };
}
const store = () => ({ store_id: env('sslcommerz', 'STORE_ID'), store_passwd: env('sslcommerz', 'STORE_PASSWORD') });
export async function initiate(o: Order, c: Customer, origin: string) {
  const { base, headers } = await credentials(o);
  const callback = new URL('/api/orbit/return/' + o.id, origin).href;
  const failed = new URL('/account/subscription', origin).href;
  const amount = decimal(o.amount);
  if (o.provider === 'bkash') {
    const r = await request(
      base + 'payment/create',
      {
        mode: '0011',
        payerReference: c.phone,
        callbackURL: callback,
        amount,
        currency: 'BDT',
        intent: 'sale',
        merchantInvoiceNumber: o.id,
      },
      headers,
    );
    return redirect(o.provider, r.bkashURL, r.paymentId);
  }
  if (o.provider === 'sslcommerz') {
    const r = await request(
      base + 'gwprocess/v4/api.php',
      new URLSearchParams({
        ...store(),
        total_amount: amount,
        currency: 'BDT',
        tran_id: o.id,
        success_url: callback,
        ipn_url: callback,
        fail_url: failed,
        cancel_url: failed,
        cus_name: c.name,
        cus_email: c.email,
        cus_phone: c.phone,
        cus_add1: c.address,
        cus_city: c.city,
        cus_postcode: c.postcode,
        cus_country: 'Bangladesh',
        shipping_method: 'NO',
        product_name: o.code,
        product_category: 'Cloud storage',
        product_profile: 'non-physical-goods',
      }),
    );
    return redirect(o.provider, r.GatewayPageURL, r.sessionkey);
  }
  const r = await request(
    base + 'InitializeEPS',
    {
      merchantId: env('eps', 'MERCHANT_ID'),
      storeId: env('eps', 'STORE_ID'),
      CustomerOrderId: o.id,
      merchantTransactionId: o.id,
      transactionTypeId: 1,
      financialEntityId: 0,
      transitionStatusId: 0,
      totalAmount: amount,
      ipAddress: c.ip,
      version: '1',
      successUrl: callback,
      failUrl: failed,
      cancelUrl: failed,
      customerName: c.name,
      customerEmail: c.email,
      CustomerAddress: c.address,
      CustomerCity: c.city,
      CustomerState: c.city,
      CustomerPostcode: c.postcode,
      CustomerCountry: 'BD',
      CustomerPhone: c.phone,
    },
    headers,
  );
  return redirect(o.provider, r.RedirectURL, r.TransactionId);
}

export async function verify(o: Order, params: Record<string, unknown>) {
  if (!o.external) throw new Error('Incomplete order');
  const { base, headers } = await credentials(o);
  if (o.provider === 'bkash') {
    if (params.status !== 'success' || params.paymentID !== o.external) return;
    const r = await request(base + 'payment/execute', { paymentId: o.external }, headers);
    if (
      r.paymentId === o.external &&
      r.transactionStatus === 'Completed' &&
      r.currency === 'BDT' &&
      matches(r.amount, o.amount) &&
      (r.merchantInvoiceNumber === undefined || r.merchantInvoiceNumber === o.id)
    )
      return text(r.trxId);
  } else if (o.provider === 'sslcommerz') {
    const query = new URLSearchParams({ ...store(), val_id: text(params.val_id), format: 'json', v: '1' });
    const r = await request(base + 'validator/api/validationserverAPI.php?' + query);
    if (
      (r.status === 'VALID' || r.status === 'VALIDATED') &&
      r.tran_id === o.id &&
      r.currency === 'BDT' &&
      String(r.risk_level) === '0' &&
      matches(r.amount, o.amount)
    )
      return text(r.bank_tran_id);
  } else {
    const r = await request(
      base + 'CheckMerchantTransactionStatus?merchantTransactionId=' + encodeURIComponent(o.id),
      undefined,
      headers,
    );
    if (
      r.Status === 'Success' &&
      r.MerchantTransactionId === o.id &&
      r.EpsTransactionId === o.external &&
      matches(r.TotalAmount, o.amount) &&
      (r.Currency === undefined || r.Currency === 'BDT')
    )
      return text(r.EpsTransactionId);
  }
}
