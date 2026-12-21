import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_match_reports_competition" AS ENUM('league', 'debut', 'friendly', 'cup', 'all-comers', 'gauntlet');
  CREATE TYPE "public"."enum_match_reports_result" AS ENUM('win', 'draw', 'loss');
  CREATE TABLE "match_reports" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"owner_id" integer NOT NULL,
  	"client_mutation_id" varchar,
  	"report_id" varchar NOT NULL,
  	"competition" "enum_match_reports_competition" NOT NULL,
  	"revision" numeric NOT NULL,
  	"played_at" numeric NOT NULL,
  	"opponent" varchar NOT NULL,
  	"goals_for" numeric NOT NULL,
  	"goals_against" numeric NOT NULL,
  	"result" "enum_match_reports_result" NOT NULL,
  	"favourite" boolean DEFAULT false,
  	"report" jsonb NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1797350940906;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "match_reports_id" integer;
  ALTER TABLE "match_reports" ADD CONSTRAINT "match_reports_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "match_reports_owner_idx" ON "match_reports" USING btree ("owner_id");
  CREATE INDEX "match_reports_client_mutation_id_idx" ON "match_reports" USING btree ("client_mutation_id");
  CREATE INDEX "match_reports_favourite_idx" ON "match_reports" USING btree ("favourite");
  CREATE INDEX "match_reports_updated_at_idx" ON "match_reports" USING btree ("updated_at");
  CREATE INDEX "match_reports_created_at_idx" ON "match_reports" USING btree ("created_at");
  CREATE UNIQUE INDEX "owner_clientMutationId_13_idx" ON "match_reports" USING btree ("owner_id","client_mutation_id");
  CREATE UNIQUE INDEX "owner_reportId_idx" ON "match_reports" USING btree ("owner_id","report_id");
  CREATE INDEX "owner_playedAt_idx" ON "match_reports" USING btree ("owner_id","played_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_match_reports_fk" FOREIGN KEY ("match_reports_id") REFERENCES "public"."match_reports"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_match_reports_id_idx" ON "payload_locked_documents_rels" USING btree ("match_reports_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "match_reports" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "match_reports" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_match_reports_fk";
  
  DROP INDEX "payload_locked_documents_rels_match_reports_id_idx";
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1797335479037;
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "match_reports_id";
  DROP TYPE "public"."enum_match_reports_competition";
  DROP TYPE "public"."enum_match_reports_result";`)
}
