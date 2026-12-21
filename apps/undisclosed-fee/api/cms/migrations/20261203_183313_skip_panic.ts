import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_signings_panic" ADD VALUE 'skip';
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1796322793332;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "signings" ALTER COLUMN "panic" SET DATA TYPE text;
  -- A skip is the old "gave up": a timeout, so the narrower type takes every row.
  UPDATE "signings" SET "panic" = 'timeout' WHERE "panic" = 'skip';
  DROP TYPE "public"."enum_signings_panic";
  CREATE TYPE "public"."enum_signings_panic" AS ENUM('wrong', 'timeout');
  ALTER TABLE "signings" ALTER COLUMN "panic" SET DATA TYPE "public"."enum_signings_panic" USING "panic"::"public"."enum_signings_panic";
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1796295830220;`)
}
