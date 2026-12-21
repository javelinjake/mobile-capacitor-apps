import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

// One active crew per player, kept by the database: `active_owner` is the owner while a membership is active. The
// newest active membership of each player takes it.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1795992133440;
  ALTER TABLE "crew_members" ADD COLUMN "active_owner" numeric;
  UPDATE "crew_members" AS m SET "active_owner" = m."owner_id"
    FROM (SELECT DISTINCT ON ("owner_id") "id" FROM "crew_members" WHERE "status" = 'member' AND "left_at" IS NULL ORDER BY "owner_id", "since" DESC) AS newest
    WHERE m."id" = newest."id";
  CREATE UNIQUE INDEX "crew_members_active_owner_idx" ON "crew_members" USING btree ("active_owner");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "crew_members_active_owner_idx";
  ALTER TABLE "rate_limits" ALTER COLUMN "last_request" SET DEFAULT 1795983767754;
  ALTER TABLE "crew_members" DROP COLUMN "active_owner";`)
}
