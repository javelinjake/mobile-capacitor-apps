import type { GameResponse } from '@ld/pixel-pitch-core'
import { crewsUnlocked, crewUnlockName, leagueLabel } from '@ld/pixel-pitch-core'
import { Link } from 'react-router'
import { useGameConfig } from '../queries/use-game'

/**
 * The game's goal, on the Club page for a new club: the ladder from the Park League up to the Grand League, the
 * first steps of it, where the club is, and where crews open. Gone once crews are open, when the crew games take over.
 */
export function YourRoad({ game }: { game: GameResponse }) {
  const config = useGameConfig()
  const { crews } = config
  const { tier } = game.club.state.league
  if (crewsUnlocked(tier, { crews }))
    return null
  const away = crews.unlockTier - tier
  const steps = [1, 2, 3, 4, 5].map(step => ({
    key: step,
    label: leagueLabel(step, config).short,
    note: step === tier ? 'YOU' : step === crews.unlockTier ? 'crews' : step < tier ? '✓' : '',
    here: step === tier,
  }))
  return (
    <Link to="/league" className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Your road">
      <span className="flex items-baseline justify-between">
        <span className="pp-label">Your road</span>
        <span className="text-sm text-muted" aria-hidden="true">League ›</span>
      </span>
      <ol className="grid grid-cols-6 gap-1">
        {[...steps, { key: 6, label: `${leagueLabel(6, config).short}+`, note: 'up to G', here: false }].map(step => (
          <li key={step.key} className={`flex flex-col items-center gap-0.5 py-1 ${step.here ? 'bg-raised shadow-[inset_0_0_0_3px_var(--color-primary)]' : 'bg-base-200'}`}>
            <span className={`font-display text-xs ${step.here ? 'text-primary' : 'text-muted'}`}>{step.label}</span>
            <span className={`text-[0.625rem] leading-none ${step.note === 'crews' ? 'text-accent' : 'text-muted'}`}>{step.note}</span>
          </li>
        ))}
      </ol>
      <span className="text-sm">
        {`Win your way up to the Grand League. At ${crewUnlockName(config)}, ${away} ${away === 1 ? 'promotion' : 'promotions'} away, you join a crew: beat the Super Computer together and take on other crews.`}
      </span>
    </Link>
  )
}
