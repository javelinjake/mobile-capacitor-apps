import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1797335479037;
  ALTER TABLE "gauntlet_runs" ADD COLUMN "last" jsonb;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1797022596980;
  ALTER TABLE "gauntlet_runs" DROP COLUMN "last";`)
}
