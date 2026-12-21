import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1796061290784;
  ALTER TABLE "crews" ADD COLUMN "treasury" numeric DEFAULT 0 NOT NULL;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1795992133440;
  ALTER TABLE "crews" DROP COLUMN "treasury";`)
}
