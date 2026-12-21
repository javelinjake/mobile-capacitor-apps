import type { GameResponse, Player } from '@ld/pixel-pitch-core'
import { benchLimit, describeSkill, NATIONS, planSignings, skillOf, teamName } from '@ld/pixel-pitch-core'
import { Link } from 'react-router'
import { kitOf } from '../lib/club'
import { signingFit } from '../lib/signing-fit'
import { useCatalogue, useGameConfig } from '../queries/use-game'
import { PlayerCard } from './PlayerCard'
import { BenchBuyButton } from './squad/BenchBuyButton'

/**
 * Players on offer, all shown, and the player picks one (a Star Signing, an academy intake). Nothing is rolled. Each
 * says what they would do for this club (a place in the lineup, or a copy towards a star), their album team and their
 * skill, and the one that lifts the lineup most is marked Best fit. A full bench is said once, with a way to make room.
 */
export function SigningChoices({ game, offer, busy, label, onChoose }: { game: GameResponse, offer: readonly Player[], busy: boolean, label: string, onChoose: (player: Player) => void }) {
  const config = useGameConfig()
  const { lookup } = useCatalogue()
  const { state } = game.club
  // A player the club already has stacks as a copy and always fits; anyone else needs a bench place.
  const fits = (playerId: string) => planSignings(game.cards, state.lineup, [playerId], ['sign'], benchLimit(state, config)).fits
  const full = offer.some(player => !fits(player.id))
  const fit = new Map(offer.map(player => [player.id, signingFit(player, game, lookup, config)]))
  const best = offer.reduce<string | null>((top, player) => ((fit.get(player.id)?.gain ?? 0) > (top ? fit.get(top)?.gain ?? 0 : 0) ? player.id : top), null)

  return (
    <>
      {full
        ? (
            <div className="flex flex-col gap-2 border-2 border-warning bg-base-100 p-3">
              <span>Your bench is full. A player you already have still signs, as a spare copy; for anyone else, make room first.</span>
              <div className="flex flex-wrap gap-2">
                <Link to="/squad?view=players" className="btn btn-outline btn-sm min-h-11">Manage squad</Link>
                <BenchBuyButton game={game} />
              </div>
            </div>
          )
        : null}
      <ul className="flex flex-col gap-3">
        {offer.map(player => (
          <li key={player.id} className={`relative flex items-center gap-3 border-2 bg-base-100 p-3 ${player.id === best ? 'border-success' : 'border-slate'}`}>
            {player.id === best ? <span className="absolute -top-2.5 right-2 bg-success px-1.5 font-display text-[0.6rem] text-success-content">BEST FIT</span> : null}
            <PlayerCard player={player} rating={player.rating} kit={kitOf(game)} scale={2} />
            <div className="flex flex-1 flex-col gap-1">
              <span className="text-xl">{player.name}</span>
              <span className="text-muted">{`${player.position}${player.altPosition ? ` / ${player.altPosition}` : ''} · ${NATIONS[player.nation]} · ${player.rating}`}</span>
              {player.team ? <span className="text-sm text-muted">{`Album: ${teamName(player.team)}`}</span> : null}
              <span className={`text-sm ${fit.get(player.id)?.good ? 'text-success' : 'text-muted'}`}>{fit.get(player.id)?.text}</span>
              <span className="text-sm">
                <span className="text-warning">{config.skills.defs[skillOf(player, config)].name}</span>
                {`: ${describeSkill(skillOf(player, config), 1, config)}`}
              </span>
              <button
                type="button"
                className="btn btn-primary min-h-11 font-display text-xs"
                disabled={!fits(player.id) || busy}
                onClick={() => onChoose(player)}
              >
                {label}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
