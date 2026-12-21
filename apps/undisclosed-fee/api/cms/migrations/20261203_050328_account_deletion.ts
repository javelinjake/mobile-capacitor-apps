import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "leagues" ALTER COLUMN "created_by_id" DROP NOT NULL;
  ALTER TABLE "reactions" ALTER COLUMN "signing_id" DROP NOT NULL;
  ALTER TABLE "nudges" ALTER COLUMN "recipient_id" DROP NOT NULL;
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1796274208458;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "leagues" ALTER COLUMN "created_by_id" SET NOT NULL;
  ALTER TABLE "reactions" ALTER COLUMN "signing_id" SET NOT NULL;
  ALTER TABLE "nudges" ALTER COLUMN "recipient_id" SET NOT NULL;
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1796179293164;`)
}
