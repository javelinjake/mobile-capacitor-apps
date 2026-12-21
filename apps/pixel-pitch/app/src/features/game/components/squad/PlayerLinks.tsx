import type { GameResponse, Position } from '@ld/pixel-pitch-core'
import type { SquadCard } from '../../lib/club'
import { albumSets, scoreLineup, teamName } from '@ld/pixel-pitch-core'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { nationName, shortName } from '../../lib/chemistry'
import { useCatalogue, useGameConfig } from '../../queries/use-game'
import { ChemPips, NationFlag } from './Chemistry'

/**
 * Who a player is and who they play best with, in the player sheet: their nation and album team, whether they start
 * (and where, with their chemistry) or sit on the bench, and the players in the squad they link with: the rest of
 * their nation, and their team-mates by name.
 */
export function PlayerLinks({ entry, game, squad, role }: { entry: SquadCard, game: GameResponse, squad: readonly SquadCard[], role: Position | null }) {
  const config = useGameConfig()
  const { data: catalogue } = useCatalogue()
  const { player, card } = entry
  const { state } = game.club
  const starting = (cardId: string) => state.lineup.includes(cardId)

  const team = useMemo(() => (player.team ? albumSets(catalogue ?? [], config).find(set => set.id === player.team) : undefined), [catalogue, config, player.team])
  const pips = useMemo(() => {
    if (!role)
      return 0
    const byId = new Map(squad.map(other => [other.card.id, other.fielded]))
    const score = scoreLineup(state.formation, state.lineup.map(id => (id ? byId.get(id) ?? null : null)), config)
    return score.slots[state.lineup.indexOf(card.id)]?.pips ?? 0
  }, [role, squad, state.formation, state.lineup, config, card.id])

  const others = squad.filter(other => other.card.id !== card.id)
  const nation = others.filter(other => other.player.nation === player.nation)
  const mates = player.team ? others.filter(other => other.player.team === player.team) : []
  const collected = team ? team.playerIds.filter(id => state.album.collected.includes(id)).length : 0

  return (
    <section className="flex flex-col gap-1.5 bg-base-200 px-3 py-2" aria-label="Nation and team">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <NationFlag nation={player.nation} named />
        {team
          ? <Link to="/album" className="text-warning underline decoration-slate-light underline-offset-2">{`★ ${team.name} team · ${collected} of ${team.playerIds.length} in your album`}</Link>
          : <span className="text-muted">In no album team</span>}
      </div>
      <span className="flex items-center gap-2">
        {role
          ? (
              <>
                <span className="font-bold text-primary">{`Starting at ${role}`}</span>
                <ChemPips pips={pips} max={config.chemistry.maxPips} />
                <span className="text-sm text-muted">{`${pips} of ${config.chemistry.maxPips} chemistry`}</span>
              </>
            )
          : <span className="text-muted">On the bench</span>}
      </span>
      <span className="text-sm">
        <span className="text-muted">Links with: </span>
        {nation.length > 0
          ? `${nation.length} more from ${nationName(player.nation)} in your squad (${nation.filter(other => starting(other.card.id)).length} starting)`
          : `nobody else from ${nationName(player.nation)} yet`}
      </span>
      {player.team
        ? (
            <span className="text-sm">
              <span className="text-muted">{`${teamName(player.team)} team-mates: `}</span>
              {mates.length > 0
                ? mates.map(other => `${shortName(other.player.name)}${starting(other.card.id) ? ' (starting)' : ''}`).join(', ')
                : 'none in your squad yet. They come in packs.'}
            </span>
          )
        : null}
    </section>
  )
}
