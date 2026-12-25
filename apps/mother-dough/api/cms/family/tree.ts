import type { FounderId, LookId, Relative } from '@ld/mother-dough-core'
import type { PayloadRequest } from 'payload'
import { FAMILY, founderById } from '@ld/mother-dough-core'
import { sql } from '@payloadcms/db-postgres'
import { date } from './data'
import { ask } from './sql'

interface Row {
  id: number
  parent_id: number | null
  /** Postgres numerics and counts come back as strings. */
  generation: string
  founded_as: FounderId | null
  born: string
  name: string | null
  town: string | null
  look: LookId | null
  living: boolean
  living_in_all: string
}

/**
 * Everyone in a starter's family, and how many of them are living, in one question to the database.
 *
 * The first 500 go to the phone: the line he comes down from, then everyone who comes from him, then the rest from the
 * oldest generation down. In that order nobody is ever sent without the one they were split from, so the tree always
 * joins up. The count is of the whole family, however many are sent.
 */
export async function readFamily(req: PayloadRequest, { starter, founder, now }: { starter: number, founder: FounderId, now: number }): Promise<{ living: number, relatives: Relative[] }> {
  const rows = await ask<Row>(req, sql`
    WITH RECURSIVE
      above AS (
        SELECT "id", "parent_id" FROM "starters" WHERE "id" = ${starter}
        UNION ALL
        SELECT s."id", s."parent_id" FROM "starters" AS s JOIN above ON s."id" = above."parent_id"
      ),
      below AS (
        SELECT "id" FROM "starters" WHERE "parent_id" = ${starter}
        UNION ALL
        SELECT s."id" FROM "starters" AS s JOIN below ON s."parent_id" = below."id"
      )
    SELECT s."id", s."parent_id", s."generation", s."founded_as", s."born", k."town", k."look",
      CASE WHEN k."name_status" IN ('fine', 'allowed') OR s."id" = ${starter} THEN k."name" END AS "name",
      coalesce(k."living_until" > ${date(now)}, false) AS "living",
      count(*) FILTER (WHERE k."living_until" > ${date(now)}) OVER () AS "living_in_all"
    FROM "starters" AS s
    LEFT JOIN "keepers" AS k ON k."starter_id" = s."id"
    WHERE s."founder" = ${founder}
    ORDER BY
      CASE WHEN s."id" IN (SELECT "id" FROM above) THEN 0 WHEN s."id" IN (SELECT "id" FROM below) THEN 1 ELSE 2 END,
      s."generation", s."id"
    LIMIT ${FAMILY.mostShown}`)

  return {
    living: Number(rows[0]?.living_in_all ?? 0),
    relatives: rows.map(row => ({
      id: String(row.id),
      parent: row.parent_id === null ? null : String(row.parent_id),
      generation: Number(row.generation),
      ...row.founded_as ? { founder: row.founded_as } : {},
      name: row.name,
      born: new Date(row.born).getTime(),
      town: row.town,
      look: row.look ?? (row.founded_as ? founderById(row.founded_as).look : 'red'),
      living: row.living,
      isMine: row.id === starter,
    })),
  }
}

/** How many are living in each family that has anybody in it. */
export async function livingByFounder(req: PayloadRequest, now: number): Promise<Map<FounderId, number>> {
  const rows = await ask<{ founder: FounderId, living: string }>(req, sql`
    SELECT s."founder", count(*) AS "living"
    FROM "keepers" AS k JOIN "starters" AS s ON s."id" = k."starter_id"
    WHERE k."living_until" > ${date(now)}
    GROUP BY s."founder"`)
  return new Map(rows.map(({ founder, living }) => [founder, Number(living)]))
}
