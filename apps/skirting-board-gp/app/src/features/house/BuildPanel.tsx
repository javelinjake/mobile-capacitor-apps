import type { EconomyState, TrackStep, UpgradeId } from '@ld/skirting-board-gp-core'
import type { CelebrationContent } from './Celebration'
import { nextMilestone, nextTrack, offers, UPGRADE_IDS } from '@ld/skirting-board-gp-core'
import { formatCompact, formatNumber } from '@ld/utils/number/format-number'
import { haptics } from '@/lib/feedback'
import { BUILD_LABEL, LAYOUT_LABEL, trackPerks, UPGRADE_LABEL } from '@/lib/game/display'
import { BALANCE, game } from '@/lib/game/game'
import { playSound } from '@/lib/sounds'
import { CoinIcon } from './icons'
import { UpgradeButton } from './UpgradeButton'

/** Taps after which the player has plainly understood, and the prompt goes. */
const PROMPT_TAPS = 12

/**
 * Everything there is to buy, under the race: the next circuit, the turbo and the upgrades. Things appear as they come
 * within reach, each into a place kept for it from the start, so nothing on the screen ever moves.
 */
export function BuildPanel({ economy, onCelebrate }: { economy: EconomyState, onCelebrate: (content: CelebrationContent) => void }) {
  const shown = offers(economy, BALANCE)

  const buy = (id: UpgradeId, level: number) => {
    const doubles = nextMilestone(BALANCE, id, level) === level + 1
    if (!game.purchase(id, level).ok)
      return
    playSound(doubles ? 'lucky' : 'buy')
    if (doubles) {
      haptics.buzz('success')
      onCelebrate({ title: `${UPGRADE_LABEL[id]} ×2`, detail: `Level ${level + 1}` })
    }
  }

  const build = (step: TrackStep) => {
    const perks = trackPerks(economy, BALANCE, step)
    if (!game.build(step.id).ok)
      return
    playSound('build')
    haptics.buzz('success')
    onCelebrate({ title: LAYOUT_LABEL[step.id], detail: perks })
  }

  return (
    <section className="flex flex-col gap-2 px-3 pb-[calc(var(--safe-bottom)+0.5rem)]" aria-label="Upgrades" data-testid="build-panel">
      <div className="flex h-16 flex-col justify-end">
        <NextTrack economy={economy} onBuild={build} />
      </div>
      <TurboBar economy={economy} />
      <div className="grid auto-rows-[5.5rem] grid-cols-2 grid-rows-[5.5rem_5.5rem] gap-2">
        {UPGRADE_IDS.map((id) => {
          const offer = shown.find(each => each.id === id)
          return offer ? <UpgradeButton key={id} economy={economy} offer={offer} onBuy={() => buy(id, offer.level)} /> : null
        })}
      </div>
    </section>
  )
}

/** The next circuit: how near it is, and then the one yellow button on the screen. */
function NextTrack({ economy, onBuild }: { economy: EconomyState, onBuild: (step: TrackStep) => void }) {
  const step = nextTrack(economy, BALANCE)
  if (!step) {
    if (economy.track > 0)
      return <p className="sb-panel px-3 py-2 text-center text-base" data-testid="all-built">Every track built. More rooms are on the way.</p>
    return economy.taps < PROMPT_TAPS
      ? <p className="pb-2 text-center text-2xl font-bold" data-testid="tap-prompt">Tap the track to earn coins</p>
      : null
  }

  const ready = economy.coins >= step.price
  const price = formatCompact(step.price, { round: 'up' })
  const content = (
    <>
      <span className="flex items-center justify-between gap-2">
        <span className="truncate text-xl font-bold leading-none">{BUILD_LABEL[step.id]}</span>
        <span className="flex shrink-0 items-center gap-1">
          <CoinIcon className="size-5" />
          <span className="sb-num text-base font-semibold leading-none">{ready ? price : `${formatCompact(economy.coins)} / ${price}`}</span>
        </span>
      </span>
      <span className={`block truncate text-sm leading-tight ${ready ? '' : 'text-base-content/80'}`}>{trackPerks(economy, BALANCE, step)}</span>
    </>
  )

  if (ready) {
    return (
      <button type="button" data-press data-testid="build-track" className="sb-clip sb-ready flex h-full w-full flex-col justify-center gap-1 bg-primary px-3 text-left text-primary-content" onClick={() => onBuild(step)}>
        {content}
      </button>
    )
  }
  return (
    <div
      className="sb-unlock relative flex h-full flex-col justify-center gap-1 overflow-hidden border-2 border-construction bg-base-100/90 px-3 pb-1"
      role="progressbar"
      aria-label={`${BUILD_LABEL[step.id]}, ${formatNumber(step.price)} coins`}
      aria-valuemin={0}
      aria-valuemax={step.price}
      aria-valuenow={Math.min(economy.coins, step.price)}
      data-testid="next-track"
    >
      {content}
      <span className="absolute bottom-0 left-0 h-1.5 bg-primary" style={{ width: `${(economy.coins / step.price) * 100}%` }} aria-hidden="true" />
    </div>
  )
}

/** Fills with taps; full, it sets itself off and drains while the cars run faster. */
function TurboBar({ economy }: { economy: EconomyState }) {
  const { charge, leftMs } = economy.turbo
  const { taps, ms, speed } = BALANCE.turbo
  const running = leftMs > 0
  const share = running ? leftMs / ms : charge / taps
  return (
    <div
      className="relative h-7 overflow-hidden border-2 border-keyline bg-base-100"
      role="progressbar"
      aria-label={running ? `Turbo running, cars ${speed} times as fast` : 'Turbo charge'}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(share * 100)}
      data-testid="turbo"
      data-running={running}
    >
      <span className={`absolute inset-y-0 left-0 ${running ? 'sb-drain bg-accent' : 'sb-fill bg-secondary'}`} style={{ width: `${share * 100}%` }} />
      {/* Drawn twice, dark over the fill and light beside it, so the words read at any level. */}
      <TurboLabel running={running} speed={speed} className="text-base-content" />
      <span className={`absolute inset-0 ${running ? 'sb-drain' : 'sb-fill'}`} style={{ clipPath: `inset(0 ${100 - share * 100}% 0 0)` }} aria-hidden="true">
        <TurboLabel running={running} speed={speed} className="text-primary-content" />
      </span>
    </div>
  )
}

function TurboLabel({ running, speed, className }: { running: boolean, speed: number, className: string }) {
  return (
    <span className={`absolute inset-0 flex items-center justify-between px-2 text-base font-bold leading-none ${className}`} aria-hidden="true">
      <span>{running ? `TURBO ×${speed}` : 'TURBO'}</span>
      <span className="text-sm font-medium">{running ? 'Go, go, go!' : 'Tap to charge'}</span>
    </span>
  )
}
