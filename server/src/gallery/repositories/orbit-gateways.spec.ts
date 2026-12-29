import { decimal, matches, mode, providers, verify, type Order } from 'src/gallery/repositories/orbit-gateways.js';

describe('Orbit payments', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  it('handles exact BDT amounts and refuses malformed or fractional minor units', () => {
    expect(decimal('2500')).toBe('25.00');
    expect(decimal('9')).toBe('0.09');
    expect(matches('25.0', '2500')).toBe(true);
    for (const value of ['25.001', '24.99', '25e0', '-25', 'nan', '']) expect(matches(value, '2500')).toBe(false);
  });
  it.each(providers)('disables %s without credentials', (provider) => {
    vi.stubEnv('ORBIT_' + provider.toUpperCase() + '_MODE', 'off');
    expect(mode(provider)).toBe('off');
  });
  it.each(providers)('only accepts a matching verified %s payment', async (provider) => {
    const key = 'ORBIT_' + provider.toUpperCase() + '_';
    vi.stubEnv(key + 'MODE', 'sandbox');
    for (const field of [
      'USERNAME',
      'PASSWORD',
      'APP_KEY',
      'APP_SECRET',
      'HASH_KEY',
      'MERCHANT_ID',
      'STORE_ID',
      'STORE_PASSWORD',
    ])
      vi.stubEnv(key + field, 'test');
    const order: Order = {
      provider,
      id: 'order',
      code: 'lite',
      mode: 'sandbox',
      amount: '2500',
      owner: 'owner',
      months: 1,
      external: 'external',
    };
    const params = { status: 'success', paymentID: 'external', val_id: 'test' };
    const payload = {
      id_token: 'token',
      token: 'token',
      paymentId: 'external',
      transactionStatus: 'Completed',
      currency: 'BDT',
      amount: '25.00',
      trxId: 'test',
      status: 'VALID',
      tran_id: 'order',
      risk_level: '0',
      bank_tran_id: 'test',
      Status: 'Success',
      MerchantTransactionId: 'order',
      EpsTransactionId: 'external',
      TotalAmount: '25.00',
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json(payload)),
    );
    expect(await verify(order, params)).toBe(provider === 'eps' ? 'external' : 'test');
    expect(await verify({ ...order, amount: '3900' }, params)).toBeUndefined();
    expect(await verify({ ...order, external: 'other' }, { ...params, val_id: 'test', paymentID: 'wrong' })).toBe(
      provider === 'sslcommerz' ? 'test' : undefined,
    );
  });
});
