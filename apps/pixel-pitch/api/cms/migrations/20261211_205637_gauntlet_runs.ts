import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "gauntlet_runs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"owner_id" integer NOT NULL,
  	"client_mutation_id" varchar,
  	"week" numeric NOT NULL,
  	"ladder" varchar NOT NULL,
  	"club_name" varchar NOT NULL,
  	"crest" numeric NOT NULL,
  	"kit_primary" varchar NOT NULL,
  	"kit_secondary" varchar NOT NULL,
  	"rung" numeric NOT NULL,
  	"start" numeric NOT NULL,
  	"best" numeric DEFAULT 0 NOT NULL,
  	"winless" numeric DEFAULT 0 NOT NULL,
  	"played" numeric DEFAULT 0 NOT NULL,
  	"cleared_at" numeric,
  	"match" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1797022596980;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "gauntlet_runs_id" integer;
  ALTER TABLE "gauntlet_runs" ADD CONSTRAINT "gauntlet_runs_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "gauntlet_runs_owner_idx" ON "gauntlet_runs" USING btree ("owner_id");
  CREATE INDEX "gauntlet_runs_client_mutation_id_idx" ON "gauntlet_runs" USING btree ("client_mutation_id");
  CREATE INDEX "gauntlet_runs_week_idx" ON "gauntlet_runs" USING btree ("week");
  CREATE INDEX "gauntlet_runs_updated_at_idx" ON "gauntlet_runs" USING btree ("updated_at");
  CREATE INDEX "gauntlet_runs_created_at_idx" ON "gauntlet_runs" USING btree ("created_at");
  CREATE UNIQUE INDEX "owner_clientMutationId_12_idx" ON "gauntlet_runs" USING btree ("owner_id","client_mutation_id");
  CREATE UNIQUE INDEX "owner_week_ladder_idx" ON "gauntlet_runs" USING btree ("owner_id","week","ladder");
  CREATE INDEX "week_ladder_best_idx" ON "gauntlet_runs" USING btree ("week","ladder","best");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_gauntlet_runs_fk" FOREIGN KEY ("gauntlet_runs_id") REFERENCES "public"."gauntlet_runs"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_gauntlet_runs_id_idx" ON "payload_locked_documents_rels" USING btree ("gauntlet_runs_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "gauntlet_runs" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "gauntlet_runs" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_gauntlet_runs_fk";
  
  DROP INDEX "payload_locked_documents_rels_gauntlet_runs_id_idx";
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1796167773487;
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "gauntlet_runs_id";`)
}
