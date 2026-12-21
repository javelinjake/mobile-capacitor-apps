import type { RoomView } from '@ld/roomsnug-core'
import { BoxPanel } from '@ld/ui'
import { PlayerCounter } from '@/components/boxlid/PlayerBits'

/**
 * The running board for this room: points for where each player finished in each game, added up. Shown once a game
 * has been played. Players are listed best first, and level players share a place.
 */
export function RoomScores({ room }: { room: RoomView }) {
  if (room.gamesPlayed === 0)
    return null
  const rows = room.players
    .map(player => ({ player, points: room.scores[player.id] ?? 0 }))
    .sort((a, b) => b.points - a.points)
    .map((row, index, all) => ({ ...row, rank: all.findIndex(other => other.points === row.points) + 1, index }))
  return (
    <section className="flex flex-col gap-2" aria-label="Room scores">
      <div className="flex items-baseline justify-between">
        <h2 className="ld-display text-lg">Room scores</h2>
        <span className="text-[13px] font-bold">{`${room.gamesPlayed} ${room.gamesPlayed === 1 ? 'game' : 'games'} played`}</span>
      </div>
      <BoxPanel as="ol" className="flex flex-col divide-y-2 divide-base-content">
        {rows.map(row => (
          <li key={row.player.id} className="flex items-center gap-2.5 px-3 py-2">
            <span className="ld-display ld-tabular w-6 text-lg">{row.rank}</span>
            <PlayerCounter themeId={room.themeId} player={row.player} size={26} />
            <span className="min-w-0 flex-1 truncate text-[15px] font-bold">{`${row.player.name}${row.player.id === room.you ? ' (you)' : ''}`}</span>
            <span className="ld-display ld-tabular text-lg">{row.points}</span>
          </li>
        ))}
      </BoxPanel>
    </section>
  )
}
