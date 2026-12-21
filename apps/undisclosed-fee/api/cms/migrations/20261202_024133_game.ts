import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_people_kind" AS ENUM('player', 'manager');
  CREATE TYPE "public"."enum_questions_topic" AS ENUM('premier-league', '90s-football', 'world-cups', 'european-nights', 'england', 'managers', 'cult-heroes');
  CREATE TYPE "public"."enum_questions_answer_type" AS ENUM('player', 'manager', 'any');
  CREATE TYPE "public"."enum_questions_difficulty" AS ENUM('easy', 'medium', 'hard');
  CREATE TYPE "public"."enum_signings_panic" AS ENUM('wrong', 'timeout');
  CREATE TYPE "public"."enum_answer_reports_status" AS ENUM('open', 'accepted', 'rejected');
  CREATE TYPE "public"."enum_league_members_role" AS ENUM('admin', 'member');
  CREATE TYPE "public"."enum_notification_log_outcome" AS ENUM('sending', 'sent', 'no-device', 'failed');
  CREATE TABLE "people" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"person_id" varchar NOT NULL,
  	"name" varchar NOT NULL,
  	"aliases" jsonb,
  	"kind" "enum_people_kind" NOT NULL,
  	"fame" numeric NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "questions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"question_id" varchar NOT NULL,
  	"prompt" varchar NOT NULL,
  	"topic" "enum_questions_topic" NOT NULL,
  	"answer_type" "enum_questions_answer_type" DEFAULT 'player' NOT NULL,
  	"difficulty" "enum_questions_difficulty",
  	"answers" jsonb NOT NULL,
  	"sources" jsonb,
  	"notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "matchdays" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"day" varchar,
  	"slot" numeric,
  	"questions" jsonb NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "profiles" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"owner_id" integer NOT NULL,
  	"client_mutation_id" varchar,
  	"name" varchar,
  	"usual_play_minute" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "day_results" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"owner_id" integer NOT NULL,
  	"client_mutation_id" varchar,
  	"day" varchar NOT NULL,
  	"question_ids" jsonb NOT NULL,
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
  
  CREATE TABLE "signings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"owner_id" integer NOT NULL,
  	"client_mutation_id" varchar,
  	"day" varchar NOT NULL,
  	"index" numeric NOT NULL,
  	"question_id" varchar NOT NULL,
  	"served_at" timestamp(3) with time zone NOT NULL,
  	"answered_at" timestamp(3) with time zone,
  	"person" varchar,
  	"band" varchar,
  	"fee" numeric,
  	"share" numeric,
  	"panic" "enum_signings_panic",
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "answer_reports" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"owner_id" integer NOT NULL,
  	"client_mutation_id" varchar,
  	"day" varchar NOT NULL,
  	"index" numeric NOT NULL,
  	"question_id" varchar NOT NULL,
  	"typed" varchar NOT NULL,
  	"why" varchar,
  	"status" "enum_answer_reports_status" DEFAULT 'open' NOT NULL,
  	"accepted_person" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "leagues" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"invite_code" varchar NOT NULL,
  	"members" numeric DEFAULT 0 NOT NULL,
  	"created_by_id" integer NOT NULL,
  	"closed_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "league_members" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"owner_id" integer NOT NULL,
  	"client_mutation_id" varchar,
  	"league_id" integer NOT NULL,
  	"role" "enum_league_members_role" DEFAULT 'member' NOT NULL,
  	"since" timestamp(3) with time zone NOT NULL,
  	"left_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "league_weeks" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"league_id" integer NOT NULL,
  	"week" varchar NOT NULL,
  	"table" jsonb NOT NULL,
  	"winners" jsonb NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "reactions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"owner_id" integer NOT NULL,
  	"client_mutation_id" varchar,
  	"league_id" integer NOT NULL,
  	"signing_id" integer NOT NULL,
  	"day" varchar NOT NULL,
  	"emoji" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "nudges" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"owner_id" integer NOT NULL,
  	"client_mutation_id" varchar,
  	"recipient_id" integer NOT NULL,
  	"league_id" integer NOT NULL,
  	"day" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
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
  
  CREATE TABLE "game_config" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"config" jsonb,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  DROP INDEX "owner_clientMutationId_2_idx";
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1796179293164;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "people_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "questions_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "matchdays_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "profiles_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "day_results_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "signings_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "answer_reports_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "leagues_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "league_members_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "league_weeks_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "reactions_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "nudges_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "notification_prefs_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "notification_log_id" integer;
  ALTER TABLE "profiles" ADD CONSTRAINT "profiles_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "day_results" ADD CONSTRAINT "day_results_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "signings" ADD CONSTRAINT "signings_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "answer_reports" ADD CONSTRAINT "answer_reports_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "leagues" ADD CONSTRAINT "leagues_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "league_members" ADD CONSTRAINT "league_members_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "league_members" ADD CONSTRAINT "league_members_league_id_leagues_id_fk" FOREIGN KEY ("league_id") REFERENCES "public"."leagues"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "league_weeks" ADD CONSTRAINT "league_weeks_league_id_leagues_id_fk" FOREIGN KEY ("league_id") REFERENCES "public"."leagues"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reactions" ADD CONSTRAINT "reactions_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reactions" ADD CONSTRAINT "reactions_league_id_leagues_id_fk" FOREIGN KEY ("league_id") REFERENCES "public"."leagues"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reactions" ADD CONSTRAINT "reactions_signing_id_signings_id_fk" FOREIGN KEY ("signing_id") REFERENCES "public"."signings"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "nudges" ADD CONSTRAINT "nudges_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "nudges" ADD CONSTRAINT "nudges_recipient_id_users_id_fk" FOREIGN KEY ("recipient_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "nudges" ADD CONSTRAINT "nudges_league_id_leagues_id_fk" FOREIGN KEY ("league_id") REFERENCES "public"."leagues"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "notification_prefs" ADD CONSTRAINT "notification_prefs_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "notification_log" ADD CONSTRAINT "notification_log_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE UNIQUE INDEX "people_person_id_idx" ON "people" USING btree ("person_id");
  CREATE INDEX "people_updated_at_idx" ON "people" USING btree ("updated_at");
  CREATE INDEX "people_created_at_idx" ON "people" USING btree ("created_at");
  CREATE UNIQUE INDEX "questions_question_id_idx" ON "questions" USING btree ("question_id");
  CREATE INDEX "questions_updated_at_idx" ON "questions" USING btree ("updated_at");
  CREATE INDEX "questions_created_at_idx" ON "questions" USING btree ("created_at");
  CREATE UNIQUE INDEX "matchdays_day_idx" ON "matchdays" USING btree ("day");
  CREATE UNIQUE INDEX "matchdays_slot_idx" ON "matchdays" USING btree ("slot");
  CREATE INDEX "matchdays_updated_at_idx" ON "matchdays" USING btree ("updated_at");
  CREATE INDEX "matchdays_created_at_idx" ON "matchdays" USING btree ("created_at");
  CREATE INDEX "profiles_owner_idx" ON "profiles" USING btree ("owner_id");
  CREATE INDEX "profiles_client_mutation_id_idx" ON "profiles" USING btree ("client_mutation_id");
  CREATE INDEX "profiles_updated_at_idx" ON "profiles" USING btree ("updated_at");
  CREATE INDEX "profiles_created_at_idx" ON "profiles" USING btree ("created_at");
  CREATE UNIQUE INDEX "owner_clientMutationId_2_idx" ON "profiles" USING btree ("owner_id","client_mutation_id");
  CREATE UNIQUE INDEX "owner_idx" ON "profiles" USING btree ("owner_id");
  CREATE INDEX "day_results_owner_idx" ON "day_results" USING btree ("owner_id");
  CREATE INDEX "day_results_client_mutation_id_idx" ON "day_results" USING btree ("client_mutation_id");
  CREATE INDEX "day_results_day_idx" ON "day_results" USING btree ("day");
  CREATE INDEX "day_results_finished_idx" ON "day_results" USING btree ("finished");
  CREATE INDEX "day_results_updated_at_idx" ON "day_results" USING btree ("updated_at");
  CREATE INDEX "day_results_created_at_idx" ON "day_results" USING btree ("created_at");
  CREATE UNIQUE INDEX "owner_clientMutationId_3_idx" ON "day_results" USING btree ("owner_id","client_mutation_id");
  CREATE UNIQUE INDEX "owner_day_idx" ON "day_results" USING btree ("owner_id","day");
  CREATE INDEX "day_finished_idx" ON "day_results" USING btree ("day","finished");
  CREATE INDEX "signings_owner_idx" ON "signings" USING btree ("owner_id");
  CREATE INDEX "signings_client_mutation_id_idx" ON "signings" USING btree ("client_mutation_id");
  CREATE INDEX "signings_day_idx" ON "signings" USING btree ("day");
  CREATE INDEX "signings_updated_at_idx" ON "signings" USING btree ("updated_at");
  CREATE INDEX "signings_created_at_idx" ON "signings" USING btree ("created_at");
  CREATE UNIQUE INDEX "owner_clientMutationId_4_idx" ON "signings" USING btree ("owner_id","client_mutation_id");
  CREATE UNIQUE INDEX "owner_day_index_idx" ON "signings" USING btree ("owner_id","day","index");
  CREATE INDEX "day_questionId_idx" ON "signings" USING btree ("day","question_id");
  CREATE INDEX "answer_reports_owner_idx" ON "answer_reports" USING btree ("owner_id");
  CREATE INDEX "answer_reports_client_mutation_id_idx" ON "answer_reports" USING btree ("client_mutation_id");
  CREATE INDEX "answer_reports_status_idx" ON "answer_reports" USING btree ("status");
  CREATE INDEX "answer_reports_updated_at_idx" ON "answer_reports" USING btree ("updated_at");
  CREATE INDEX "answer_reports_created_at_idx" ON "answer_reports" USING btree ("created_at");
  CREATE UNIQUE INDEX "owner_clientMutationId_5_idx" ON "answer_reports" USING btree ("owner_id","client_mutation_id");
  CREATE UNIQUE INDEX "leagues_invite_code_idx" ON "leagues" USING btree ("invite_code");
  CREATE INDEX "leagues_created_by_idx" ON "leagues" USING btree ("created_by_id");
  CREATE INDEX "leagues_updated_at_idx" ON "leagues" USING btree ("updated_at");
  CREATE INDEX "leagues_created_at_idx" ON "leagues" USING btree ("created_at");
  CREATE INDEX "league_members_owner_idx" ON "league_members" USING btree ("owner_id");
  CREATE INDEX "league_members_client_mutation_id_idx" ON "league_members" USING btree ("client_mutation_id");
  CREATE INDEX "league_members_league_idx" ON "league_members" USING btree ("league_id");
  CREATE INDEX "league_members_left_at_idx" ON "league_members" USING btree ("left_at");
  CREATE INDEX "league_members_updated_at_idx" ON "league_members" USING btree ("updated_at");
  CREATE INDEX "league_members_created_at_idx" ON "league_members" USING btree ("created_at");
  CREATE UNIQUE INDEX "owner_clientMutationId_6_idx" ON "league_members" USING btree ("owner_id","client_mutation_id");
  CREATE INDEX "league_leftAt_idx" ON "league_members" USING btree ("league_id","left_at");
  CREATE INDEX "league_weeks_league_idx" ON "league_weeks" USING btree ("league_id");
  CREATE INDEX "league_weeks_updated_at_idx" ON "league_weeks" USING btree ("updated_at");
  CREATE INDEX "league_weeks_created_at_idx" ON "league_weeks" USING btree ("created_at");
  CREATE UNIQUE INDEX "league_week_idx" ON "league_weeks" USING btree ("league_id","week");
  CREATE INDEX "reactions_owner_idx" ON "reactions" USING btree ("owner_id");
  CREATE INDEX "reactions_client_mutation_id_idx" ON "reactions" USING btree ("client_mutation_id");
  CREATE INDEX "reactions_league_idx" ON "reactions" USING btree ("league_id");
  CREATE INDEX "reactions_signing_idx" ON "reactions" USING btree ("signing_id");
  CREATE INDEX "reactions_updated_at_idx" ON "reactions" USING btree ("updated_at");
  CREATE INDEX "reactions_created_at_idx" ON "reactions" USING btree ("created_at");
  CREATE UNIQUE INDEX "owner_clientMutationId_7_idx" ON "reactions" USING btree ("owner_id","client_mutation_id");
  CREATE UNIQUE INDEX "owner_signing_league_idx" ON "reactions" USING btree ("owner_id","signing_id","league_id");
  CREATE INDEX "league_day_idx" ON "reactions" USING btree ("league_id","day");
  CREATE INDEX "nudges_owner_idx" ON "nudges" USING btree ("owner_id");
  CREATE INDEX "nudges_client_mutation_id_idx" ON "nudges" USING btree ("client_mutation_id");
  CREATE INDEX "nudges_recipient_idx" ON "nudges" USING btree ("recipient_id");
  CREATE INDEX "nudges_league_idx" ON "nudges" USING btree ("league_id");
  CREATE INDEX "nudges_updated_at_idx" ON "nudges" USING btree ("updated_at");
  CREATE INDEX "nudges_created_at_idx" ON "nudges" USING btree ("created_at");
  CREATE UNIQUE INDEX "owner_clientMutationId_8_idx" ON "nudges" USING btree ("owner_id","client_mutation_id");
  CREATE UNIQUE INDEX "owner_recipient_day_idx" ON "nudges" USING btree ("owner_id","recipient_id","day");
  CREATE INDEX "notification_prefs_owner_idx" ON "notification_prefs" USING btree ("owner_id");
  CREATE INDEX "notification_prefs_client_mutation_id_idx" ON "notification_prefs" USING btree ("client_mutation_id");
  CREATE INDEX "notification_prefs_updated_at_idx" ON "notification_prefs" USING btree ("updated_at");
  CREATE INDEX "notification_prefs_created_at_idx" ON "notification_prefs" USING btree ("created_at");
  CREATE UNIQUE INDEX "owner_clientMutationId_10_idx" ON "notification_prefs" USING btree ("owner_id","client_mutation_id");
  CREATE UNIQUE INDEX "owner_1_idx" ON "notification_prefs" USING btree ("owner_id");
  CREATE INDEX "notification_log_owner_idx" ON "notification_log" USING btree ("owner_id");
  CREATE INDEX "notification_log_client_mutation_id_idx" ON "notification_log" USING btree ("client_mutation_id");
  CREATE INDEX "notification_log_updated_at_idx" ON "notification_log" USING btree ("updated_at");
  CREATE INDEX "notification_log_created_at_idx" ON "notification_log" USING btree ("created_at");
  CREATE UNIQUE INDEX "owner_clientMutationId_11_idx" ON "notification_log" USING btree ("owner_id","client_mutation_id");
  CREATE UNIQUE INDEX "owner_key_idx" ON "notification_log" USING btree ("owner_id","key");
  CREATE INDEX "owner_dayKey_idx" ON "notification_log" USING btree ("owner_id","day_key");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_people_fk" FOREIGN KEY ("people_id") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_questions_fk" FOREIGN KEY ("questions_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_matchdays_fk" FOREIGN KEY ("matchdays_id") REFERENCES "public"."matchdays"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_profiles_fk" FOREIGN KEY ("profiles_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_day_results_fk" FOREIGN KEY ("day_results_id") REFERENCES "public"."day_results"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_signings_fk" FOREIGN KEY ("signings_id") REFERENCES "public"."signings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_answer_reports_fk" FOREIGN KEY ("answer_reports_id") REFERENCES "public"."answer_reports"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_leagues_fk" FOREIGN KEY ("leagues_id") REFERENCES "public"."leagues"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_league_members_fk" FOREIGN KEY ("league_members_id") REFERENCES "public"."league_members"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_league_weeks_fk" FOREIGN KEY ("league_weeks_id") REFERENCES "public"."league_weeks"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_reactions_fk" FOREIGN KEY ("reactions_id") REFERENCES "public"."reactions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_nudges_fk" FOREIGN KEY ("nudges_id") REFERENCES "public"."nudges"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_notification_prefs_fk" FOREIGN KEY ("notification_prefs_id") REFERENCES "public"."notification_prefs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_notification_log_fk" FOREIGN KEY ("notification_log_id") REFERENCES "public"."notification_log"("id") ON DELETE cascade ON UPDATE no action;
  CREATE UNIQUE INDEX "owner_clientMutationId_9_idx" ON "notes" USING btree ("owner_id","client_mutation_id");
  CREATE INDEX "payload_locked_documents_rels_people_id_idx" ON "payload_locked_documents_rels" USING btree ("people_id");
  CREATE INDEX "payload_locked_documents_rels_questions_id_idx" ON "payload_locked_documents_rels" USING btree ("questions_id");
  CREATE INDEX "payload_locked_documents_rels_matchdays_id_idx" ON "payload_locked_documents_rels" USING btree ("matchdays_id");
  CREATE INDEX "payload_locked_documents_rels_profiles_id_idx" ON "payload_locked_documents_rels" USING btree ("profiles_id");
  CREATE INDEX "payload_locked_documents_rels_day_results_id_idx" ON "payload_locked_documents_rels" USING btree ("day_results_id");
  CREATE INDEX "payload_locked_documents_rels_signings_id_idx" ON "payload_locked_documents_rels" USING btree ("signings_id");
  CREATE INDEX "payload_locked_documents_rels_answer_reports_id_idx" ON "payload_locked_documents_rels" USING btree ("answer_reports_id");
  CREATE INDEX "payload_locked_documents_rels_leagues_id_idx" ON "payload_locked_documents_rels" USING btree ("leagues_id");
  CREATE INDEX "payload_locked_documents_rels_league_members_id_idx" ON "payload_locked_documents_rels" USING btree ("league_members_id");
  CREATE INDEX "payload_locked_documents_rels_league_weeks_id_idx" ON "payload_locked_documents_rels" USING btree ("league_weeks_id");
  CREATE INDEX "payload_locked_documents_rels_reactions_id_idx" ON "payload_locked_documents_rels" USING btree ("reactions_id");
  CREATE INDEX "payload_locked_documents_rels_nudges_id_idx" ON "payload_locked_documents_rels" USING btree ("nudges_id");
  CREATE INDEX "payload_locked_documents_rels_notification_prefs_id_idx" ON "payload_locked_documents_rels" USING btree ("notification_prefs_id");
  CREATE INDEX "payload_locked_documents_rels_notification_log_id_idx" ON "payload_locked_documents_rels" USING btree ("notification_log_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "people" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "questions" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "matchdays" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "profiles" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "day_results" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "signings" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "answer_reports" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "leagues" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "league_members" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "league_weeks" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "reactions" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "nudges" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "notification_prefs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "notification_log" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "game_config" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "people" CASCADE;
  DROP TABLE "questions" CASCADE;
  DROP TABLE "matchdays" CASCADE;
  DROP TABLE "profiles" CASCADE;
  DROP TABLE "day_results" CASCADE;
  DROP TABLE "signings" CASCADE;
  DROP TABLE "answer_reports" CASCADE;
  DROP TABLE "leagues" CASCADE;
  DROP TABLE "league_members" CASCADE;
  DROP TABLE "league_weeks" CASCADE;
  DROP TABLE "reactions" CASCADE;
  DROP TABLE "nudges" CASCADE;
  DROP TABLE "notification_prefs" CASCADE;
  DROP TABLE "notification_log" CASCADE;
  DROP TABLE "game_config" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_people_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_questions_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_matchdays_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_profiles_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_day_results_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_signings_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_answer_reports_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_leagues_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_league_members_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_league_weeks_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_reactions_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_nudges_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_notification_prefs_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_notification_log_fk";
  
  DROP INDEX "owner_clientMutationId_9_idx";
  DROP INDEX "payload_locked_documents_rels_people_id_idx";
  DROP INDEX "payload_locked_documents_rels_questions_id_idx";
  DROP INDEX "payload_locked_documents_rels_matchdays_id_idx";
  DROP INDEX "payload_locked_documents_rels_profiles_id_idx";
  DROP INDEX "payload_locked_documents_rels_day_results_id_idx";
  DROP INDEX "payload_locked_documents_rels_signings_id_idx";
  DROP INDEX "payload_locked_documents_rels_answer_reports_id_idx";
  DROP INDEX "payload_locked_documents_rels_leagues_id_idx";
  DROP INDEX "payload_locked_documents_rels_league_members_id_idx";
  DROP INDEX "payload_locked_documents_rels_league_weeks_id_idx";
  DROP INDEX "payload_locked_documents_rels_reactions_id_idx";
  DROP INDEX "payload_locked_documents_rels_nudges_id_idx";
  DROP INDEX "payload_locked_documents_rels_notification_prefs_id_idx";
  DROP INDEX "payload_locked_documents_rels_notification_log_id_idx";
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1795943403143;
  CREATE UNIQUE INDEX "owner_clientMutationId_2_idx" ON "notes" USING btree ("owner_id","client_mutation_id");
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "people_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "questions_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "matchdays_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "profiles_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "day_results_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "signings_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "answer_reports_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "leagues_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "league_members_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "league_weeks_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "reactions_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "nudges_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "notification_prefs_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "notification_log_id";
  DROP TYPE "public"."enum_people_kind";
  DROP TYPE "public"."enum_questions_topic";
  DROP TYPE "public"."enum_questions_answer_type";
  DROP TYPE "public"."enum_questions_difficulty";
  DROP TYPE "public"."enum_signings_panic";
  DROP TYPE "public"."enum_answer_reports_status";
  DROP TYPE "public"."enum_league_members_role";
  DROP TYPE "public"."enum_notification_log_outcome";`)
}
