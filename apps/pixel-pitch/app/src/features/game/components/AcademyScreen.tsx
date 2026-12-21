import type { GameResponse } from '@ld/pixel-pitch-core'
import { academyOffer, academyReady } from '@ld/pixel-pitch-core'
import { EmptyState, LoadingState, useToast } from '@ld/ui'
import { Link, useNavigate } from 'react-router'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../api/game-api'
import { useServerNow } from '../lib/server-clock'
import { useGameAction } from '../mutations/use-game-action'
import { useCatalogue, useGameConfig } from '../queries/use-game'
import { Countdown } from './Countdown'
import { SigningChoices } from './SigningChoices'

/**
 * The youth academy's intake: three young players (now and then one a copy of a player the club has), all shown, and
 * the player signs one, free. The next intake comes later on the server's clock.
 */
export function AcademyScreen({ game }: { game: GameResponse }) {
  const config = useGameConfig()
  const toast = useToast()
  const navigate = useNavigate()
  const catalogue = useCatalogue()
  const now = useServerNow(game)
  const pick = useGameAction((playerId: string) => gameApi.pickAcademy(playerId))
  const { state } = game.club

  if (!academyReady(state, config, now)) {
    const built = (state.grounds.levels.academy ?? 0) > 0
    return (
      <div className="flex flex-col gap-3">
        <EmptyState title={built ? 'The next intake is not in yet' : 'No Youth Academy yet'} body={built ? 'A new intake of young players arrives on its own.' : 'Build the Youth Academy at your grounds.'} />
        {built
          ? (
              <span className="text-center">
                Next intake in
                <Countdown to={state.grounds.academy.nextAt} now={now} />
              </span>
            )
          : null}
        <Link to="/stadium?tab=grounds" className="btn btn-primary min-h-11">Your grounds</Link>
      </div>
    )
  }
  if (!catalogue.data)
    return <LoadingState message="Scouting the youth team…" />

  const offer = academyOffer(state, game.cards, game.club.id, catalogue.data, config)
  return (
    <div className="flex flex-col gap-4">
      <p className="text-lg">This intake's young players. Sign one, free.</p>
      <SigningChoices
        game={game}
        offer={offer}
        busy={pick.isPending}
        label="Sign"
        onChoose={player => pick.mutate(player.id, {
          onSuccess: () => {
            toast.push(`${player.name} has signed from the academy.`, 'success')
            navigate('/stadium?tab=grounds')
          },
          onError: error => toast.push(formatError(error), 'error'),
        })}
      />
    </div>
  )
}
