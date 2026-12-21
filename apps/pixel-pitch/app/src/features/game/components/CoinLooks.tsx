import type { GameResponse, LookKind } from '@ld/pixel-pitch-core'
import { LOOK_KINDS } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../api/game-api'
import { useGameAction } from '../mutations/use-game-action'
import { useGameConfig } from '../queries/use-game'
import { Icon } from './sprites'

const KIND_LABEL: Record<LookKind, string> = { pitch: 'Pitch', banner: 'Stand banner', frame: 'Crest frame' }
const KIND_WHERE: Record<LookKind, string> = { pitch: 'on your stadium', banner: 'on the North Stand, once it is built', frame: 'round your crest' }

/** Looks bought with coins: each once, then worn or taken off whenever the player likes. */
export function CoinLooks({ game }: { game: GameResponse }) {
  const config = useGameConfig()
  const toast = useToast()
  const { state } = game.club
  const buy = useGameAction((lookId: string) => gameApi.buyLook(lookId))
  const wear = useGameAction((input: { kind: LookKind, lookId: string | null }) => gameApi.wearLook(input.kind, input.lookId))
  const busy = buy.isPending || wear.isPending
  const onError = (error: unknown) => toast.push(formatError(error), 'error')
  return (
    <section className="flex flex-col gap-3" aria-label="Looks for coins">
      <h2>Looks for coins</h2>
      {LOOK_KINDS.map((kind) => {
        const looks = config.cosmetics.coinLooks.filter(look => look.kind === kind)
        return (
          <div key={kind} className="flex flex-col gap-1.5">
            <span className="pp-label">{`${KIND_LABEL[kind]} · ${KIND_WHERE[kind]}`}</span>
            {looks.map((look) => {
              const owned = state.look.owned.includes(look.id)
              const worn = state.look[kind] === look.id
              return (
                <div key={look.id} className="flex items-center gap-2.5 bg-base-100 px-3 py-1.5 shadow-[inset_0_0_0_2px_var(--color-slate)]">
                  <span className="h-6 w-6 shrink-0" style={{ background: look.colours.length > 1 ? `linear-gradient(135deg, ${look.colours.join(', ')})` : look.colours[0] ?? `linear-gradient(135deg, ${game.club.kitPrimary}, ${game.club.kitSecondary})` }} aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate">{look.name}</span>
                  {owned
                    ? (
                        <button type="button" className={`btn btn-sm min-h-11 w-28 ${worn ? 'btn-outline' : 'btn-primary'}`} disabled={busy} onClick={() => wear.mutate({ kind, lookId: worn ? null : look.id }, { onError })}>
                          {worn ? 'Take off' : 'Wear'}
                        </button>
                      )
                    : (
                        <button type="button" className="btn btn-accent btn-sm min-h-11 w-28 gap-1" aria-label={`Buy ${look.name} for ${look.coins.toLocaleString('en-GB')} coins`} disabled={busy || state.coins < look.coins} onClick={() => buy.mutate(look.id, { onError, onSuccess: () => toast.push(`${look.name}: yours, and on.`, 'success') })}>
                          <Icon path="icons/currency_coin.png" />
                          {look.coins.toLocaleString('en-GB')}
                        </button>
                      )}
                </div>
              )
            })}
          </div>
        )
      })}
    </section>
  )
}
