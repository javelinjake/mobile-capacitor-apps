import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_super_games_status" AS ENUM('open', 'settled');
  CREATE TABLE "super_games" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"crew_id" integer NOT NULL,
  	"week" numeric NOT NULL,
  	"mark" numeric NOT NULL,
  	"status" "enum_super_games_status" DEFAULT 'open' NOT NULL,
  	"arcade" jsonb DEFAULT '{}'::jsonb NOT NULL,
  	"lines" jsonb,
  	"points" numeric,
  	"beaten" boolean DEFAULT false,
  	"claimed" jsonb DEFAULT '[]'::jsonb NOT NULL,
  	"settled_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1795975941656;
  ALTER TABLE "crews" ADD COLUMN "super_mark" numeric DEFAULT 1 NOT NULL;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "super_games_id" integer;
  ALTER TABLE "super_games" ADD CONSTRAINT "super_games_crew_id_crews_id_fk" FOREIGN KEY ("crew_id") REFERENCES "public"."crews"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "super_games_crew_idx" ON "super_games" USING btree ("crew_id");
  CREATE INDEX "super_games_week_idx" ON "super_games" USING btree ("week");
  CREATE INDEX "super_games_updated_at_idx" ON "super_games" USING btree ("updated_at");
  CREATE INDEX "super_games_created_at_idx" ON "super_games" USING btree ("created_at");
  CREATE UNIQUE INDEX "crew_week_idx" ON "super_games" USING btree ("crew_id","week");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_super_games_fk" FOREIGN KEY ("super_games_id") REFERENCES "public"."super_games"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_super_games_id_idx" ON "payload_locked_documents_rels" USING btree ("super_games_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "super_games" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "super_games" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_super_games_fk";
  
  DROP INDEX "payload_locked_documents_rels_super_games_id_idx";
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1795975160310;
  ALTER TABLE "crews" DROP COLUMN "super_mark";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "super_games_id";
  DROP TYPE "public"."enum_super_games_status";`)
}
