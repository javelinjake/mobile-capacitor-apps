import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_users_role" AS ENUM('member', 'admin');
  CREATE TYPE "public"."enum_devices_platform" AS ENUM('ios', 'android', 'web');
  CREATE TYPE "public"."enum_idempotency_keys_status" AS ENUM('pending', 'done');
  CREATE TYPE "public"."enum_people_kind" AS ENUM('driver', 'boss', 'team', 'circuit');
  CREATE TYPE "public"."enum_questions_answer_type" AS ENUM('driver', 'boss', 'team', 'circuit', 'any');
  CREATE TYPE "public"."enum_questions_difficulty" AS ENUM('easy', 'medium', 'hard');
  CREATE TYPE "public"."enum_signings_panic" AS ENUM('wrong', 'timeout', 'skip');
  CREATE TYPE "public"."enum_answer_reports_status" AS ENUM('open', 'accepted', 'rejected');
  CREATE TYPE "public"."enum_league_members_role" AS ENUM('admin', 'member');
  CREATE TYPE "public"."enum_notification_log_outcome" AS ENUM('sending', 'sent', 'no-device', 'failed');
  CREATE TABLE "users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"email" varchar NOT NULL,
  	"email_verified" boolean DEFAULT false,
  	"name" varchar,
  	"image" varchar,
  	"is_anonymous" boolean DEFAULT false,
  	"role" "enum_users_role" DEFAULT 'member' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "private_media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"owner_id" integer NOT NULL,
  	"client_mutation_id" varchar,
  	"alt" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric,
  	"sizes_thumb_url" varchar,
  	"sizes_thumb_width" numeric,
  	"sizes_thumb_height" numeric,
  	"sizes_thumb_mime_type" varchar,
  	"sizes_thumb_filesize" numeric,
  	"sizes_thumb_filename" varchar,
  	"sizes_medium_url" varchar,
  	"sizes_medium_width" numeric,
  	"sizes_medium_height" numeric,
  	"sizes_medium_mime_type" varchar,
  	"sizes_medium_filesize" numeric,
  	"sizes_medium_filename" varchar,
  	"sizes_large_url" varchar,
  	"sizes_large_width" numeric,
  	"sizes_large_height" numeric,
  	"sizes_large_mime_type" varchar,
  	"sizes_large_filesize" numeric,
  	"sizes_large_filename" varchar
  );
  
  CREATE TABLE "devices" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"owner_id" integer NOT NULL,
  	"client_mutation_id" varchar,
  	"token" varchar NOT NULL,
  	"platform" "enum_devices_platform" NOT NULL,
  	"app_version" varchar,
  	"last_seen_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "entitlements" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"owner_id" integer NOT NULL,
  	"entitlement" varchar NOT NULL,
  	"active" boolean DEFAULT false NOT NULL,
  	"expires_at" timestamp(3) with time zone,
  	"product_id" varchar,
  	"store" varchar,
  	"last_event_id" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "purchase_events" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"event_id" varchar NOT NULL,
  	"type" varchar NOT NULL,
  	"app_user_id" varchar,
  	"transaction_id" varchar,
  	"environment" varchar,
  	"result" varchar NOT NULL,
  	"granted" jsonb,
  	"payload" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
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
  
  CREATE TABLE "idempotency_keys" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"owner_id" integer NOT NULL,
  	"route" varchar NOT NULL,
  	"key" varchar NOT NULL,
  	"status" "enum_idempotency_keys_status" DEFAULT 'pending' NOT NULL,
  	"response_status" numeric,
  	"response_body" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "action_throttles" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "app_bundles" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"app_id" varchar NOT NULL,
  	"native_version" varchar NOT NULL,
  	"version" varchar NOT NULL,
  	"url" varchar NOT NULL,
  	"checksum" varchar NOT NULL,
  	"active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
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
  	"topic" varchar NOT NULL,
  	"answer_type" "enum_questions_answer_type" DEFAULT 'driver' NOT NULL,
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
  	"created_by_id" integer,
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
  	"signing_id" integer,
  	"day" varchar NOT NULL,
  	"emoji" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "nudges" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"owner_id" integer NOT NULL,
  	"client_mutation_id" varchar,
  	"recipient_id" integer,
  	"league_id" integer NOT NULL,
  	"day" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "notes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"owner_id" integer NOT NULL,
  	"client_mutation_id" varchar,
  	"title" varchar NOT NULL,
  	"body" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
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
  
  CREATE TABLE "sessions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"expires_at" timestamp(3) with time zone NOT NULL,
  	"token" varchar NOT NULL,
  	"ip_address" varchar,
  	"user_agent" varchar,
  	"user_id" integer NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "accounts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"account_id" varchar NOT NULL,
  	"provider_id" varchar NOT NULL,
  	"user_id" integer NOT NULL,
  	"access_token" varchar,
  	"refresh_token" varchar,
  	"id_token" varchar,
  	"access_token_expires_at" timestamp(3) with time zone,
  	"refresh_token_expires_at" timestamp(3) with time zone,
  	"scope" varchar,
  	"password" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "verifications" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"identifier" varchar NOT NULL,
  	"value" varchar NOT NULL,
  	"expires_at" timestamp(3) with time zone NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "rate_limits" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"count" numeric NOT NULL,
  	"last_request" numeric DEFAULT 1796476004669 NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer,
  	"private_media_id" integer,
  	"devices_id" integer,
  	"entitlements_id" integer,
  	"purchase_events_id" integer,
  	"ad_reward_events_id" integer,
  	"idempotency_keys_id" integer,
  	"action_throttles_id" integer,
  	"app_bundles_id" integer,
  	"people_id" integer,
  	"questions_id" integer,
  	"matchdays_id" integer,
  	"profiles_id" integer,
  	"day_results_id" integer,
  	"signings_id" integer,
  	"answer_reports_id" integer,
  	"leagues_id" integer,
  	"league_members_id" integer,
  	"league_weeks_id" integer,
  	"reactions_id" integer,
  	"nudges_id" integer,
  	"notes_id" integer,
  	"past_plays_id" integer,
  	"notification_prefs_id" integer,
  	"notification_log_id" integer,
  	"sessions_id" integer,
  	"accounts_id" integer,
  	"verifications_id" integer,
  	"rate_limits_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "game_config" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"config" jsonb,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "private_media" ADD CONSTRAINT "private_media_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "devices" ADD CONSTRAINT "devices_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "entitlements" ADD CONSTRAINT "entitlements_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "idempotency_keys" ADD CONSTRAINT "idempotency_keys_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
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
  ALTER TABLE "notes" ADD CONSTRAINT "notes_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "past_plays" ADD CONSTRAINT "past_plays_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "notification_prefs" ADD CONSTRAINT "notification_prefs_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "notification_log" ADD CONSTRAINT "notification_log_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_private_media_fk" FOREIGN KEY ("private_media_id") REFERENCES "public"."private_media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_devices_fk" FOREIGN KEY ("devices_id") REFERENCES "public"."devices"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_entitlements_fk" FOREIGN KEY ("entitlements_id") REFERENCES "public"."entitlements"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_purchase_events_fk" FOREIGN KEY ("purchase_events_id") REFERENCES "public"."purchase_events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_ad_reward_events_fk" FOREIGN KEY ("ad_reward_events_id") REFERENCES "public"."ad_reward_events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_idempotency_keys_fk" FOREIGN KEY ("idempotency_keys_id") REFERENCES "public"."idempotency_keys"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_action_throttles_fk" FOREIGN KEY ("action_throttles_id") REFERENCES "public"."action_throttles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_app_bundles_fk" FOREIGN KEY ("app_bundles_id") REFERENCES "public"."app_bundles"("id") ON DELETE cascade ON UPDATE no action;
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
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_notes_fk" FOREIGN KEY ("notes_id") REFERENCES "public"."notes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_past_plays_fk" FOREIGN KEY ("past_plays_id") REFERENCES "public"."past_plays"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_notification_prefs_fk" FOREIGN KEY ("notification_prefs_id") REFERENCES "public"."notification_prefs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_notification_log_fk" FOREIGN KEY ("notification_log_id") REFERENCES "public"."notification_log"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_sessions_fk" FOREIGN KEY ("sessions_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_accounts_fk" FOREIGN KEY ("accounts_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_verifications_fk" FOREIGN KEY ("verifications_id") REFERENCES "public"."verifications"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_rate_limits_fk" FOREIGN KEY ("rate_limits_id") REFERENCES "public"."rate_limits"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE INDEX "private_media_owner_idx" ON "private_media" USING btree ("owner_id");
  CREATE INDEX "private_media_client_mutation_id_idx" ON "private_media" USING btree ("client_mutation_id");
  CREATE INDEX "private_media_updated_at_idx" ON "private_media" USING btree ("updated_at");
  CREATE INDEX "private_media_created_at_idx" ON "private_media" USING btree ("created_at");
  CREATE UNIQUE INDEX "private_media_filename_idx" ON "private_media" USING btree ("filename");
  CREATE INDEX "private_media_sizes_thumb_sizes_thumb_filename_idx" ON "private_media" USING btree ("sizes_thumb_filename");
  CREATE INDEX "private_media_sizes_medium_sizes_medium_filename_idx" ON "private_media" USING btree ("sizes_medium_filename");
  CREATE INDEX "private_media_sizes_large_sizes_large_filename_idx" ON "private_media" USING btree ("sizes_large_filename");
  CREATE UNIQUE INDEX "owner_clientMutationId_idx" ON "private_media" USING btree ("owner_id","client_mutation_id");
  CREATE INDEX "devices_owner_idx" ON "devices" USING btree ("owner_id");
  CREATE INDEX "devices_client_mutation_id_idx" ON "devices" USING btree ("client_mutation_id");
  CREATE INDEX "devices_updated_at_idx" ON "devices" USING btree ("updated_at");
  CREATE INDEX "devices_created_at_idx" ON "devices" USING btree ("created_at");
  CREATE UNIQUE INDEX "owner_clientMutationId_1_idx" ON "devices" USING btree ("owner_id","client_mutation_id");
  CREATE UNIQUE INDEX "owner_token_idx" ON "devices" USING btree ("owner_id","token");
  CREATE INDEX "entitlements_owner_idx" ON "entitlements" USING btree ("owner_id");
  CREATE INDEX "entitlements_updated_at_idx" ON "entitlements" USING btree ("updated_at");
  CREATE INDEX "entitlements_created_at_idx" ON "entitlements" USING btree ("created_at");
  CREATE UNIQUE INDEX "owner_entitlement_idx" ON "entitlements" USING btree ("owner_id","entitlement");
  CREATE UNIQUE INDEX "purchase_events_event_id_idx" ON "purchase_events" USING btree ("event_id");
  CREATE INDEX "purchase_events_app_user_id_idx" ON "purchase_events" USING btree ("app_user_id");
  CREATE INDEX "purchase_events_transaction_id_idx" ON "purchase_events" USING btree ("transaction_id");
  CREATE INDEX "purchase_events_updated_at_idx" ON "purchase_events" USING btree ("updated_at");
  CREATE INDEX "purchase_events_created_at_idx" ON "purchase_events" USING btree ("created_at");
  CREATE UNIQUE INDEX "ad_reward_events_transaction_id_idx" ON "ad_reward_events" USING btree ("transaction_id");
  CREATE INDEX "ad_reward_events_user_id_idx" ON "ad_reward_events" USING btree ("user_id");
  CREATE INDEX "ad_reward_events_updated_at_idx" ON "ad_reward_events" USING btree ("updated_at");
  CREATE INDEX "ad_reward_events_created_at_idx" ON "ad_reward_events" USING btree ("created_at");
  CREATE INDEX "idempotency_keys_owner_idx" ON "idempotency_keys" USING btree ("owner_id");
  CREATE INDEX "idempotency_keys_updated_at_idx" ON "idempotency_keys" USING btree ("updated_at");
  CREATE INDEX "idempotency_keys_created_at_idx" ON "idempotency_keys" USING btree ("created_at");
  CREATE UNIQUE INDEX "owner_route_key_idx" ON "idempotency_keys" USING btree ("owner_id","route","key");
  CREATE INDEX "action_throttles_key_idx" ON "action_throttles" USING btree ("key");
  CREATE INDEX "action_throttles_updated_at_idx" ON "action_throttles" USING btree ("updated_at");
  CREATE INDEX "action_throttles_created_at_idx" ON "action_throttles" USING btree ("created_at");
  CREATE INDEX "app_bundles_updated_at_idx" ON "app_bundles" USING btree ("updated_at");
  CREATE INDEX "app_bundles_created_at_idx" ON "app_bundles" USING btree ("created_at");
  CREATE INDEX "appId_nativeVersion_idx" ON "app_bundles" USING btree ("app_id","native_version");
  CREATE UNIQUE INDEX "appId_version_idx" ON "app_bundles" USING btree ("app_id","version");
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
  CREATE INDEX "notes_owner_idx" ON "notes" USING btree ("owner_id");
  CREATE INDEX "notes_client_mutation_id_idx" ON "notes" USING btree ("client_mutation_id");
  CREATE INDEX "notes_updated_at_idx" ON "notes" USING btree ("updated_at");
  CREATE INDEX "notes_created_at_idx" ON "notes" USING btree ("created_at");
  CREATE UNIQUE INDEX "owner_clientMutationId_9_idx" ON "notes" USING btree ("owner_id","client_mutation_id");
  CREATE INDEX "past_plays_owner_idx" ON "past_plays" USING btree ("owner_id");
  CREATE INDEX "past_plays_client_mutation_id_idx" ON "past_plays" USING btree ("client_mutation_id");
  CREATE INDEX "past_plays_day_idx" ON "past_plays" USING btree ("day");
  CREATE INDEX "past_plays_updated_at_idx" ON "past_plays" USING btree ("updated_at");
  CREATE INDEX "past_plays_created_at_idx" ON "past_plays" USING btree ("created_at");
  CREATE UNIQUE INDEX "owner_clientMutationId_10_idx" ON "past_plays" USING btree ("owner_id","client_mutation_id");
  CREATE UNIQUE INDEX "owner_day_1_idx" ON "past_plays" USING btree ("owner_id","day");
  CREATE INDEX "notification_prefs_owner_idx" ON "notification_prefs" USING btree ("owner_id");
  CREATE INDEX "notification_prefs_client_mutation_id_idx" ON "notification_prefs" USING btree ("client_mutation_id");
  CREATE INDEX "notification_prefs_updated_at_idx" ON "notification_prefs" USING btree ("updated_at");
  CREATE INDEX "notification_prefs_created_at_idx" ON "notification_prefs" USING btree ("created_at");
  CREATE UNIQUE INDEX "owner_clientMutationId_11_idx" ON "notification_prefs" USING btree ("owner_id","client_mutation_id");
  CREATE UNIQUE INDEX "owner_1_idx" ON "notification_prefs" USING btree ("owner_id");
  CREATE INDEX "notification_log_owner_idx" ON "notification_log" USING btree ("owner_id");
  CREATE INDEX "notification_log_client_mutation_id_idx" ON "notification_log" USING btree ("client_mutation_id");
  CREATE INDEX "notification_log_updated_at_idx" ON "notification_log" USING btree ("updated_at");
  CREATE INDEX "notification_log_created_at_idx" ON "notification_log" USING btree ("created_at");
  CREATE UNIQUE INDEX "owner_clientMutationId_12_idx" ON "notification_log" USING btree ("owner_id","client_mutation_id");
  CREATE UNIQUE INDEX "owner_key_idx" ON "notification_log" USING btree ("owner_id","key");
  CREATE INDEX "owner_dayKey_idx" ON "notification_log" USING btree ("owner_id","day_key");
  CREATE UNIQUE INDEX "sessions_token_idx" ON "sessions" USING btree ("token");
  CREATE INDEX "sessions_user_idx" ON "sessions" USING btree ("user_id");
  CREATE INDEX "sessions_updated_at_idx" ON "sessions" USING btree ("updated_at");
  CREATE INDEX "sessions_created_at_idx" ON "sessions" USING btree ("created_at");
  CREATE INDEX "accounts_user_idx" ON "accounts" USING btree ("user_id");
  CREATE INDEX "accounts_updated_at_idx" ON "accounts" USING btree ("updated_at");
  CREATE INDEX "accounts_created_at_idx" ON "accounts" USING btree ("created_at");
  CREATE INDEX "verifications_updated_at_idx" ON "verifications" USING btree ("updated_at");
  CREATE INDEX "verifications_created_at_idx" ON "verifications" USING btree ("created_at");
  CREATE UNIQUE INDEX "rate_limits_key_idx" ON "rate_limits" USING btree ("key");
  CREATE INDEX "rate_limits_updated_at_idx" ON "rate_limits" USING btree ("updated_at");
  CREATE INDEX "rate_limits_created_at_idx" ON "rate_limits" USING btree ("created_at");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_locked_documents_rels_private_media_id_idx" ON "payload_locked_documents_rels" USING btree ("private_media_id");
  CREATE INDEX "payload_locked_documents_rels_devices_id_idx" ON "payload_locked_documents_rels" USING btree ("devices_id");
  CREATE INDEX "payload_locked_documents_rels_entitlements_id_idx" ON "payload_locked_documents_rels" USING btree ("entitlements_id");
  CREATE INDEX "payload_locked_documents_rels_purchase_events_id_idx" ON "payload_locked_documents_rels" USING btree ("purchase_events_id");
  CREATE INDEX "payload_locked_documents_rels_ad_reward_events_id_idx" ON "payload_locked_documents_rels" USING btree ("ad_reward_events_id");
  CREATE INDEX "payload_locked_documents_rels_idempotency_keys_id_idx" ON "payload_locked_documents_rels" USING btree ("idempotency_keys_id");
  CREATE INDEX "payload_locked_documents_rels_action_throttles_id_idx" ON "payload_locked_documents_rels" USING btree ("action_throttles_id");
  CREATE INDEX "payload_locked_documents_rels_app_bundles_id_idx" ON "payload_locked_documents_rels" USING btree ("app_bundles_id");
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
  CREATE INDEX "payload_locked_documents_rels_notes_id_idx" ON "payload_locked_documents_rels" USING btree ("notes_id");
  CREATE INDEX "payload_locked_documents_rels_past_plays_id_idx" ON "payload_locked_documents_rels" USING btree ("past_plays_id");
  CREATE INDEX "payload_locked_documents_rels_notification_prefs_id_idx" ON "payload_locked_documents_rels" USING btree ("notification_prefs_id");
  CREATE INDEX "payload_locked_documents_rels_notification_log_id_idx" ON "payload_locked_documents_rels" USING btree ("notification_log_id");
  CREATE INDEX "payload_locked_documents_rels_sessions_id_idx" ON "payload_locked_documents_rels" USING btree ("sessions_id");
  CREATE INDEX "payload_locked_documents_rels_accounts_id_idx" ON "payload_locked_documents_rels" USING btree ("accounts_id");
  CREATE INDEX "payload_locked_documents_rels_verifications_id_idx" ON "payload_locked_documents_rels" USING btree ("verifications_id");
  CREATE INDEX "payload_locked_documents_rels_rate_limits_id_idx" ON "payload_locked_documents_rels" USING btree ("rate_limits_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "users" CASCADE;
  DROP TABLE "private_media" CASCADE;
  DROP TABLE "devices" CASCADE;
  DROP TABLE "entitlements" CASCADE;
  DROP TABLE "purchase_events" CASCADE;
  DROP TABLE "ad_reward_events" CASCADE;
  DROP TABLE "idempotency_keys" CASCADE;
  DROP TABLE "action_throttles" CASCADE;
  DROP TABLE "app_bundles" CASCADE;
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
  DROP TABLE "notes" CASCADE;
  DROP TABLE "past_plays" CASCADE;
  DROP TABLE "notification_prefs" CASCADE;
  DROP TABLE "notification_log" CASCADE;
  DROP TABLE "sessions" CASCADE;
  DROP TABLE "accounts" CASCADE;
  DROP TABLE "verifications" CASCADE;
  DROP TABLE "rate_limits" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "game_config" CASCADE;
  DROP TYPE "public"."enum_users_role";
  DROP TYPE "public"."enum_devices_platform";
  DROP TYPE "public"."enum_idempotency_keys_status";
  DROP TYPE "public"."enum_people_kind";
  DROP TYPE "public"."enum_questions_answer_type";
  DROP TYPE "public"."enum_questions_difficulty";
  DROP TYPE "public"."enum_signings_panic";
  DROP TYPE "public"."enum_answer_reports_status";
  DROP TYPE "public"."enum_league_members_role";
  DROP TYPE "public"."enum_notification_log_outcome";`)
}
