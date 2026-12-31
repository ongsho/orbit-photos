import { Kysely, sql } from 'kysely';

export async function up(db: Kysely<any>): Promise<void> {
  await sql`CREATE TABLE orbit_payment_code (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    digest text NOT NULL UNIQUE,
    issuer uuid NOT NULL,
    plan text NOT NULL REFERENCES orbit_plan(code),
    months int NOT NULL CHECK(months IN (1,3,12)),
    issued_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL DEFAULT now()+interval '30 days',
    redeemed_by uuid, redeemed_at timestamptz, valid_until timestamptz, plan_name text,
    CHECK ((redeemed_by IS NULL AND redeemed_at IS NULL AND valid_until IS NULL AND plan_name IS NULL)
      OR (redeemed_by IS NOT NULL AND redeemed_at IS NOT NULL AND valid_until > redeemed_at AND plan_name IS NOT NULL))
  );
  CREATE INDEX orbit_code_history ON orbit_payment_code(redeemed_by,redeemed_at DESC) WHERE redeemed_by IS NOT NULL;
  CREATE TRIGGER orbit_code_final BEFORE UPDATE OR DELETE ON orbit_payment_code
    FOR EACH ROW WHEN (OLD.redeemed_at IS NOT NULL) EXECUTE FUNCTION orbit_immutable();`.execute(db);
}

export async function down(db: Kysely<any>): Promise<void> {
  await sql`DO $$ BEGIN IF EXISTS(SELECT FROM orbit_payment_code) THEN RAISE EXCEPTION 'Preserve issued codes'; END IF; END $$;
    DROP TABLE orbit_payment_code;`.execute(db);
}
