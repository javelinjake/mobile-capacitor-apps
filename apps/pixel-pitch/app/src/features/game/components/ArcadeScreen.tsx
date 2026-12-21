import type { Cabinet, GameResponse } from '@ld/pixel-pitch-core'
import type { CabinetInfo } from '../lib/cabinets'
import { bestIn, energyAt, hotCabinet, medalIn, pendingTrayTokens, skipValue } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { formatPercent } from '@ld/utils/number/format-number'
import { Link } from 'react-router'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../api/game-api'
import { CABINETS, topScore } from '../lib/cabinets'
import { kitOf } from '../lib/club'
import { useServerNow } from '../lib/server-clock'
import { useGemConfirm } from '../lib/use-gem-confirm'
import { useGameAction } from '../mutations/use-game-action'
import { useGameConfig } from '../queries/use-game'
import { AdRewardButton } from './AdRewardButton'
import { CabinetArt } from './CabinetArt'
import { EnergyBar } from './EnergyBar'
import { MedalPips } from './Medals'
import { Icon } from './sprites'

/**
 * One game in the arcade: a strip of grass with a picture of the game and its best score, its name and line, and Play.
 * Once the game has a best in this league, Skip pays that best's tokens for the energy without playing it again.
 */
function CabinetCard({ info, kit, best, medal, max, hot, bonus, hasEnergy, gemCost, wide, skipTokens, skipping, onSkip }: {
  info: CabinetInfo
  kit: readonly [string, string]
  best: number
  medal: number
  max: number
  hot: boolean
  bonus: string
  hasEnergy: boolean
  gemCost: number
  wide: boolean
  skipTokens: number
  skipping: boolean
  onSkip: () => void
}) {
  const canSkip = hasEnergy && best > 0
  return (
    <section
      className={`flex flex-col bg-base-100 ${hot ? 'shadow-[inset_0_0_0_3px_var(--color-warning)]' : 'shadow-[inset_0_0_0_2px_var(--color-slate)]'} ${wide ? 'col-span-2' : ''}`}
      aria-label={info.name}
    >
      {/* The picture sits on the grass after the hot badge; the best-score badge is over its top right, kept clear. */}
      <div className={`pp-grass relative flex items-start gap-2 overflow-hidden border-b-2 border-slate p-1.5 ${wide ? 'h-16' : 'h-11'}`}>
        {hot ? <span className="shrink-0 bg-warning px-1.5 text-sm text-warning-content">{`Today ${bonus} tokens`}</span> : null}
        <CabinetArt cabinet={info.cabinet} kit={kit} scale={wide ? 3 : 2} className="-mb-1.5 shrink-0 self-end" />
        <span className="absolute top-1.5 right-1.5 bg-base-200 px-1.5 text-sm text-primary tabular-nums">{best > 0 ? `Best: ${best} / ${max}` : 'Not played yet'}</span>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-primary">{info.name}</h2>
          <MedalPips level={medal} label="Medal in this league" />
        </div>
        <span className={`text-sm text-muted ${wide ? '' : 'line-clamp-2'}`}>{info.blurb}</span>
        <div className="mt-auto flex gap-1.5">
          {hasEnergy
            ? <Link to={`/arcade/${info.cabinet}`} data-hint="cabinet-play" className="btn btn-primary min-h-11 flex-1" aria-label="Play · 1 energy">{wide ? 'Play · 1 energy' : 'Play'}</Link>
            : <Link to={`/arcade/${info.cabinet}?paid=1`} className="btn btn-outline min-h-11 flex-1" aria-label={`Extra play · ${gemCost} gems`}>{`${gemCost} gems`}</Link>}
          {canSkip
            ? (
                <button
                  type="button"
                  data-sound="collect"
                  className="btn btn-outline btn-primary min-h-11 shrink-0 px-2.5"
                  disabled={skipping}
                  aria-label={`Skip · 1 energy for ${skipTokens} tokens, your best score`}
                  onClick={onSkip}
                >
                  {wide ? `Skip · +${skipTokens} tokens` : `Skip +${skipTokens}`}
                </button>
              )
            : null}
        </div>
      </div>
    </section>
  )
}

