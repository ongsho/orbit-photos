import { Injectable } from '@nestjs/common';
import { Kysely, sql } from 'kysely';
import { InjectKysely } from 'nestjs-kysely';
import type { Order } from 'src/gallery/repositories/orbit-gateways.js';
import type { DB } from 'src/schema/index.js';

@Injectable()
export class OrbitRepository {
  constructor(@InjectKysely() private db: Kysely<DB>) {}

  async originals() {
    return (
      await sql<{ path: string; bytes: string | null }>`SELECT a."originalPath" AS path, r.bytes::text FROM asset a
      LEFT JOIN orbit_reservation r ON r.id=a.id WHERE a."originalPath" LIKE 'upload/%' OR a."originalPath" LIKE 'library/%'
      UNION ALL SELECT path,NULL FROM asset_file WHERE path LIKE 'upload/%' OR path LIKE 'library/%'`.execute(this.db)
    ).rows;
  }

  async staleReservations() {
    const result = await sql`DELETE FROM orbit_reservation r WHERE NOT committed AND created<now()-interval '24 hours'
    AND NOT EXISTS (SELECT FROM asset WHERE id=r.id) AND NOT EXISTS (SELECT FROM asset_upload WHERE id=r.id)`.execute(
      this.db,
    );
    return result.numAffectedRows;
  }

  async plans(currency: string) {
    return (
      await sql<{
        code: string;
        name: string;
        capacity: number;
        amount: number;
        months: number;
        currency: string;
        upload: boolean;
      }>`SELECT code,name,capacity,amount,months,currency,upload FROM orbit_plan JOIN orbit_price ON code=plan
 WHERE enabled AND currency=${currency} ORDER BY months,capacity`.execute(this.db)
    ).rows;
  }

  async quotaMap(owners: string[]) {
    const quotas = new Map<
      string,
      { quotaSizeInBytes: number; quotaUsageInBytes: number; orbitReservedBytes: number; orbitPlan: string }
    >();
    if (owners.length === 0) return quotas;
    const { rows } = await sql<{ owner: string; name: string; capacity: string; used: string; reserved: string }>`
      SELECT u.owner,a.name,a.capacity,a.used,a.reserved
      FROM unnest(${owners}::uuid[]) AS u(owner)
      CROSS JOIN LATERAL orbit_access(u.owner) a`.execute(this.db);
    for (const row of rows)
      quotas.set(row.owner, {
        quotaSizeInBytes: Number(row.capacity),
        quotaUsageInBytes: Number(row.used),
        orbitReservedBytes: Number(row.reserved),
        orbitPlan: row.name,
      });
    return quotas;
  }

  async access(owner: string) {
    return (
      await sql<{
        code: string;
        name: string;
        capacity: number;
        upload: boolean;
        expires: Date | null;
        used: number;
        reserved: number;
      }>`SELECT * FROM orbit_access(${owner}::uuid)`.execute(this.db)
    ).rows[0];
  }

  async commit(id: string, owner: string, bytes: number) {
    return (
      (
        await sql`UPDATE orbit_reservation SET committed=true WHERE id=${id} AND owner=${owner}
 AND bytes=${bytes} AND NOT committed AND EXISTS(SELECT FROM asset WHERE id=${id} AND "ownerId"=${owner}) RETURNING id`.execute(
          this.db,
        )
      ).rows.length === 1
    );
  }

  async throttle(key: string, limit: number) {
    const result = await sql`INSERT INTO orbit_throttle VALUES(${key},1,now()+interval '15 minutes')
 ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN orbit_throttle.until_at<=now() THEN 1 ELSE orbit_throttle.hits+1 END,
 until_at=CASE WHEN orbit_throttle.until_at<=now() THEN excluded.until_at ELSE orbit_throttle.until_at END
 WHERE orbit_throttle.hits<${limit} OR orbit_throttle.until_at<=now() RETURNING hits`.execute(this.db);
    return result.rows.length > 0;
  }

  async challenge(email: string, name: string, purpose: string, digest: string) {
    await sql`DELETE FROM orbit_challenge WHERE expires<=now()`.execute(this.db);
    await sql`DELETE FROM orbit_throttle WHERE until_at<=now()`.execute(this.db);
    await sql`INSERT INTO orbit_challenge VALUES(${email},${purpose},${name},${digest},now()+interval '30 minutes')
 ON CONFLICT(email,purpose) DO UPDATE SET token=excluded.token,name=excluded.name,expires=excluded.expires`.execute(
      this.db,
    );
  }

  async consume(digest: string) {
    return (
      await sql<{
        email: string;
        name: string;
        purpose: string;
      }>`DELETE FROM orbit_challenge WHERE token=${digest} AND expires>now() RETURNING email,name,purpose`.execute(
        this.db,
      )
    ).rows[0];
  }

  async reset(id: string, password: string) {
    await this.db.transaction().execute(async (trx) => {
      await trx.updateTable('user').set({ password, shouldChangePassword: false }).where('id', '=', id).execute();
      await trx.deleteFrom('session').where('userId', '=', id).execute();
    });
  }

  async begin(o: Order) {
    await sql`INSERT INTO orbit_checkout(id,owner,provider,mode,code,amount,months) VALUES
 (${o.id},${o.owner},${o.provider},${o.mode},${o.code},${o.amount},${o.months})`.execute(this.db);
  }

  async attach(id: string, external: string) {
    await sql`UPDATE orbit_checkout SET external=${external} WHERE id=${id} AND external IS NULL`.execute(this.db);
  }

