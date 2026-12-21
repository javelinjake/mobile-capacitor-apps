import { crewsUnlocked, crewUnlockName, cupView, leagueName } from '@ld/pixel-pitch-core'
import { useServerMinute } from '../../lib/server-clock'
import { useCrewStatus, useCrewWaiting } from '../../queries/use-crew'
import { useClub, useGameConfig } from '../../queries/use-game'

const VIEWS = [{ value: 'league', label: 'League' }, { value: 'crew', label: 'Crew' }] as const
export type LeagueView = (typeof VIEWS)[number]['value']

/**
 * League or crew, at the top of the Leagues tab, with a dot on each for what waits there: today's cup tie on League, a
 * crew chest on Crew. Between them they account for the Leagues tab's badge. Each says where the player stands (their
 * league; their crew, or what opens crews), so the crew side is seen before it is opened.
 */
export function LeagueCrewSwitch({ view, onChange }: { view: LeagueView, onChange: (view: LeagueView) => void }) {
  const game = useClub().data
  const config = useGameConfig()
  const crews = useCrewStatus()
  const inCrew = Boolean(game && crewsUnlocked(game.club.state.league.tier, config) && crews.data?.crew)
  const crewWaiting = useCrewWaiting(inCrew).any && inCrew
  const now = useServerMinute(game)
  const tieWaiting = Boolean(game && cupView(game.club.state, now, config).today)
  const waiting = (value: LeagueView) => (value === 'crew' ? crewWaiting : tieWaiting)
  const status = crews.data
  const crewLine = status?.crew
    ? status.crew.crew.name
    : status?.locked === 'league'
      ? `Opens at ${crewUnlockName(config)}`
      : status?.locked === 'guest'
        ? 'Needs an account'
        : status && !status.locked
          ? 'Join a crew'
          : ''
  const line = (value: LeagueView) => (value === 'crew' ? crewLine : game ? leagueName(game.club.state.league.tier, config) : '')
  return (
    <div role="radiogroup" aria-label="League or crew" className="grid grid-cols-2 gap-1.5">
      {VIEWS.map(entry => (
        <button
          key={entry.value}
          type="button"
          role="radio"
          data-hint={entry.value === 'crew' ? 'crew-switch' : undefined}
          aria-checked={view === entry.value}
          aria-label={waiting(entry.value) ? `${entry.label}, something waiting` : entry.label}
          aria-describedby={line(entry.value) ? `league-switch-${entry.value}` : undefined}
          className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 px-2 ${view === entry.value ? 'bg-raised text-primary shadow-[inset_0_0_0_3px_var(--color-primary)]' : 'bg-base-100 shadow-[inset_0_0_0_2px_var(--color-slate)]'}`}
          onClick={() => onChange(entry.value)}
        >
          <span className="font-display text-xs">{entry.label}</span>
          {line(entry.value) ? <span id={`league-switch-${entry.value}`} className="max-w-full truncate text-sm text-muted">{line(entry.value)}</span> : null}
          {waiting(entry.value) ? <span className="absolute top-2 right-2 h-2 w-2 bg-error" aria-hidden="true" /> : null}
        </button>
      ))}
    </div>
  )
}