/**
 * The arcade: one energy bar for every game and one token tray at the top, then the games. Today's game, which pays
 * extra tokens, comes first and wide; the rest sit two to a row.
 */
export function ArcadeScreen({ game }: { game: GameResponse }) {
  const config = useGameConfig()
  const toast = useToast()
  const { state } = game.club
  const now = useServerNow(game)
  const collect = useGameAction(() => gameApi.collectTray())
  const refill = useGameAction(() => gameApi.refillEnergy())
  const gemConfirm = useGemConfirm(game.club.state.idle.gems)
  const skip = useGameAction((cabinet: Cabinet) => gameApi.skipPlay(cabinet))
  const onSkip = (cabinet: Cabinet) => skip.mutate(cabinet, {
    onSuccess: result => toast.push(`Skipped: +${result.tokens} tokens for your best of ${result.score}`, 'success'),
    onError: error => toast.push(formatError(error), 'error'),
  })
  const tray = pendingTrayTokens(state.idle, config, now)
  // One or two tokens are not worth a tap: the tray keeps filling until there is a sensible amount.
  const trayWorth = tray >= Math.max(1, config.cabinets.trayPromptTokens)
  const trayHours = state.idle.hasPass ? config.cabinets.trayCapHoursWithPass : config.cabinets.trayCapHours
  const hot: Cabinet = hotCabinet(now, config)
  const hasEnergy = energyAt(state, config, now) >= 1
  const bonus = formatPercent(config.cabinets.hotBonus, { signed: true })
  const ordered = [...CABINETS.filter(info => info.cabinet === hot), ...CABINETS.filter(info => info.cabinet !== hot)]

  return (
    <div className="flex flex-col gap-3">
      <EnergyBar game={game} />
      {!hasEnergy ? <AdRewardButton game={game} reward="arcade" label="One more play" /> : null}
      {!hasEnergy
        ? (
            <button
              type="button"
              className="btn btn-outline min-h-11"
              disabled={refill.isPending || state.idle.gems < config.shop.gems.energyRefill}
              onClick={() => gemConfirm.ask({ gems: config.shop.gems.energyRefill, what: 'an energy refill', run: () => refill.mutate(undefined, { onError: error => toast.push(formatError(error), 'error') }) })}
            >
              {`Refill energy · ${config.shop.gems.energyRefill} gems`}
            </button>
          )
        : null}
      {gemConfirm.dialog}

      <section className="flex items-center gap-3 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Token tray">
        <Icon path="icons/currency_token.png" label="Tokens" scale={3} />
        <div className="min-w-0 flex-1">
          <div className="text-lg">{`Tray: ${tray} tokens`}</div>
          <div className="text-sm text-muted">{`You have ${state.tokens}. Fills while you are away, up to ${trayHours}h.${trayWorth ? '' : ` Collect from ${config.cabinets.trayPromptTokens}.`}`}</div>
        </div>
        <button
          type="button"
          data-sound="collect"
          className="btn btn-accent min-h-11 shrink-0 px-4"
          disabled={!trayWorth || collect.isPending}
          onClick={() => collect.mutate(undefined, { onError: error => toast.push(formatError(error), 'error') })}
        >
          Collect
        </button>
      </section>

      <span className="text-sm text-muted">Bests and medals are for this league. Each league the games get quicker, and there are medals to win again. Skip a game you have scored in to take your best score's tokens without playing it.</span>

      {hasEnergy ? null : <span className="text-sm text-muted">Out of energy. An extra play pays coins and Pass XP, not tokens.</span>}

      <div className="grid grid-cols-2 gap-2.5">
        {ordered.map(info => (
          <CabinetCard
            key={info.cabinet}
            info={info}
            kit={kitOf(game)}
            best={bestIn(state, info.cabinet, state.league.tier)}
            medal={medalIn(state, info.cabinet, state.league.tier)}
            max={topScore(info.cabinet, config)}
            hot={info.cabinet === hot}
            bonus={bonus}
            hasEnergy={hasEnergy}
            gemCost={config.cabinets.gemPlayCost}
            wide={info.cabinet === hot}
            skipTokens={skipValue(state, info.cabinet, config, now).tokens}
            skipping={skip.isPending}
            onSkip={() => onSkip(info.cabinet)}
          />
        ))}
      </div>
    </div>
  )
}