  async order(id: string) {
    return (
      await sql<Order>`SELECT id,owner,provider,mode,code,amount::text,months,external FROM orbit_checkout WHERE id=${id}
 AND verified IS NULL AND created>now()-interval '24 hours'`.execute(this.db)
    ).rows[0];
  }

  async issueCodes(issuer: string, plan: string, months: number, hashes: string[]) {
    const result = await sql`INSERT INTO orbit_payment_code(issuer,plan,months,digest)
      SELECT ${issuer},p.code,v.months,d FROM orbit_plan p JOIN orbit_price v ON v.plan=p.code
      CROSS JOIN unnest(${hashes}::text[]) d
      WHERE p.enabled AND p.upload AND p.code=${plan} AND v.months=${months} AND v.currency='BDT'`.execute(this.db);
    return result.numAffectedRows === BigInt(hashes.length);
  }

  async redeemCode(owner: string, hash: string) {
    return this.db.transaction().execute(async (trx) => {
      await trx.selectFrom('user').select('id').where('id', '=', owner).forUpdate().executeTakeFirstOrThrow();
      // Lock the code as well as the account. A second device or account must see the winner.
      const { rows } = await sql<{ id: string; plan: string; months: number; name: string }>`
        SELECT c.id,c.plan,c.months,p.name FROM orbit_payment_code c JOIN orbit_plan p ON c.plan=p.code
        WHERE c.digest=${hash} AND c.redeemed_at IS NULL AND c.expires_at>clock_timestamp()
        AND p.enabled AND p.upload FOR UPDATE OF c FOR SHARE OF p`.execute(trx);
      const code = rows[0];
      if (!code) return false;
      const result = await sql`WITH activated AS (
        INSERT INTO orbit_subscription(owner,plan,expires)
        VALUES (${owner},${code.plan},now()+make_interval(months=>${code.months}))
        ON CONFLICT(owner) DO UPDATE SET starts=now(),plan=excluded.plan,canceled=null,
        expires=(CASE WHEN orbit_subscription.canceled IS NULL THEN greatest(orbit_subscription.expires,now()) ELSE now() END)
         +make_interval(months=>${code.months})
        WHERE orbit_subscription.plan=excluded.plan OR orbit_subscription.canceled IS NOT NULL OR orbit_subscription.expires<=now()
        RETURNING expires)
        UPDATE orbit_payment_code SET redeemed_by=${owner},redeemed_at=now(),valid_until=activated.expires,plan_name=${code.name}
        FROM activated WHERE id=${code.id} RETURNING id`.execute(trx);
      return result.rows.length === 1;
    });
  }

  async receipts(owner: string) {
    return (
      await sql`SELECT reference,snapshot->>'name' AS plan,months,amount,currency,paid_at,valid_until
 FROM orbit_receipt WHERE owner=${owner}
 UNION ALL SELECT 'code:'||id,plan_name,months,0::bigint,'BDT',redeemed_at,valid_until
 FROM orbit_payment_code WHERE redeemed_by=${owner} ORDER BY paid_at DESC`.execute(this.db)
    ).rows;
  }

  async settle(
    owner: string,
    reviewer: string | null,
    reference: string,
    code: string,
    months: number,
    amount: number,
    currency: string,
    order?: Order,
  ) {
    return this.db.transaction().execute(async (trx) => {
      await trx.selectFrom('user').select('id').where('id', '=', owner).forUpdate().executeTakeFirstOrThrow();
      if (order) {
        const pending =
          await sql`UPDATE orbit_checkout SET verified=now(),transaction_id=${reference} WHERE id=${order.id} AND verified IS NULL RETURNING id`.execute(
            trx,
          );
        if (!pending.rows.length || order.mode !== 'live') return false;
      }
      const result =
        await sql`INSERT INTO orbit_receipt(reference,owner,reviewer,snapshot,amount,currency,months,valid_until)
 SELECT ${reference},${owner},${reviewer},to_jsonb(p),v.amount,v.currency,v.months,
 (CASE WHEN s.plan=p.code AND s.canceled IS NULL THEN greatest(s.expires,now()) ELSE now() END) + make_interval(months=>v.months)
 FROM orbit_plan p JOIN orbit_price v ON p.code=v.plan LEFT JOIN orbit_subscription s ON s.owner=${owner}
 WHERE p.enabled AND p.upload AND p.code=${code} AND v.months=${months} AND v.currency=${currency} AND v.amount=${amount}
 ON CONFLICT(reference) DO NOTHING RETURNING valid_until`.execute(trx);
      if (!result.rows.length) {
        if (order) throw new Error('Settlement needs review');
        return false;
      }
      await sql`INSERT INTO orbit_subscription(owner,plan,expires) SELECT owner,snapshot->>'code',valid_until FROM orbit_receipt
 WHERE reference=${reference} ON CONFLICT(owner) DO UPDATE SET starts=now(),expires=excluded.expires,plan=excluded.plan,canceled=null`.execute(
        trx,
      );
      return true;
    });
  }

  async changePlan(code: string, capacity: number, enabled: boolean, monthly: number, currency: string) {
    return this.db.transaction().execute(async (trx) => {
      const rows =
        await sql`UPDATE orbit_plan SET capacity=${capacity},enabled=${enabled} WHERE code=${code} AND code<>'free' RETURNING code`.execute(
          trx,
        );
      if (!rows.rows.length) return false;
      await sql`INSERT INTO orbit_price SELECT ${code},m,${currency},${monthly}::bigint*m FROM unnest(ARRAY[1,3,12]) m
 ON CONFLICT(plan,months,currency) DO UPDATE SET amount=excluded.amount`.execute(trx);
      return true;
    });
  }
}
