import type { TeaView } from '@ld/roomsnug-core'
import type { ResultRow } from '@/components/boxlid/score-rows'
import { DEFAULT_CONFIG } from '@ld/roomsnug-core'

/** Tea left, and when each player rang the bell. */
export function teaRows(game: TeaView): ResultRow[] {
  return game.ranking.map((row) => {
    const bell = game.bells.find(entry => entry.by === row.playerId)
    const at = bell ? Math.max(0, Math.round((bell.at - DEFAULT_CONFIG.tea.bellDelayMs - game.rideStartAt) / 1000)) : null
    return {
      playerId: row.playerId,
      rank: row.rank,
      value: `${row.score}%`,
      detail: at === null ? 'Never rang the bell' : `Rang the bell at ${at} seconds`,
    }
  })
}
