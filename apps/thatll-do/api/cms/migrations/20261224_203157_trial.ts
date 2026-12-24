import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "trial_tables" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"code" varchar NOT NULL,
  	"closed_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "trial_places" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"owner_id" integer NOT NULL,
  	"client_mutation_id" varchar,
  	"table_id" integer NOT NULL,
  	"name" varchar NOT NULL,
  	"joined_at" timestamp(3) with time zone NOT NULL,
  	"left_at" timestamp(3) with time zone,
  	"settled_to" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "trial_goes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"owner_id" integer NOT NULL,
  	"client_mutation_id" varchar,
  	"week" varchar NOT NULL,
  	"go" numeric NOT NULL,
  	"seconds" numeric NOT NULL,
  	"lost" numeric NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "trial_wins" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"owner_id" integer NOT NULL,
  	"client_mutation_id" varchar,
  	"week" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  DROP INDEX "owner_clientMutationId_3_idx";
  DROP INDEX "owner_clientMutationId_4_idx";
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1798144317358;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "trial_tables_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "trial_places_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "trial_goes_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "trial_wins_id" integer;
  ALTER TABLE "trial_places" ADD CONSTRAINT "trial_places_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "trial_places" ADD CONSTRAINT "trial_places_table_id_trial_tables_id_fk" FOREIGN KEY ("table_id") REFERENCES "public"."trial_tables"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "trial_goes" ADD CONSTRAINT "trial_goes_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "trial_wins" ADD CONSTRAINT "trial_wins_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE UNIQUE INDEX "trial_tables_code_idx" ON "trial_tables" USING btree ("code");
  CREATE INDEX "trial_tables_updated_at_idx" ON "trial_tables" USING btree ("updated_at");
  CREATE INDEX "trial_tables_created_at_idx" ON "trial_tables" USING btree ("created_at");
  CREATE INDEX "trial_places_owner_idx" ON "trial_places" USING btree ("owner_id");
  CREATE INDEX "trial_places_client_mutation_id_idx" ON "trial_places" USING btree ("client_mutation_id");
  CREATE INDEX "trial_places_table_idx" ON "trial_places" USING btree ("table_id");
  CREATE INDEX "trial_places_left_at_idx" ON "trial_places" USING btree ("left_at");
  CREATE INDEX "trial_places_updated_at_idx" ON "trial_places" USING btree ("updated_at");
  CREATE INDEX "trial_places_created_at_idx" ON "trial_places" USING btree ("created_at");
  CREATE UNIQUE INDEX "owner_clientMutationId_3_idx" ON "trial_places" USING btree ("owner_id","client_mutation_id");
  CREATE INDEX "table_leftAt_idx" ON "trial_places" USING btree ("table_id","left_at");
  CREATE INDEX "trial_goes_owner_idx" ON "trial_goes" USING btree ("owner_id");
  CREATE INDEX "trial_goes_client_mutation_id_idx" ON "trial_goes" USING btree ("client_mutation_id");
  CREATE INDEX "trial_goes_week_idx" ON "trial_goes" USING btree ("week");
  CREATE INDEX "trial_goes_updated_at_idx" ON "trial_goes" USING btree ("updated_at");
  CREATE INDEX "trial_goes_created_at_idx" ON "trial_goes" USING btree ("created_at");
  CREATE UNIQUE INDEX "owner_clientMutationId_4_idx" ON "trial_goes" USING btree ("owner_id","client_mutation_id");
  CREATE UNIQUE INDEX "owner_week_go_idx" ON "trial_goes" USING btree ("owner_id","week","go");
  CREATE INDEX "trial_wins_owner_idx" ON "trial_wins" USING btree ("owner_id");
  CREATE INDEX "trial_wins_client_mutation_id_idx" ON "trial_wins" USING btree ("client_mutation_id");
  CREATE INDEX "trial_wins_updated_at_idx" ON "trial_wins" USING btree ("updated_at");
  CREATE INDEX "trial_wins_created_at_idx" ON "trial_wins" USING btree ("created_at");
  CREATE UNIQUE INDEX "owner_clientMutationId_5_idx" ON "trial_wins" USING btree ("owner_id","client_mutation_id");
  CREATE UNIQUE INDEX "owner_week_idx" ON "trial_wins" USING btree ("owner_id","week");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_trial_tables_fk" FOREIGN KEY ("trial_tables_id") REFERENCES "public"."trial_tables"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_trial_places_fk" FOREIGN KEY ("trial_places_id") REFERENCES "public"."trial_places"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_trial_goes_fk" FOREIGN KEY ("trial_goes_id") REFERENCES "public"."trial_goes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_trial_wins_fk" FOREIGN KEY ("trial_wins_id") REFERENCES "public"."trial_wins"("id") ON DELETE cascade ON UPDATE no action;
  CREATE UNIQUE INDEX "owner_clientMutationId_6_idx" ON "notification_prefs" USING btree ("owner_id","client_mutation_id");
  CREATE UNIQUE INDEX "owner_clientMutationId_7_idx" ON "notification_log" USING btree ("owner_id","client_mutation_id");
  CREATE INDEX "payload_locked_documents_rels_trial_tables_id_idx" ON "payload_locked_documents_rels" USING btree ("trial_tables_id");
  CREATE INDEX "payload_locked_documents_rels_trial_places_id_idx" ON "payload_locked_documents_rels" USING btree ("trial_places_id");
  CREATE INDEX "payload_locked_documents_rels_trial_goes_id_idx" ON "payload_locked_documents_rels" USING btree ("trial_goes_id");
  CREATE INDEX "payload_locked_documents_rels_trial_wins_id_idx" ON "payload_locked_documents_rels" USING btree ("trial_wins_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "trial_tables" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "trial_places" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "trial_goes" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "trial_wins" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "trial_tables" CASCADE;
  DROP TABLE "trial_places" CASCADE;
  DROP TABLE "trial_goes" CASCADE;
  DROP TABLE "trial_wins" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_trial_tables_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_trial_places_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_trial_goes_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_trial_wins_fk";
  
  DROP INDEX "owner_clientMutationId_6_idx";
  DROP INDEX "owner_clientMutationId_7_idx";
  DROP INDEX "payload_locked_documents_rels_trial_tables_id_idx";
  DROP INDEX "payload_locked_documents_rels_trial_places_id_idx";
  DROP INDEX "payload_locked_documents_rels_trial_goes_id_idx";
  DROP INDEX "payload_locked_documents_rels_trial_wins_id_idx";
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1796178726071;
  CREATE UNIQUE INDEX "owner_clientMutationId_3_idx" ON "notification_prefs" USING btree ("owner_id","client_mutation_id");
  CREATE UNIQUE INDEX "owner_clientMutationId_4_idx" ON "notification_log" USING btree ("owner_id","client_mutation_id");
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "trial_tables_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "trial_places_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "trial_goes_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "trial_wins_id";`)
}
