import type { ClubState, CupSide, CupSides, Fielded, FormationId, GameConfig } from '@ld/pixel-pitch-core'
import type { PayloadRequest } from 'payload'
import { createHmac } from 'node:crypto'
import { crewWeek, cupRating, cupSidesWanted, leagueLabel, levelStarts, pickCupSides } from '@ld/pixel-pitch-core'
import { sql } from '@payloadcms/db-postgres'

// Real clubs in level cups. When a club is about to enter a cup (about once a week), the api looks for other clubs at
// the same league level and takes each one's newest line-up snapshot, so two people are never scheduled together:
// the opponent's side is a copy of what it fielded. What goes in the cup run is its name, crest, kit and line-up,
// never who owns it. With too few clubs near a round's rating, that round is the computer side.

/** How many clubs the search looks at, nearest the cup's middle round first. Enough for every round to choose from. */
export const CANDIDATES = 60

interface Row {
  name: string
  crest: number | string
  kit_primary: string
  kit_secondary: string
  formation: string
  players: Array<Fielded | null>
  names: Array<string | null>
  /** Postgres numerics: they come back as strings. */
  bonus: number | string
  score: number | string
}

/** The tiers a tier's league level spans (the last level is open-ended). */
function levelTiers(tier: number, config: GameConfig): [number, number] {
  const starts = levelStarts(config)
  const level = leagueLabel(tier, config).level
  return [starts[level], level + 1 < starts.length ? starts[level + 1] - 1 : 1_000_000]
}

/**
 * The real clubs a club meets in the cup it enters in this sync, or undefined when it enters none, near the ratings
 * its rounds will have (from `strength`, its line-up score now). `serverSecret` makes the choice: nobody can work out
 * who they will meet.
 */
export async function findCupSides(req: PayloadRequest, input: { ownerId: number | string, clubId: number | string, state: ClubState, now: number, config: GameConfig, serverSecret: string, strength?: number }): Promise<CupSides | undefined> {
  const { ownerId, clubId, state, now, config, serverSecret, strength = 0 } = input
  const wanted = cupSidesWanted(state, now, config)
  if (!wanted)
    return undefined
  const [low, high] = levelTiers(wanted.tier, config)
  const middle = cupRating(wanted.tier, Math.ceil(wanted.cup.rounds / 2), config, strength)
  const db = (req.payload.db as unknown as { drizzle: { execute: (query: unknown) => Promise<{ rows: Row[] }> } }).drizzle
  // Each club's newest snapshot, for clubs at the level other than this one; then the nearest the middle round.
  const result = await db.execute(sql`
    SELECT * FROM (
      SELECT DISTINCT ON (s."owner_id") c."name", c."crest", c."kit_primary", c."kit_secondary", s."formation", s."players", s."names", s."bonus", s."score"
      FROM "lineup_snapshots" AS s
      JOIN "clubs" AS c ON c."owner_id" = s."owner_id"
      WHERE c."tier" BETWEEN ${low} AND ${high} AND s."owner_id" <> ${Number(ownerId)}
      ORDER BY s."owner_id", s."at" DESC
    ) AS latest
    ORDER BY abs(latest."score" - ${middle}), latest."name"
    LIMIT ${CANDIDATES}`)
  const candidates: CupSide[] = result.rows.map(row => ({
    name: row.name,
    crest: Number(row.crest),
    kitPrimary: row.kit_primary,
    kitSecondary: row.kit_secondary,
    rating: Math.round(Number(row.score)),
    lineup: { formation: row.formation as FormationId, players: row.players, names: row.names, bonus: Number(row.bonus) },
  }))
  const salt = createHmac('sha256', serverSecret).update(`cup-sides:${crewWeek(now, config)}:${clubId}`).digest('hex')
  return { cup: wanted.cup.id, tier: wanted.tier, sides: pickCupSides(candidates, wanted.cup, wanted.tier, salt, config, strength) }
}
