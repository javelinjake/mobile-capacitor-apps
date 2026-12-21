import type { GameResponse } from '@ld/pixel-pitch-core'
import { signingOffer } from '@ld/pixel-pitch-core'
import { EmptyState, LoadingState, useToast } from '@ld/ui'
import { Link, useNavigate } from 'react-router'
import { telemetry } from '@/lib/telemetry/telemetry'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../api/game-api'
import { useGameAction } from '../mutations/use-game-action'
import { useCatalogue } from '../queries/use-game'
import { SigningChoices } from './SigningChoices'

/**
 * A Star Signing: three named Star players, all shown, and the player picks one. Nothing is rolled. Each says what they
 * would do for this club (a place in the lineup, or a copy towards a star), their album team and their skill, and the
 * one that lifts the lineup most is marked Best fit.
 */
export function SigningScreen({ game }: { game: GameResponse }) {
  const toast = useToast()
  const navigate = useNavigate()
  const catalogue = useCatalogue()
  const choose = useGameAction((playerId: string) => gameApi.chooseSigning(playerId))
  const { state } = game.club

  if (state.signings.pending < 1) {
    return (
      <div className="flex flex-col gap-3">
        <EmptyState title="No Star Signing to use" body="Star Signings come from the League Pass and the starter offer." />
        <Link to="/shop" className="btn btn-primary min-h-11">Shop</Link>
      </div>
    )
  }
  if (!catalogue.data)
    return <LoadingState message="Scouting players…" />

  const offer = signingOffer(state, game.club.id, catalogue.data)
  return (
    <div className="flex flex-col gap-4">
      <p className="text-lg">{state.signings.pending > 1 ? `You have ${state.signings.pending} Star Signings. Pick a player for this one.` : 'Pick one of these Star players to join your squad.'}</p>
      <SigningChoices
        game={game}
        offer={offer}
        busy={choose.isPending}
        label="Sign"
        onChoose={player => choose.mutate(player.id, {
          onSuccess: () => {
            telemetry.track('signing_chosen')
            toast.push(`${player.name} has signed.`, 'success')
            if (state.signings.pending <= 1)
              navigate('/squad')
          },
          onError: error => toast.push(formatError(error), 'error'),
        })}
      />
    </div>
  )
}
