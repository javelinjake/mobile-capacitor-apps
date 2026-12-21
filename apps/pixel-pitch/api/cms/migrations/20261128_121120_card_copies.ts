import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

// One card per footballer: spare copies stack on the card. Existing rows start with none; the game folds any
// duplicate cards a club already has into copies the first time it loads the club (collapseDuplicates).
// The generator also offered the app_bundles table, which 20261123_214729_ota_bundles already creates (the snapshot
// before this one was made without it), so only the new column is here.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "cards" ADD COLUMN "copies" numeric DEFAULT 0 NOT NULL;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "cards" DROP COLUMN "copies";`)
}
