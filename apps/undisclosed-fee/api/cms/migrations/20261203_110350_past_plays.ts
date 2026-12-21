import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "past_plays" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"owner_id" integer NOT NULL,
  	"client_mutation_id" varchar,
  	"day" varchar NOT NULL,
  	"question_ids" jsonb NOT NULL,
  	"signings" jsonb,
  	"started_at" timestamp(3) with time zone NOT NULL,
  	"total_spend" numeric DEFAULT 0 NOT NULL,
  	"panic_buys" numeric DEFAULT 0 NOT NULL,
  	"total_time_ms" numeric DEFAULT 0 NOT NULL,
  	"answered" numeric DEFAULT 0 NOT NULL,
  	"finished" boolean DEFAULT false NOT NULL,
  	"finished_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  DROP INDEX "owner_clientMutationId_10_idx";
  DROP INDEX "owner_clientMutationId_11_idx";
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1796295830220;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "past_plays_id" integer;
  ALTER TABLE "past_plays" ADD CONSTRAINT "past_plays_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "past_plays_owner_idx" ON "past_plays" USING btree ("owner_id");
  CREATE INDEX "past_plays_client_mutation_id_idx" ON "past_plays" USING btree ("client_mutation_id");
  CREATE INDEX "past_plays_day_idx" ON "past_plays" USING btree ("day");
  CREATE INDEX "past_plays_updated_at_idx" ON "past_plays" USING btree ("updated_at");
  CREATE INDEX "past_plays_created_at_idx" ON "past_plays" USING btree ("created_at");
  CREATE UNIQUE INDEX "owner_clientMutationId_10_idx" ON "past_plays" USING btree ("owner_id","client_mutation_id");
  CREATE UNIQUE INDEX "owner_day_1_idx" ON "past_plays" USING btree ("owner_id","day");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_past_plays_fk" FOREIGN KEY ("past_plays_id") REFERENCES "public"."past_plays"("id") ON DELETE cascade ON UPDATE no action;
  CREATE UNIQUE INDEX "owner_clientMutationId_11_idx" ON "notification_prefs" USING btree ("owner_id","client_mutation_id");
  CREATE UNIQUE INDEX "owner_clientMutationId_12_idx" ON "notification_log" USING btree ("owner_id","client_mutation_id");
  CREATE INDEX "payload_locked_documents_rels_past_plays_id_idx" ON "payload_locked_documents_rels" USING btree ("past_plays_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "past_plays" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "past_plays" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_past_plays_fk";
  
  DROP INDEX "owner_clientMutationId_11_idx";
  DROP INDEX "owner_clientMutationId_12_idx";
  DROP INDEX "payload_locked_documents_rels_past_plays_id_idx";
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1796274208458;
  CREATE UNIQUE INDEX "owner_clientMutationId_10_idx" ON "notification_prefs" USING btree ("owner_id","client_mutation_id");
  CREATE UNIQUE INDEX "owner_clientMutationId_11_idx" ON "notification_log" USING btree ("owner_id","client_mutation_id");
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "past_plays_id";`)
}
