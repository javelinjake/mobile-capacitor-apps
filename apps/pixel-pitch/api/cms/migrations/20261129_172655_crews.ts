import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_crews_join_mode" AS ENUM('open', 'request', 'invite');
  CREATE TYPE "public"."enum_crew_members_status" AS ENUM('member', 'requested');
  CREATE TYPE "public"."enum_crew_members_role" AS ENUM('leader', 'officer', 'member');
  CREATE TYPE "public"."enum_crew_members_ended" AS ENUM('left', 'removed');
  CREATE TABLE "crews" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"name_key" varchar NOT NULL,
  	"motto" varchar,
  	"crest" numeric NOT NULL,
  	"kit_primary" varchar NOT NULL,
  	"kit_secondary" varchar NOT NULL,
  	"join_mode" "enum_crews_join_mode" DEFAULT 'open' NOT NULL,
  	"invite_code" varchar NOT NULL,
  	"members" numeric DEFAULT 0 NOT NULL,
  	"strength" numeric DEFAULT 0 NOT NULL,
  	"closed_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "crew_members" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"owner_id" integer NOT NULL,
  	"client_mutation_id" varchar,
  	"crew_id" integer NOT NULL,
  	"status" "enum_crew_members_status" DEFAULT 'member' NOT NULL,
  	"role" "enum_crew_members_role" DEFAULT 'member' NOT NULL,
  	"since" timestamp(3) with time zone NOT NULL,
  	"left_at" timestamp(3) with time zone,
  	"ended" "enum_crew_members_ended",
  	"lineup_score" numeric DEFAULT 0 NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1795973215568;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "crews_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "crew_members_id" integer;
  ALTER TABLE "crew_members" ADD CONSTRAINT "crew_members_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "crew_members" ADD CONSTRAINT "crew_members_crew_id_crews_id_fk" FOREIGN KEY ("crew_id") REFERENCES "public"."crews"("id") ON DELETE set null ON UPDATE no action;
  CREATE UNIQUE INDEX "crews_name_key_idx" ON "crews" USING btree ("name_key");
  CREATE UNIQUE INDEX "crews_invite_code_idx" ON "crews" USING btree ("invite_code");
  CREATE INDEX "crews_updated_at_idx" ON "crews" USING btree ("updated_at");
  CREATE INDEX "crews_created_at_idx" ON "crews" USING btree ("created_at");
  CREATE INDEX "joinMode_members_idx" ON "crews" USING btree ("join_mode","members");
  CREATE INDEX "crew_members_owner_idx" ON "crew_members" USING btree ("owner_id");
  CREATE INDEX "crew_members_client_mutation_id_idx" ON "crew_members" USING btree ("client_mutation_id");
  CREATE INDEX "crew_members_crew_idx" ON "crew_members" USING btree ("crew_id");
  CREATE INDEX "crew_members_status_idx" ON "crew_members" USING btree ("status");
  CREATE INDEX "crew_members_left_at_idx" ON "crew_members" USING btree ("left_at");
  CREATE INDEX "crew_members_updated_at_idx" ON "crew_members" USING btree ("updated_at");
  CREATE INDEX "crew_members_created_at_idx" ON "crew_members" USING btree ("created_at");
  CREATE UNIQUE INDEX "owner_clientMutationId_8_idx" ON "crew_members" USING btree ("owner_id","client_mutation_id");
  CREATE INDEX "crew_status_idx" ON "crew_members" USING btree ("crew_id","status");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_crews_fk" FOREIGN KEY ("crews_id") REFERENCES "public"."crews"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_crew_members_fk" FOREIGN KEY ("crew_members_id") REFERENCES "public"."crew_members"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_crews_id_idx" ON "payload_locked_documents_rels" USING btree ("crews_id");
  CREATE INDEX "payload_locked_documents_rels_crew_members_id_idx" ON "payload_locked_documents_rels" USING btree ("crew_members_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "crews" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "crew_members" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "crews" CASCADE;
  DROP TABLE "crew_members" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_crews_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_crew_members_fk";
  
  DROP INDEX "payload_locked_documents_rels_crews_id_idx";
  DROP INDEX "payload_locked_documents_rels_crew_members_id_idx";
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1795943400465;
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "crews_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "crew_members_id";
  DROP TYPE "public"."enum_crews_join_mode";
  DROP TYPE "public"."enum_crew_members_status";
  DROP TYPE "public"."enum_crew_members_role";
  DROP TYPE "public"."enum_crew_members_ended";`)
}
