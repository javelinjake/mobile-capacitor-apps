import type { PayloadRequest } from 'payload'
import { DAY } from '@ld/mother-dough-core'
import { sql } from '@payloadcms/db-postgres'
import { date } from './data'
import { ask } from './sql'

/** What the first test of the game turns on, worked out from the tree itself, so it needs nobody's consent. */
export interface FamilyNumbers {
  /** Players who have had a starter for at least this many days. */
  players: number
  /** How many of them have given a piece away, and had a piece of theirs taken home. */
  gaveAPiece: number
  pieceTakenHome: number
  /** How many of them still feed theirs. */
  stillFeeding: number
}

/** Only players who have had long enough are counted: somebody who started this morning hasn't had the chance to split. */
export async function familyNumbers(req: PayloadRequest, { now, daysAtLeast }: { now: number, daysAtLeast: number }): Promise<FamilyNumbers> {
  const [row] = await ask<Record<keyof FamilyNumbers, string>>(req, sql`
    SELECT count(*) AS "players",
      count(*) FILTER (WHERE EXISTS (SELECT 1 FROM "gifts" AS g WHERE g."from_id" = k."starter_id")) AS "gaveAPiece",
      count(*) FILTER (WHERE EXISTS (SELECT 1 FROM "gifts" AS g WHERE g."from_id" = k."starter_id" AND g."opened_at" IS NOT NULL)) AS "pieceTakenHome",
      count(*) FILTER (WHERE k."living_until" > ${date(now)}) AS "stillFeeding"
    FROM "keepers" AS k
    WHERE k."home_at" <= ${date(now - daysAtLeast * DAY)}`)
  return { players: Number(row!.players), gaveAPiece: Number(row!.gaveAPiece), pieceTakenHome: Number(row!.pieceTakenHome), stillFeeding: Number(row!.stillFeeding) }
}
