import type { GauntletBoardRow, GauntletLadderView } from '@ld/pixel-pitch-core'
import { useState } from 'react'
import { LADDER_NAME } from '../../lib/gauntlet'
import { useGameConfig } from '../../queries/use-game'
import { Crest } from '../sprites'

/**
 * A ladder's weekly table: the highest rung cleared, ties to whoever got there first. Everyone, or the club's crew.
 * The top places win the podium badge when the week ends.
 */
export function GauntletBoard({ ladder }: { ladder: GauntletLadderView }) {
  const config = useGameConfig()
  const [crew, setCrew] = useState(false)
  const rows: GauntletBoardRow[] = crew ? ladder.crew ?? [] : ladder.board
  return (
    <section className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label={`${LADDER_NAME[ladder.ladder]} table`}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="pp-label">This week's table</span>
        <div className="join" role="radiogroup" aria-label="Table">
          <button type="button" role="radio" aria-checked={!crew} className={`btn join-item btn-xs min-h-11 ${crew ? 'btn-ghost' : 'btn-primary'}`} onClick={() => setCrew(false)}>Everyone</button>
          <button type="button" role="radio" aria-checked={crew} className={`btn join-item btn-xs min-h-11 ${crew ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setCrew(true)}>Crew</button>
        </div>
      </div>
      {crew && ladder.crew === null
        ? <span className="text-sm text-muted">Join a crew to see how your crew-mates are climbing.</span>
        : rows.length === 0
          ? <span className="text-sm text-muted">Nobody has cleared a rung yet this week.</span>
          : (
              <ol className="flex flex-col gap-1">
                {rows.map(row => (
                  <li key={`${row.rank}-${row.clubName}`} className={`flex items-center gap-2 px-2 py-1 ${row.you ? 'bg-raised shadow-[inset_0_0_0_2px_var(--color-primary)]' : ''}`}>
                    <span className={`w-7 tabular-nums ${row.rank <= config.gauntlet.podium.top ? 'font-bold text-accent' : 'text-muted'}`}>{row.rank}</span>
                    <Crest crest={row.crest} kit={[row.kitPrimary, row.kitSecondary]} scale={1} />
                    <span className="min-w-0 flex-1 truncate">{row.you ? `${row.clubName} (you)` : row.clubName}</span>
                    <span className="tabular-nums">{`Rung ${row.best}`}</span>
                  </li>
                ))}
              </ol>
            )}
      <span className="text-sm text-muted">{`The top ${config.gauntlet.podium.top} when the week ends win the podium badge.`}</span>
    </section>
  )
}
