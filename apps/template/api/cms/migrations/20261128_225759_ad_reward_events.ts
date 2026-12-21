import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "ad_reward_events" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"transaction_id" varchar NOT NULL,
  	"user_id" varchar,
  	"custom_data" varchar,
  	"ad_unit" varchar,
  	"result" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "ad_reward_events_id" integer;
  CREATE UNIQUE INDEX "ad_reward_events_transaction_id_idx" ON "ad_reward_events" USING btree ("transaction_id");
  CREATE INDEX "ad_reward_events_user_id_idx" ON "ad_reward_events" USING btree ("user_id");
  CREATE INDEX "ad_reward_events_updated_at_idx" ON "ad_reward_events" USING btree ("updated_at");
  CREATE INDEX "ad_reward_events_created_at_idx" ON "ad_reward_events" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_ad_reward_events_fk" FOREIGN KEY ("ad_reward_events_id") REFERENCES "public"."ad_reward_events"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_ad_reward_events_id_idx" ON "payload_locked_documents_rels" USING btree ("ad_reward_events_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "ad_reward_events" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "ad_reward_events" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_ad_reward_events_fk";
  
  DROP INDEX "payload_locked_documents_rels_ad_reward_events_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "ad_reward_events_id";`)
}
