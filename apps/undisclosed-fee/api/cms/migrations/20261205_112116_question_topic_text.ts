import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "questions" ALTER COLUMN "topic" SET DATA TYPE varchar;
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1796469676434;
  DROP TYPE "public"."enum_questions_topic";`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_questions_topic" AS ENUM('premier-league', '90s-football', 'world-cups', 'european-nights', 'england', 'managers', 'cult-heroes');
  ALTER TABLE "questions" ALTER COLUMN "topic" SET DATA TYPE "public"."enum_questions_topic" USING "topic"::"public"."enum_questions_topic";
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1796322793332;`)
}
