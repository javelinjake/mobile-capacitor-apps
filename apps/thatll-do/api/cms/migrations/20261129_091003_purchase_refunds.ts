import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "purchase_events" ALTER COLUMN "result" SET DATA TYPE varchar;
  ALTER TABLE "purchase_events" ADD COLUMN "transaction_id" varchar;
  ALTER TABLE "purchase_events" ADD COLUMN "environment" varchar;
  ALTER TABLE "purchase_events" ADD COLUMN "granted" jsonb;
  CREATE INDEX "purchase_events_transaction_id_idx" ON "purchase_events" USING btree ("transaction_id");
  DROP TYPE "public"."enum_purchase_events_result";`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_purchase_events_result" AS ENUM('applied', 'ignored');
  DROP INDEX "purchase_events_transaction_id_idx";
  ALTER TABLE "purchase_events" ALTER COLUMN "result" SET DATA TYPE "public"."enum_purchase_events_result" USING "result"::"public"."enum_purchase_events_result";
  ALTER TABLE "purchase_events" DROP COLUMN "transaction_id";
  ALTER TABLE "purchase_events" DROP COLUMN "environment";
  ALTER TABLE "purchase_events" DROP COLUMN "granted";`)
}
