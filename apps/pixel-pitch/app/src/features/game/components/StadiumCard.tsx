import type { GameResponse } from '@ld/pixel-pitch-core'
import { cheapestStand, groundDecor, idleToCollect, nextStandLevel, stadiumRate, withPrestige } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { Link } from 'react-router'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../api/game-api'
import { kitOf } from '../lib/club'
import { buildName } from '../lib/grounds'
import { wornLook } from '../lib/looks'
import { useServerNow } from '../lib/server-clock'
import { useGameAction } from '../mutations/use-game-action'
import { useGameConfig } from '../queries/use-game'
import { AdRewardButton } from './AdRewardButton'
import { Icon } from './sprites'
import { StadiumPicture } from './StadiumPicture'

const HOUR = 60 * 60 * 1000

const clock = (at: number) => new Date(at).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' })
const amount = (value: number) => value.toLocaleString('en-GB')

/** One store that fills while the player is away: what is in it, how full it is, and when it stops filling. */
function Store({ label, icon, unit, pile, cap, fullAt, now }: { label: string, icon: string, unit: string, pile: number, cap: number, fullAt: number, now: number }) {
  const full = now >= fullAt
  return (
    <div className="flex items-center gap-3">
      <Icon path={icon} label={label} scale={3} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-bold">{label}</span>
          <span className="text-xl font-bold text-primary tabular-nums">{`+${amount(pile)}`}</span>
        </div>
        <div className="mt-1 h-2 bg-base-200" role="progressbar" aria-label={`${label}: how full`} aria-valuenow={pile} aria-valuemin={0} aria-valuemax={cap}>
          <div className={`h-2 ${full ? 'bg-warning' : 'bg-primary'}`} style={{ width: `${Math.min(100, (pile / Math.max(1, cap)) * 100)}%` }} />
        </div>
        <div className={`mt-1 text-sm ${full ? 'text-warning' : 'text-muted'}`}>
          {full ? 'Full: earning nothing until you collect' : `${amount(pile)} of ${amount(cap)} ${unit} · full at ${clock(fullAt)}`}
        </div>
      </div>
    </div>
  )
}

/**
 * The idle loop, near the top of the club screen: the stadium earns coins and the arcade tray earns tokens while the
 * player is away, each up to a few hours' worth. Each store says how full it is and when it stops; one tap collects
 * both. Underneath, the ground in small and what it earns, opening the stadium page where the stands are built.
 */
export function StadiumCard({ game }: { game: GameResponse }) {
  const config = useGameConfig()
  const toast = useToast()
  const now = useServerNow(game)
  const { state } = game.club
  const rate = stadiumRate(state.idle, config)
  // The cheapest stand level to build next, to show on the way to the stadium page.
  const cheapestId = cheapestStand(state, config)
  const cheapestIndex = config.stadium.stands.findIndex(stand => stand.id === cheapestId)
  const cheapestNext = cheapestIndex >= 0 ? nextStandLevel(state, cheapestIndex, config) : null
  const cheapest = cheapestNext ? { ...cheapestNext, name: config.stadium.stands[cheapestIndex].name } : null
  const capHours = state.idle.hasPass ? config.stadium.capHoursWithPass : config.stadium.capHours
  const trayHours = state.idle.hasPass ? config.cabinets.trayCapHoursWithPass : config.cabinets.trayCapHours
  const tier = state.league.tier
  const build = state.grounds.build
  const { coins, tokens, coinsWorth, tokensWorth } = idleToCollect(state, config, now)
  const collect = useGameAction(() => gameApi.collectIdle())
  const onError = (error: unknown) => toast.push(formatError(error), 'error')
  // A few coins or tokens are not worth a tap (nor an ad to double them): Collect waits until there is a sensible amount.
  const parts = [coinsWorth ? `${amount(coins)} coins` : null, tokensWorth ? `${tokens} tokens` : null].filter(Boolean)
  const minCoins = config.stadium.collectPromptCoins

  return (
    <section className="flex flex-col gap-3 border-2 border-slate bg-base-100 p-3" aria-label="While you were away">
      <span className="pp-label">While you were away</span>
      <Store label="Stadium" icon="icons/currency_coin.png" unit="coins" pile={coins} cap={withPrestige(Math.floor(rate * capHours), tier, config)} fullAt={state.idle.stadiumCollectedAt + capHours * HOUR} now={now} />
      <Store label="Arcade tray" icon="icons/currency_token.png" unit="tokens" pile={tokens} cap={Math.floor(config.cabinets.tokensPerHour * trayHours)} fullAt={state.idle.trayCollectedAt + trayHours * HOUR} now={now} />
      <button type="button" data-sound="coin" className="btn btn-primary min-h-12 w-full text-lg" disabled={parts.length === 0 || collect.isPending} onClick={() => collect.mutate(undefined, { onError })}>
        {parts.length === 0 ? (coins >= 1 ? `Collect from ${amount(minCoins)} coins` : 'Nothing to collect yet') : `Collect ${parts.join(' and ')}`}
      </button>
      {state.ads.lastStadium && state.ads.lastStadium.coins >= minCoins ? <AdRewardButton game={game} reward="stadium" label={`Double it: +${amount(state.ads.lastStadium.coins)} coins`} /> : null}
      <Link to="/stadium" data-hint="stadium-link" className="flex items-center gap-3 border-t-2 border-slate pt-2" aria-label="Your stadium: build the stands">
        <StadiumPicture stands={state.idle.stands} tier={state.league.tier} config={config} kit={kitOf(game)} pitch={wornLook(state, 'pitch', config)} banner={wornLook(state, 'banner', config)} decor={groundDecor(state, config).map(entry => entry.projectId)} scale={1} />
        <span className="min-w-0 flex-1 text-sm">
          <span className="block">{`Stadium · ${amount(rate)} coins an hour`}</span>
          <span className="block text-muted">
            {build
              ? `Building: ${buildName(build, config)} · ready at ${clock(build.readyAt)}`
              : cheapest ? `Next: ${cheapest.name} level ${cheapest.level} · ${amount(cheapest.cost)} coins` : 'Built in full'}
          </span>
        </span>
        <span className="btn btn-outline btn-sm min-h-11 shrink-0">Build ›</span>
      </Link>
    </section>
  )
}
