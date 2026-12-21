import type { RoomView } from '@ld/roomsnug-core'
import type { ResultRow } from './score-rows'
import { BoxPanel, Tag } from '@ld/ui'
import { listNames, nameOf, playerOf } from '@/hooks/use-room'
import { rankTile } from './rank'

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/**
 * A game's final scores: who won, then everyone in order with what the game gave them in room points. Every game
 * that ends on scores uses this, so they all read the same.
 */
export function ScoreTable({ room, rows, label = 'Scores for this game' }: { room: RoomView, rows: ResultRow[], label?: string }) {
  const winners = rows.filter(row => row.rank === 1)
  const youWon = winners.some(row => row.playerId === room.you)
  const title = winners.length === 0
    ? 'No winner this time'
    : winners.length > 1 ? 'It\'s a tie' : youWon ? 'You win' : `${nameOf(room, winners[0]?.playerId)} wins`
  return (
    <>
      <BoxPanel shadow className="flex flex-col items-start gap-1.5 px-4 py-3.5">
        <Tag tone="accent" tilt className="px-2 text-[13px]">{winners.length > 1 ? 'Winners' : 'Winner'}</Tag>
        <h1 className="ld-display break-words text-[42px] leading-[1.05]">{title}</h1>
        <span className="text-sm font-semibold">{winners.length > 1 ? capitalise(listNames(winners.map(row => nameOf(room, row.playerId)))) : winners[0]?.detail}</span>
      </BoxPanel>
      <h2 className="rs-label">{label}</h2>
      <ol className="flex flex-col gap-1.5" aria-label={label}>
        {rows.map((row) => {
          const player = playerOf(room, row.playerId)
          return (
            <li key={row.playerId} className="ld-box flex min-h-11 items-stretch gap-3">
              <span className={`ld-display flex w-11 shrink-0 items-center justify-center border-r-[3px] border-base-content text-xl ${rankTile(row.rank)}`}>{row.rank}</span>
              <span className="flex min-w-0 flex-1 flex-col justify-center py-1">
                <span className="flex flex-wrap items-center gap-x-2">
                  <span className="break-words text-[17px] font-bold">{`${player?.name ?? 'Someone'}${row.playerId === room.you ? ' (you)' : ''}`}</span>
                  {player?.status === 'away' ? <span className="border-2 border-dashed border-base-content px-1.5 py-0.5 text-[11px] font-bold uppercase">Away</span> : null}
                </span>
                <span className="text-xs font-semibold">{row.detail}</span>
              </span>
              {room.lastGain[row.playerId] !== undefined ? <span className="self-center text-xs font-bold">{`+${room.lastGain[row.playerId]} room points`}</span> : null}
              <span className="ld-display ld-tabular flex items-center pr-3 text-lg">{row.value}</span>
            </li>
          )
        })}
      </ol>
    </>
  )
}

/**
 * The scores part way through a game, small: the top few, for the bottom of a reveal. Three across, or one row when
 * there are only a few to show.
 */
export function ScoresSoFar({ room, ranking, label = 'Scores so far', max = 6, row = false }: {
  room: RoomView
  ranking: { playerId: string, rank: number, score: number }[]
  label?: string
  max?: number
  row?: boolean
}) {
  return (
    <section className="flex flex-col gap-1.5">
      <h2 className="rs-label">{label}</h2>
      <ol className={row ? 'flex gap-1.5' : 'grid grid-cols-3 gap-1.5'} aria-label={label}>
        {ranking.slice(0, max).map(item => (
          <li key={item.playerId} className={`ld-box flex min-h-10 min-w-0 items-center gap-1.5 pr-2 ${row ? 'flex-1' : ''}`}>
            <span className={`ld-display flex w-7 shrink-0 items-center justify-center self-stretch border-r-[3px] border-base-content text-[15px] ${rankTile(item.rank)}`}>{item.rank}</span>
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-[13px] font-bold">{nameOf(room, item.playerId, 'You')}</span>
              <span className="ld-tabular text-xs font-semibold">{item.score}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
