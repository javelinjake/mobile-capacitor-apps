import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "lineup_snapshots" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"owner_id" integer NOT NULL,
  	"client_mutation_id" varchar,
  	"at" timestamp(3) with time zone NOT NULL,
  	"formation" varchar NOT NULL,
  	"players" jsonb NOT NULL,
  	"names" jsonb NOT NULL,
  	"bonus" numeric DEFAULT 0 NOT NULL,
  	"score" numeric NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1795975160310;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "lineup_snapshots_id" integer;
  ALTER TABLE "lineup_snapshots" ADD CONSTRAINT "lineup_snapshots_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "lineup_snapshots_owner_idx" ON "lineup_snapshots" USING btree ("owner_id");
  CREATE INDEX "lineup_snapshots_client_mutation_id_idx" ON "lineup_snapshots" USING btree ("client_mutation_id");
  CREATE INDEX "lineup_snapshots_at_idx" ON "lineup_snapshots" USING btree ("at");
  CREATE INDEX "lineup_snapshots_updated_at_idx" ON "lineup_snapshots" USING btree ("updated_at");
  CREATE INDEX "lineup_snapshots_created_at_idx" ON "lineup_snapshots" USING btree ("created_at");
  CREATE UNIQUE INDEX "owner_clientMutationId_9_idx" ON "lineup_snapshots" USING btree ("owner_id","client_mutation_id");
  CREATE INDEX "owner_at_idx" ON "lineup_snapshots" USING btree ("owner_id","at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_lineup_snapshots_fk" FOREIGN KEY ("lineup_snapshots_id") REFERENCES "public"."lineup_snapshots"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_lineup_snapshots_id_idx" ON "payload_locked_documents_rels" USING btree ("lineup_snapshots_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "lineup_snapshots" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "lineup_snapshots" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_lineup_snapshots_fk";
  
  DROP INDEX "payload_locked_documents_rels_lineup_snapshots_id_idx";
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1795973215568;
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "lineup_snapshots_id";`)
}
