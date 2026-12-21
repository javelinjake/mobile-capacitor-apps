import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "cup_entries" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"owner_id" integer NOT NULL,
  	"client_mutation_id" varchar,
  	"week" numeric NOT NULL,
  	"club_name" varchar NOT NULL,
  	"crest" numeric NOT NULL,
  	"kit_primary" varchar NOT NULL,
  	"kit_secondary" varchar NOT NULL,
  	"formation" varchar NOT NULL,
  	"players" jsonb NOT NULL,
  	"names" jsonb NOT NULL,
  	"bonus" numeric DEFAULT 0 NOT NULL,
  	"strength" numeric NOT NULL,
  	"wins" numeric DEFAULT 0 NOT NULL,
  	"losses" numeric DEFAULT 0 NOT NULL,
  	"ties" jsonb NOT NULL,
  	"met" jsonb NOT NULL,
  	"claimed" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1796064174002;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "cup_entries_id" integer;
  ALTER TABLE "cup_entries" ADD CONSTRAINT "cup_entries_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "cup_entries_owner_idx" ON "cup_entries" USING btree ("owner_id");
  CREATE INDEX "cup_entries_client_mutation_id_idx" ON "cup_entries" USING btree ("client_mutation_id");
  CREATE INDEX "cup_entries_week_idx" ON "cup_entries" USING btree ("week");
  CREATE INDEX "cup_entries_updated_at_idx" ON "cup_entries" USING btree ("updated_at");
  CREATE INDEX "cup_entries_created_at_idx" ON "cup_entries" USING btree ("created_at");
  CREATE UNIQUE INDEX "owner_clientMutationId_11_idx" ON "cup_entries" USING btree ("owner_id","client_mutation_id");
  CREATE UNIQUE INDEX "owner_week_idx" ON "cup_entries" USING btree ("owner_id","week");
  CREATE INDEX "week_strength_idx" ON "cup_entries" USING btree ("week","strength");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_cup_entries_fk" FOREIGN KEY ("cup_entries_id") REFERENCES "public"."cup_entries"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_cup_entries_id_idx" ON "payload_locked_documents_rels" USING btree ("cup_entries_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cup_entries" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "cup_entries" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_cup_entries_fk";
  
  DROP INDEX "payload_locked_documents_rels_cup_entries_id_idx";
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1796061290784;
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "cup_entries_id";`)
}
