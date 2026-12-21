import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_clashes_step" AS ENUM('close', 'wide', 'ghost', 'house', 'super');
  CREATE TYPE "public"."enum_clashes_status" AS ENUM('open', 'settled');
  CREATE TYPE "public"."enum_clashes_result" AS ENUM('win', 'draw', 'loss');
  CREATE TABLE "clashes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"crew_id" integer NOT NULL,
  	"week" numeric NOT NULL,
  	"step" "enum_clashes_step" NOT NULL,
  	"opponent_id" integer,
  	"pair_key" varchar NOT NULL,
  	"home" boolean DEFAULT true NOT NULL,
  	"pair_members" numeric NOT NULL,
  	"pair_strength" numeric NOT NULL,
  	"paired_at" timestamp(3) with time zone NOT NULL,
  	"days" jsonb DEFAULT '{}'::jsonb NOT NULL,
  	"goes" jsonb DEFAULT '{}'::jsonb NOT NULL,
  	"nudged" jsonb DEFAULT '{}'::jsonb NOT NULL,
  	"status" "enum_clashes_status" DEFAULT 'open' NOT NULL,
  	"score" numeric,
  	"opponent_score" numeric,
  	"result" "enum_clashes_result",
  	"claimed" jsonb DEFAULT '[]'::jsonb NOT NULL,
  	"settled_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1795979581592;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "clashes_id" integer;
  ALTER TABLE "clashes" ADD CONSTRAINT "clashes_crew_id_crews_id_fk" FOREIGN KEY ("crew_id") REFERENCES "public"."crews"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "clashes" ADD CONSTRAINT "clashes_opponent_id_crews_id_fk" FOREIGN KEY ("opponent_id") REFERENCES "public"."crews"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "clashes_crew_idx" ON "clashes" USING btree ("crew_id");
  CREATE INDEX "clashes_week_idx" ON "clashes" USING btree ("week");
  CREATE INDEX "clashes_opponent_idx" ON "clashes" USING btree ("opponent_id");
  CREATE INDEX "clashes_pair_key_idx" ON "clashes" USING btree ("pair_key");
  CREATE INDEX "clashes_updated_at_idx" ON "clashes" USING btree ("updated_at");
  CREATE INDEX "clashes_created_at_idx" ON "clashes" USING btree ("created_at");
  CREATE UNIQUE INDEX "crew_week_1_idx" ON "clashes" USING btree ("crew_id","week");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_clashes_fk" FOREIGN KEY ("clashes_id") REFERENCES "public"."clashes"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_clashes_id_idx" ON "payload_locked_documents_rels" USING btree ("clashes_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "clashes" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "clashes" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_clashes_fk";
  
  DROP INDEX "payload_locked_documents_rels_clashes_id_idx";
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1795975941656;
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "clashes_id";
  DROP TYPE "public"."enum_clashes_step";
  DROP TYPE "public"."enum_clashes_status";
  DROP TYPE "public"."enum_clashes_result";`)
}
