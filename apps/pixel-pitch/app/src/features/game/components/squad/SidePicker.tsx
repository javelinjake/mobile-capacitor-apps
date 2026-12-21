import type { FormationId, LineupScore, PoolPlayer } from '@ld/pixel-pitch-core'
import type { SquadCard } from '../../lib/club'
import { autoPick, scoreLineup, SLOT_COUNT, teamName } from '@ld/pixel-pitch-core'
import { useMemo } from 'react'
import { nationName, signed } from '../../lib/chemistry'
import { useGameConfig } from '../../queries/use-game'
import { NationFlag } from './Chemistry'

interface Side {
  key: string
  kind: 'best' | 'nation' | 'team'
  label: string
  nation?: number
  /** Players of this kind in the squad. */
  have: number
  ids: string[] | null
  score: LineupScore | null
}

/**
 * Ways to field a side in one tap: the best five overall, five from one nation, or five from one album team. Each says
 * what it would score against the line-up now, so playing your Northvale five or your Solaria II team is a choice with
 * its cost in plain sight. One needs five of them in the squad.
 */
export function SidePicker({ formation, squad, pool, current, bonus, onPick }: {
  formation: FormationId
  squad: readonly SquadCard[]
  pool: readonly PoolPlayer[]
  current: LineupScore
  bonus: number
  onPick: (ids: string[]) => void
}) {
  const rules = useGameConfig()
  const sides = useMemo<Side[]>(() => {
    const byId = new Map(pool.map(player => [player.id, player]))
    const side = (key: string, kind: Side['kind'], label: string, members: readonly PoolPlayer[], nation?: number): Side => {
      const ids = members.length >= SLOT_COUNT ? autoPick(formation, members, rules).ids : null
      return { key, kind, label, nation, have: members.length, ids, score: ids ? scoreLineup(formation, ids.map(id => byId.get(id) ?? null), rules, bonus) : null }
    }
    const nations = [...new Set(squad.map(entry => entry.player.nation))].sort((a, b) => a - b)
    const teams = [...new Set(squad.flatMap(entry => (entry.player.team ? [entry.player.team] : [])))]
    const ofTeam = (team: string) => pool.filter(player => player.team === team)
    return [
      side('best', 'best', 'Best five overall', pool),
      ...nations.map(nation => side(`nation-${nation}`, 'nation', nationName(nation), pool.filter(player => player.nation === nation), nation)),
      // Only the teams the squad could field: an album team is six, so five or six of them.
      ...teams.filter(team => ofTeam(team).length >= SLOT_COUNT).map(team => side(`team-${team}`, 'team', teamName(team), ofTeam(team))),
    ]
  }, [formation, squad, pool, bonus, rules])

  return (
    <div className="flex flex-col gap-2 pb-2">
      <span className="text-sm text-muted">Each side is the best five from that group, in your formation, chemistry and all. The number is what it scores; the change is against your line-up now.</span>
      <ul className="flex flex-col gap-1.5">
        {sides.map(side => (
          <li key={side.key}>
            <button
              type="button"
              data-sound="swap"
              className="flex min-h-14 w-full items-center gap-3 bg-base-100 px-3 py-2 text-left shadow-[inset_0_0_0_2px_var(--color-slate)] disabled:opacity-50"
              disabled={!side.ids}
              onClick={() => side.ids && onPick(side.ids)}
            >
              <span className="flex w-6 justify-center" aria-hidden="true">
                {side.nation !== undefined ? <NationFlag nation={side.nation} /> : side.kind === 'team' ? <span className="text-warning">★</span> : <span className="text-primary">▲</span>}
              </span>
              <span className="flex min-w-0 flex-1 flex-col leading-tight">
                <span className={side.kind === 'team' ? 'text-warning' : ''}>{side.kind === 'team' ? `${side.label} team` : side.label}</span>
                <span className="text-sm text-muted">
                  {side.ids
                    ? `${side.score!.pips} chemistry · ${side.kind === 'best' ? `from all ${side.have}` : `${side.have} in your squad`}`
                    : `You have ${side.have}: it takes ${SLOT_COUNT}`}
                </span>
              </span>
              {side.score
                ? (
                    <span className="flex flex-col items-end">
                      <span className="text-xl font-bold text-primary tabular-nums">{side.score.overall}</span>
                      <span className={`text-sm tabular-nums ${side.score.exact - current.exact > 0.05 ? 'text-success' : side.score.exact - current.exact < -0.05 ? 'text-error' : 'text-muted'}`}>{signed(side.score.exact - current.exact)}</span>
                    </span>
                  )
                : null}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
