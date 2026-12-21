import type { GameResponse } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { formatError } from '@/utils/format-error'
import { kitOf } from '../lib/club'
import { wornLook } from '../lib/looks'
import { useGameConfig } from '../queries/use-game'
import { CoinLooks } from './CoinLooks'
import { ClubLook } from './ShopClubLook'
import { Crest } from './sprites'

/**
 * The club's look on a page of its own, opened from the crest on the Club screen and from "Wear it now" on a kit won
 * in the League Pass. The same picker sits in the Shop.
 */
export function ClubLookScreen({ game, kit }: { game: GameResponse, kit?: string }) {
  const toast = useToast()
  const config = useGameConfig()
  return (
    <div className="flex flex-col gap-4">
      <section className="flex items-center gap-3 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Your club">
        <Crest crest={game.club.crest} kit={kitOf(game)} scale={4} label={`${game.club.name} crest`} frame={wornLook(game.club.state, 'frame', config)?.colours} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate">{game.club.name}</h2>
          <span className="text-sm text-muted">Kits you win from the League Pass appear here, ready to wear.</span>
        </div>
      </section>
      <ClubLook game={game} initialKit={kit} onError={error => toast.push(formatError(error), 'error')} />
      <CoinLooks game={game} />
    </div>
  )
}
