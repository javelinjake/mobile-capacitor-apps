import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_notification_log_outcome" AS ENUM('sending', 'sent', 'no-device', 'failed');
  CREATE TABLE "notification_prefs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"owner_id" integer NOT NULL,
  	"client_mutation_id" varchar,
  	"disabled_types" jsonb,
  	"quiet_start" varchar,
  	"quiet_end" varchar,
  	"time_zone" varchar DEFAULT 'Europe/London' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "notification_log" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"owner_id" integer NOT NULL,
  	"client_mutation_id" varchar,
  	"type" varchar NOT NULL,
  	"key" varchar NOT NULL,
  	"sent_at" timestamp(3) with time zone NOT NULL,
  	"day_key" varchar NOT NULL,
  	"outcome" "enum_notification_log_outcome" NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1796178726071;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "notification_prefs_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "notification_log_id" integer;
  ALTER TABLE "notification_prefs" ADD CONSTRAINT "notification_prefs_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "notification_log" ADD CONSTRAINT "notification_log_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "notification_prefs_owner_idx" ON "notification_prefs" USING btree ("owner_id");
  CREATE INDEX "notification_prefs_client_mutation_id_idx" ON "notification_prefs" USING btree ("client_mutation_id");
  CREATE INDEX "notification_prefs_updated_at_idx" ON "notification_prefs" USING btree ("updated_at");
  CREATE INDEX "notification_prefs_created_at_idx" ON "notification_prefs" USING btree ("created_at");
  CREATE UNIQUE INDEX "owner_clientMutationId_3_idx" ON "notification_prefs" USING btree ("owner_id","client_mutation_id");
  CREATE UNIQUE INDEX "owner_idx" ON "notification_prefs" USING btree ("owner_id");
  CREATE INDEX "notification_log_owner_idx" ON "notification_log" USING btree ("owner_id");
  CREATE INDEX "notification_log_client_mutation_id_idx" ON "notification_log" USING btree ("client_mutation_id");
  CREATE INDEX "notification_log_updated_at_idx" ON "notification_log" USING btree ("updated_at");
  CREATE INDEX "notification_log_created_at_idx" ON "notification_log" USING btree ("created_at");
  CREATE UNIQUE INDEX "owner_clientMutationId_4_idx" ON "notification_log" USING btree ("owner_id","client_mutation_id");
  CREATE UNIQUE INDEX "owner_key_idx" ON "notification_log" USING btree ("owner_id","key");
  CREATE INDEX "owner_dayKey_idx" ON "notification_log" USING btree ("owner_id","day_key");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_notification_prefs_fk" FOREIGN KEY ("notification_prefs_id") REFERENCES "public"."notification_prefs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_notification_log_fk" FOREIGN KEY ("notification_log_id") REFERENCES "public"."notification_log"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_notification_prefs_id_idx" ON "payload_locked_documents_rels" USING btree ("notification_prefs_id");
  CREATE INDEX "payload_locked_documents_rels_notification_log_id_idx" ON "payload_locked_documents_rels" USING btree ("notification_log_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "notification_prefs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "notification_log" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "notification_prefs" CASCADE;
  DROP TABLE "notification_log" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_notification_prefs_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_notification_log_fk";
  
  DROP INDEX "payload_locked_documents_rels_notification_prefs_id_idx";
  DROP INDEX "payload_locked_documents_rels_notification_log_id_idx";
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1795943403143;
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "notification_prefs_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "notification_log_id";
  DROP TYPE "public"."enum_notification_log_outcome";`)
}
