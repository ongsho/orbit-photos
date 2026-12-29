import { Kysely, sql } from 'kysely';

export async function up(db: Kysely<any>): Promise<void> {
  await sql`LOCK TABLE "user" IN SHARE ROW EXCLUSIVE MODE;
DO $$ BEGIN
 IF EXISTS (SELECT FROM "user") THEN RAISE EXCEPTION 'Orbit requires a reviewed migration of existing accounts'; END IF;
END $$;
CREATE TABLE orbit_plan (
 code text PRIMARY KEY, name text NOT NULL, capacity bigint NOT NULL CHECK(capacity BETWEEN 0 AND 9007199254740991),
 enabled boolean NOT NULL DEFAULT true, upload boolean NOT NULL,
 CHECK (code <> 'free' OR (capacity=0 AND NOT upload AND enabled))
);
INSERT INTO orbit_plan VALUES ('free','Free',0,true,false),('lite','Lite',10000000000,true,true),
 ('standard','Standard',20000000000,true,true),('pro','Pro',50000000000,true,true);
CREATE TABLE orbit_price (
 plan text REFERENCES orbit_plan, months int CHECK(months IN (1,3,12)), currency text NOT NULL CHECK(currency ~ '^[A-Z]{3}$'),
 amount bigint NOT NULL CHECK(amount BETWEEN 0 AND 9007199254740991), PRIMARY KEY(plan,months,currency),
 CHECK ((plan='free')=(amount=0))
);
INSERT INTO orbit_price SELECT code,m,'BDT',price*m FROM
 (VALUES ('free',0),('lite',2500),('standard',3900),('pro',8900)) AS p(code,price)
 CROSS JOIN unnest(ARRAY[1,3,12]) m;
CREATE TABLE orbit_subscription (
 owner uuid PRIMARY KEY CONSTRAINT orbit_subscription_owner_fkey REFERENCES "user"(id) ON DELETE CASCADE,
 plan text NOT NULL REFERENCES orbit_plan, starts timestamptz NOT NULL DEFAULT now(), expires timestamptz NOT NULL,
 canceled timestamptz, CHECK(expires>starts)
);
CREATE TABLE orbit_reservation (
 id uuid PRIMARY KEY, owner uuid NOT NULL CONSTRAINT orbit_reservation_owner_fkey REFERENCES "user"(id) ON DELETE CASCADE,
 bytes bigint NOT NULL CHECK(bytes>0), committed boolean NOT NULL DEFAULT false, created timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX orbit_reservation_owner ON orbit_reservation(owner,committed);
CREATE TABLE orbit_checkout (
 id text PRIMARY KEY,owner uuid NOT NULL,provider text NOT NULL CHECK(provider IN ('bkash','sslcommerz','eps')),
 mode text NOT NULL CHECK(mode IN ('sandbox','live')),code text NOT NULL REFERENCES orbit_plan,
 amount bigint NOT NULL CHECK(amount>0), months int NOT NULL CHECK(months IN (1,3,12)),
 external text, created timestamptz NOT NULL DEFAULT now(), verified timestamptz, transaction_id text,
 UNIQUE(provider,mode,transaction_id), UNIQUE(provider,mode,external)
);
CREATE INDEX orbit_checkout_owner ON orbit_checkout(owner,created);
CREATE TABLE orbit_receipt (
 reference text PRIMARY KEY, owner uuid NOT NULL, reviewer uuid,
 snapshot jsonb NOT NULL, amount bigint NOT NULL CHECK(amount>0), currency text NOT NULL,
 months int NOT NULL CHECK(months IN (1,3,12)), paid_at timestamptz NOT NULL DEFAULT now(),
 valid_until timestamptz NOT NULL
);
CREATE INDEX orbit_receipt_history ON orbit_receipt(owner, paid_at DESC);
CREATE FUNCTION orbit_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Payment history is immutable'; END $$;
CREATE TRIGGER orbit_history BEFORE UPDATE OR DELETE ON orbit_receipt FOR EACH ROW EXECUTE FUNCTION orbit_immutable();
CREATE TABLE orbit_challenge (
 email text NOT NULL, purpose text NOT NULL CHECK(purpose IN ('register','reset')), name text NOT NULL,
 token text UNIQUE NOT NULL, expires timestamptz NOT NULL, PRIMARY KEY(email,purpose)
);
CREATE TABLE orbit_throttle (key text PRIMARY KEY, hits int NOT NULL, until_at timestamptz NOT NULL);
CREATE FUNCTION orbit_access(uid uuid) RETURNS TABLE(code text,name text,capacity bigint,upload boolean,expires timestamptz,used bigint,reserved bigint)
LANGUAGE sql VOLATILE AS $$
 SELECT p.code,p.name,p.capacity,p.upload,s.expires,
 coalesce(sum(r.bytes) FILTER(WHERE r.committed),0)::bigint,
 coalesce(sum(r.bytes) FILTER(WHERE NOT r.committed),0)::bigint
 FROM orbit_plan p LEFT JOIN orbit_subscription s ON s.owner=uid
 LEFT JOIN orbit_reservation r ON r.owner=uid
 WHERE p.code=coalesce((SELECT x.plan FROM orbit_subscription x JOIN orbit_plan q ON q.code=x.plan
 WHERE x.owner=uid AND x.starts<=clock_timestamp() AND x.expires>clock_timestamp() AND x.canceled IS NULL AND q.enabled),'free')
 GROUP BY p.code,s.expires
$$;
CREATE FUNCTION orbit_check(uid uuid, extra bigint) RETURNS void LANGUAGE plpgsql AS $$
DECLARE a record;
BEGIN
 PERFORM 1 FROM "user" WHERE id=uid FOR UPDATE;
 SELECT * INTO a FROM orbit_access(uid);
 IF a.upload IS NOT TRUE OR extra<0 OR a.used+a.reserved+extra>a.capacity THEN
  RAISE EXCEPTION 'Cloud upload unavailable' USING ERRCODE='OP403';
 END IF;
END $$;
CREATE FUNCTION orbit_write() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_TABLE_NAME='orbit_reservation' THEN
  IF TG_OP='INSERT' THEN PERFORM orbit_check(NEW.owner, NEW.bytes);
  ELSE
   IF NEW.bytes<>OLD.bytes OR NEW.owner<>OLD.owner OR OLD.committed THEN RAISE EXCEPTION 'Invalid settlement'; END IF;
   PERFORM orbit_check(NEW.owner,0);
  END IF;
 ELSIF TG_OP='DELETE' THEN
  IF TG_TABLE_NAME='asset' OR NOT EXISTS(SELECT FROM asset WHERE id=OLD.id) THEN
   DELETE FROM orbit_reservation WHERE id=OLD.id;
  END IF;
  RETURN OLD;
 ELSIF TG_TABLE_NAME='asset_upload' THEN
  INSERT INTO orbit_reservation(id,owner,bytes) VALUES(NEW.id,NEW."ownerId",NEW.size);
 ELSE
  PERFORM orbit_check(NEW."ownerId",0);
  IF NOT EXISTS(SELECT FROM orbit_reservation WHERE id=NEW.id AND owner=NEW."ownerId" AND NOT committed) THEN
    RAISE EXCEPTION 'Missing storage reservation' USING ERRCODE='OP403';
  END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER orbit_reserve BEFORE INSERT OR UPDATE ON orbit_reservation FOR EACH ROW EXECUTE FUNCTION orbit_write();
CREATE TRIGGER orbit_start AFTER INSERT ON asset_upload FOR EACH ROW EXECUTE FUNCTION orbit_write();
CREATE TRIGGER orbit_create BEFORE INSERT ON asset FOR EACH ROW EXECUTE FUNCTION orbit_write();
CREATE TRIGGER orbit_release AFTER DELETE ON asset FOR EACH ROW EXECUTE FUNCTION orbit_write();
CREATE CONSTRAINT TRIGGER orbit_cancel AFTER DELETE ON asset_upload DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION orbit_write();`.execute(
    db,
  );
}

export async function down(db: Kysely<any>): Promise<void> {
  await sql`DO $$ BEGIN IF EXISTS(SELECT FROM orbit_checkout) OR EXISTS(SELECT FROM orbit_receipt) OR EXISTS(SELECT FROM orbit_subscription) OR EXISTS(SELECT FROM orbit_reservation)
 THEN RAISE EXCEPTION 'Export and migrate commercial records before rollback'; END IF; END $$;
DROP TRIGGER orbit_cancel ON asset_upload;
DROP TRIGGER orbit_release ON asset;
DROP TRIGGER orbit_create ON asset;
DROP TRIGGER orbit_start ON asset_upload;
DROP TRIGGER orbit_reserve ON orbit_reservation;
DROP FUNCTION orbit_write(), orbit_check(uuid,bigint), orbit_access(uuid);
DROP TABLE orbit_checkout,orbit_receipt;
DROP FUNCTION orbit_immutable();
DROP TABLE orbit_throttle, orbit_challenge, orbit_reservation, orbit_subscription, orbit_price, orbit_plan;`.execute(
    db,
  );
}
