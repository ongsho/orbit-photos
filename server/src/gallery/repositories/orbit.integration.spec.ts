import { Kysely, PostgresDialect, sql } from 'kysely';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { OrbitRepository } from 'src/gallery/repositories/orbit.repository.js';
import type { DB } from 'src/schema/index.js';
import { down, up } from 'src/schema/migrations-gallery/1802400000000-Orbit.js';
import { up as upCodes } from 'src/schema/migrations-gallery/1802500000000-OrbitPaymentCodes.js';

// Run with the isolated database started by scripts/orbit-test.sh.
describe.skipIf(!process.env.ORBIT_TEST_SOCKET)('Orbit transactional gates', () => {
  const { Pool } = createRequire(import.meta.url)('pg');
  const db = new Kysely<DB>({
    dialect: new PostgresDialect({
      pool: new Pool({ host: process.env.ORBIT_TEST_SOCKET, user: 'postgres', database: 'postgres' }),
    }),
  });
  const repo = new OrbitRepository(db);
  const owner = randomUUID();
  const reserve = (bytes: number) =>
    sql`INSERT INTO asset_upload SELECT gen_random_uuid(),${owner},${bytes}`.execute(db);
  afterAll(async () => {
    await db.destroy();
  });
  it('blocks legacy conversion, enforces exact limits and preserves payment and transfer identity', async () => {
    await sql`CREATE TABLE "user"(id uuid primary key); CREATE TABLE asset(id uuid primary key,"ownerId" uuid); CREATE TABLE asset_upload(id uuid primary key,"ownerId" uuid,size bigint)`.execute(
      db,
    );
    await sql`INSERT INTO "user" VALUES(${owner})`.execute(db);
    await expect(db.transaction().execute(up)).rejects.toThrow(/reviewed migration/);
    await sql`DELETE FROM "user"`.execute(db);
    await db.transaction().execute(up);
    await db.transaction().execute(down);
    await db.transaction().execute(up);
    await db.transaction().execute(upCodes);
    await sql`INSERT INTO "user" VALUES(${owner})`.execute(db);
    expect((await repo.access(owner)).upload).toBe(false);
    await expect(reserve(1)).rejects.toMatchObject({ code: 'OP403' });
    const testOrder = {
      id: randomUUID(),
      owner,
      code: 'lite',
      months: 1,
      amount: '2500',
      provider: 'eps' as const,
      mode: 'sandbox',
      external: null,
    };
    await repo.begin(testOrder);
    await repo.attach(testOrder.id, 'test-payment');
    expect((await repo.order(testOrder.id)).external).toBe('test-payment');
    expect(await repo.settle(owner, null, 'eps:test', 'lite', 1, 2500, 'BDT', testOrder)).toBe(false);
    expect(await repo.order(testOrder.id)).toBeUndefined();
    expect((await repo.access(owner)).upload).toBe(false);
    expect(await repo.changePlan('free', 1000, true, 100, 'BDT')).toBe(false);
    expect(await repo.changePlan('lite', 10000000000, true, 2500, 'BDT')).toBe(true);
    expect((await repo.plans('BDT')).length).toBe(12);
    await repo.challenge('test@example.com', 'Name', 'register', 'digest');
    expect((await repo.consume('digest')).name).toBe('Name');
    expect(await repo.consume('digest')).toBeUndefined();
    expect(await repo.throttle('test', 1)).toBe(true);
    expect(await repo.throttle('test', 1)).toBe(false);
    expect(await repo.settle(owner, owner, 'bad', 'lite', 1, 1, 'BDT')).toBe(false);
    expect(await repo.settle(owner, owner, 'valid', 'lite', 1, 2500, 'BDT')).toBe(true);
    expect(await repo.settle(owner, owner, 'valid', 'lite', 1, 2500, 'BDT')).toBe(false);
    expect(await repo.receipts(owner)).toHaveLength(1);
    const other = randomUUID();
    await sql`INSERT INTO "user" VALUES(${other})`.execute(db);
    const limits = await repo.quotaMap([other, owner]);
    expect(limits.get(other)).toMatchObject({ orbitPlan: 'Free', quotaSizeInBytes: 0 });
    expect(limits.get(owner)).toMatchObject({ orbitPlan: 'Lite', quotaSizeInBytes: 10_000_000_000 });
    await sql`DELETE FROM "user" WHERE id=${other}`.execute(db);
    const before = (await repo.access(owner)).expires!;
    const live = { ...testOrder, id: randomUUID(), mode: 'live' };
    await repo.begin(live);
    await repo.attach(live.id, 'provider-checkout');
    const renew = () => repo.settle(owner, null, 'eps:confirmed', 'lite', 1, 2500, 'BDT', live);
    expect((await Promise.all([renew(), renew()])).sort()).toEqual([false, true]);
    expect((await repo.access(owner)).expires!.getTime()).toBeGreaterThan(before.getTime());
    expect(await repo.receipts(owner)).toHaveLength(2);
    await expect(sql`DELETE FROM orbit_receipt`.execute(db)).rejects.toThrow(/immutable/);
    const concurrent = await Promise.allSettled([reserve(6000000000), reserve(6000000000)]);
    expect(concurrent.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    await reserve(4000000000);
    await expect(reserve(1)).rejects.toMatchObject({ code: 'OP403' });
    await sql`DELETE FROM asset_upload WHERE size=4000000000`.execute(db);
    expect(Number((await repo.access(owner)).reserved)).toBe(6000000000);
    await expect(sql`INSERT INTO asset VALUES(gen_random_uuid(),${owner})`.execute(db)).rejects.toMatchObject({
      code: 'OP403',
    });
    const id = (
      await sql<{
        id: string;
      }>`WITH pending AS (DELETE FROM asset_upload RETURNING *) INSERT INTO asset SELECT id,"ownerId" FROM pending RETURNING id`.execute(
        db,
      )
    ).rows[0].id;
    expect(await repo.commit(id, owner, 3)).toBe(false);
    expect(await repo.commit(id, owner, 6000000000)).toBe(true);
    expect(await repo.commit(id, owner, 6000000000)).toBe(false);
    expect(Number((await repo.access(owner)).used)).toBe(6000000000);
    await sql`DELETE FROM asset`.execute(db);
    expect(Number((await repo.access(owner)).used)).toBe(0);
    await reserve(10);
    await sql`UPDATE orbit_subscription SET starts=now()-interval '2 days',expires=now()-interval '1 day'`.execute(db);
    await expect(
      sql`WITH pending AS (DELETE FROM asset_upload RETURNING *) INSERT INTO asset SELECT id,"ownerId" FROM pending`.execute(
        db,
      ),
    ).rejects.toMatchObject({ code: 'OP403' });
    await sql`DELETE FROM asset_upload`.execute(db);
    expect(Number((await repo.access(owner)).reserved)).toBe(0);
  }, 30000);
  it('redeems a code only once across accounts and preserves paid time', async () => {
    const other = randomUUID();
    await sql`INSERT INTO "user" VALUES(${other})`.execute(db);
    const digest = randomUUID();
    expect(await repo.issueCodes(owner, 'lite', 3, [digest])).toBe(true);
    const results = await Promise.all([owner, other].map((id) => repo.redeemCode(id, digest)));
    expect(results.filter(Boolean)).toHaveLength(1);
    const winner = results[0] ? owner : other;
    expect((await repo.access(winner)).code).toBe('lite');
    expect((await repo.receipts(winner)).some((row) => Number((row as { amount: unknown }).amount) === 0)).toBe(true);
    const before = (await repo.access(winner)).expires;
    expect(await repo.issueCodes(owner, 'lite', 1, ['renew', 'expired'])).toBe(true);
    expect(await repo.redeemCode(winner, 'renew')).toBe(true);
    expect(new Date((await repo.access(winner)).expires!).getTime()).toBeGreaterThan(new Date(before!).getTime());
    await sql`UPDATE orbit_payment_code SET expires_at=now()-interval '1 day' WHERE digest='expired'`.execute(db);
    expect(await repo.redeemCode(winner, 'expired')).toBe(false);
    expect(await repo.issueCodes(owner, 'free', 1, ['bad'])).toBe(false);
    expect(await repo.issueCodes(owner, 'pro', 1, ['switch'])).toBe(true);
    expect(await repo.redeemCode(winner, 'switch')).toBe(false);
  });
});
