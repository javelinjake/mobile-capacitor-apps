import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_crew_reports_reason" AS ENUM('crew-name', 'club-name', 'cheating', 'other');
  CREATE TYPE "public"."enum_crew_reports_status" AS ENUM('open', 'dealt-with', 'no-action');
  CREATE TABLE "crew_reports" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"owner_id" integer NOT NULL,
  	"client_mutation_id" varchar,
  	"crew_id" integer NOT NULL,
  	"crew_name" varchar NOT NULL,
  	"reason" "enum_crew_reports_reason" NOT NULL,
  	"member_id" integer,
  	"club_name" varchar,
  	"note" varchar,
  	"status" "enum_crew_reports_status" DEFAULT 'open' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "crew_shouts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"crew_id" integer NOT NULL,
  	"member" numeric NOT NULL,
  	"club_name" varchar NOT NULL,
  	"shout" varchar NOT NULL,
  	"at" timestamp(3) with time zone NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1795983767754;
  ALTER TABLE "clubs" ADD COLUMN "founded_at" timestamp(3) with time zone;
  ALTER TABLE "clubs" ADD COLUMN "snapshot_key" varchar;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "crew_reports_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "crew_shouts_id" integer;
  ALTER TABLE "crew_reports" ADD CONSTRAINT "crew_reports_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "crew_reports" ADD CONSTRAINT "crew_reports_crew_id_crews_id_fk" FOREIGN KEY ("crew_id") REFERENCES "public"."crews"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "crew_reports" ADD CONSTRAINT "crew_reports_member_id_crew_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."crew_members"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "crew_shouts" ADD CONSTRAINT "crew_shouts_crew_id_crews_id_fk" FOREIGN KEY ("crew_id") REFERENCES "public"."crews"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "crew_reports_owner_idx" ON "crew_reports" USING btree ("owner_id");
  CREATE INDEX "crew_reports_client_mutation_id_idx" ON "crew_reports" USING btree ("client_mutation_id");
  CREATE INDEX "crew_reports_crew_idx" ON "crew_reports" USING btree ("crew_id");
  CREATE INDEX "crew_reports_member_idx" ON "crew_reports" USING btree ("member_id");
  CREATE INDEX "crew_reports_status_idx" ON "crew_reports" USING btree ("status");
  CREATE INDEX "crew_reports_updated_at_idx" ON "crew_reports" USING btree ("updated_at");
  CREATE INDEX "crew_reports_created_at_idx" ON "crew_reports" USING btree ("created_at");
  CREATE UNIQUE INDEX "owner_clientMutationId_10_idx" ON "crew_reports" USING btree ("owner_id","client_mutation_id");
  CREATE INDEX "crew_shouts_crew_idx" ON "crew_shouts" USING btree ("crew_id");
  CREATE INDEX "crew_shouts_updated_at_idx" ON "crew_shouts" USING btree ("updated_at");
  CREATE INDEX "crew_shouts_created_at_idx" ON "crew_shouts" USING btree ("created_at");
  CREATE INDEX "crew_at_idx" ON "crew_shouts" USING btree ("crew_id","at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_crew_reports_fk" FOREIGN KEY ("crew_reports_id") REFERENCES "public"."crew_reports"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_crew_shouts_fk" FOREIGN KEY ("crew_shouts_id") REFERENCES "public"."crew_shouts"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_crew_reports_id_idx" ON "payload_locked_documents_rels" USING btree ("crew_reports_id");
  CREATE INDEX "payload_locked_documents_rels_crew_shouts_id_idx" ON "payload_locked_documents_rels" USING btree ("crew_shouts_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "crew_reports" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "crew_shouts" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "crew_reports" CASCADE;
  DROP TABLE "crew_shouts" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_crew_reports_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_crew_shouts_fk";
  
  DROP INDEX "payload_locked_documents_rels_crew_reports_id_idx";
  DROP INDEX "payload_locked_documents_rels_crew_shouts_id_idx";
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1795979581592;
  ALTER TABLE "clubs" DROP COLUMN "founded_at";
  ALTER TABLE "clubs" DROP COLUMN "snapshot_key";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "crew_reports_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "crew_shouts_id";
  DROP TYPE "public"."enum_crew_reports_reason";
  DROP TYPE "public"."enum_crew_reports_status";`)
}
