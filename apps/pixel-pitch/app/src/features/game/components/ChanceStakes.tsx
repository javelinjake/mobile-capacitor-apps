import type { Chance, ClubState, MatchResult } from '@ld/pixel-pitch-core'
import { chanceOutcome } from '@ld/pixel-pitch-core'
import { chanceStakes } from '../lib/chances'
import { useGameConfig } from '../queries/use-game'

const WORD: Record<MatchResult, string> = { win: 'WIN', draw: 'DRAW', loss: 'LOSS' }
const TONE: Record<MatchResult, string> = {
  win: 'bg-success text-success-content',
  draw: 'bg-warning text-warning-content',
  loss: 'bg-error text-error-content',
}

/** What a result is worth, as a badge: green WIN, amber DRAW, red LOSS. */
export function ResultBadge({ result }: { result: MatchResult }) {
  return <span className={`px-1.5 font-bold ${TONE[result]}`}>{WORD[result]}</span>
}

/**
 * What scoring this moment would do, big enough to read at a glance: the score now and after, the result now and
 * after, and the points and coins it adds. Shown before the kick, so the player knows what is at stake.
 */
export function ChanceStakes({ chance, state, size = 'large' }: { chance: Chance, state: Pick<ClubState, 'league'>, size?: 'large' | 'small' }) {
  const config = useGameConfig()
  const outcome = chanceOutcome(chance, state, config)
  const moves = outcome.after !== outcome.before
  const paid = [outcome.points > 0 ? `+${outcome.points} ${outcome.points === 1 ? 'pt' : 'pts'}` : null, outcome.coins > 0 ? `+${outcome.coins} coins` : null].filter(Boolean).join(' · ')
  const score = size === 'large' ? 'text-2xl' : 'text-base'

  return (
    <div className={`flex flex-col gap-1.5 ${size === 'large' ? 'items-center' : ''}`}>
      <span className="sr-only">{chanceStakes(chance)}</span>
      <div className="flex items-center gap-2.5 font-display tabular-nums" aria-hidden="true">
        <span className={score}>{`${chance.goalsFor}–${chance.goalsAgainst}`}</span>
        <span className="text-primary">→</span>
        <span className={`${score} text-success`}>{`${outcome.goalsFor}–${outcome.goalsAgainst}`}</span>
      </div>
      {moves
        ? (
            <div className="flex items-center gap-2 text-sm" aria-hidden="true">
              <ResultBadge result={outcome.before} />
              <span>→</span>
              <ResultBadge result={outcome.after} />
              {paid ? <span className="ml-1 font-bold text-success">{paid}</span> : null}
            </div>
          )
        : <span className="text-sm text-muted">{`It stays a ${outcome.after}: this one is for pride.`}</span>}
      {moves && outcome.points === 0 && outcome.coins > 0 ? <span className="text-sm text-muted">Coins only: your club has moved up a league since.</span> : null}
    </div>
  )
}
