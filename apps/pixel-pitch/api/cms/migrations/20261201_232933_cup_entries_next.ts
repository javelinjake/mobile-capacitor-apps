import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1796167773487;
  ALTER TABLE "cup_entries" ADD COLUMN "next" jsonb;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1796064174002;
  ALTER TABLE "cup_entries" DROP COLUMN "next";`)
}
