import type { LostView } from '@ld/roomsnug-core'
import type { ResultRow } from '@/components/boxlid/score-rows'

/** Points, and how they were made: right items found for others, customers served at your own counter. */
export function lostRows(game: LostView): ResultRow[] {
  return game.ranking.map(row => ({
    playerId: row.playerId,
    rank: row.rank,
    value: row.score,
    detail: `Found ${row.sent} for others · ${row.served} served at your counter`,
  }))
}

/** The room's line on a shift: up on the last one, level with it, or short. */
export function beatLine(served: number, last: number): string {
  if (served > last)
    return `Beat the last shift by ${served - last}!`
  if (served === last)
    return 'Level with the last shift.'
  return `${last - served} short of the last shift.`
}
