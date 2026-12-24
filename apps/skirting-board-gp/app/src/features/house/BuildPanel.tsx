import type { EconomyState, Place, RaceId, TrackStep, UpgradeId } from '@ld/skirting-board-gp-core'
import type { CelebrationContent } from './Celebration'
import { nextMilestone, nextStep, offers, placeOf, raceById, racesHere, roomsHere, rulesFor, teamLevel, UPGRADE_IDS } from '@ld/skirting-board-gp-core'
import { formatCompact, formatNumber } from '@ld/utils/number/format-number'
import { Link } from 'react-router'
import { raceLabel } from '@/lib/career/tour-words'
import { buildLabel, placeLabel } from '@/lib/career/words'
import { haptics } from '@/lib/feedback'
import { trackPerks, UPGRADE_LABEL } from '@/lib/game/display'
import { game } from '@/lib/game/game'
import { CoinIcon } from '@/lib/icons'
import { playSound } from '@/lib/sounds'
import { MoveOnButton } from './MoveOn'
import { UpgradeButton } from './UpgradeButton'

/** Taps after which the player has plainly understood, and the prompt goes. */
const PROMPT_TAPS = 12

/**
 * Everything there is to buy, under the race: the next circuit, the turbo and the upgrades. Things appear as they come
 * within reach, each into a place kept for it from the start, so nothing on the screen ever moves.
 */
export function BuildPanel({ economy, onCelebrate, onMoveOn }: {
  economy: EconomyState
  onCelebrate: (content: CelebrationContent) => void
  /** The player wants to leave the house, by its number: asked about before anything happens. */
  onMoveOn: (from: number) => void
}) {
  const place = placeOf(economy)
  const { house, balance } = place
  const shown = offers(economy, balance)

  const buy = (id: UpgradeId, level: number) => {
    const doubles = nextMilestone(balance, id, level) === level + 1
    if (!game.purchase(id, level).ok)
      return
    playSound(doubles ? 'lucky' : 'buy')
    if (doubles) {
      haptics.buzz('success')
      onCelebrate({ title: `${UPGRADE_LABEL[id]} ×2`, detail: `Level ${level + 1}` })
    }
  }

  const build = (step: TrackStep) => {
    const perks = trackPerks(economy, balance, step)
    if (!game.build(step.id).ok)
      return
    playSound('build')
    haptics.buzz('success')
    onCelebrate({ title: placeLabel(step.id, house), detail: perks })
  }

  return (
    <section className="flex flex-col gap-2 px-3 pb-[calc(var(--safe-bottom)+0.5rem)]" aria-label="Upgrades" data-testid="build-panel">
      <div className="flex h-16 flex-col justify-end">
        <Next economy={economy} place={place} onBuild={build} onMoveOn={onMoveOn} />
      </div>
      <TurboBar economy={economy} place={place} />
      <div className="grid auto-rows-[5.5rem] grid-cols-2 grid-rows-[5.5rem_5.5rem] gap-2">
        {UPGRADE_IDS.map((id) => {
          const offer = shown.find(each => each.id === id)
          return offer ? <UpgradeButton key={id} economy={economy} balance={balance} offer={offer} onBuy={() => buy(id, offer.level)} /> : null
        })}
      </div>
    </section>
  )
}

/**
 * The one thing to go for next: the next circuit, how near it is and then the one yellow button on the screen, race day,
 * or the way to the next house.
 */
function Next({ economy, place, onBuild, onMoveOn }: { economy: EconomyState, place: Place, onBuild: (step: TrackStep) => void, onMoveOn: (from: number) => void }) {
  const { house, balance, career } = place
  const next = nextStep(economy, balance, career)
  if (next?.kind === 'race')
    return <RaceDay economy={economy} place={place} race={next.race} />
  if (next?.kind === 'move-on')
    return <MoveOnButton from={next.house} onAsk={onMoveOn} />
  const step = next?.track
  if (!step) {
    return economy.taps < PROMPT_TAPS
      ? <p className="pb-2 text-center text-2xl font-bold" data-testid="tap-prompt">Tap the track to earn coins</p>
      : null
  }

  const ready = economy.coins >= step.price
  const price = formatCompact(step.price, { round: 'up' })
  const content = (
    <>
      <span className="flex items-center justify-between gap-2">
        <span className="truncate text-xl font-bold leading-none -my-0.5 py-0.5">{ready ? buildLabel(step.id, house) : placeLabel(step.id, house)}</span>
        <span className="flex shrink-0 items-center gap-1">
          <CoinIcon className="size-5" />
          <span className="sb-num text-base font-semibold leading-none">{ready ? price : `${formatCompact(economy.coins)} / ${price}`}</span>
        </span>
      </span>
      <span className={`block truncate text-sm leading-tight ${ready ? '' : 'text-base-content/80'}`}>{trackPerks(economy, balance, step)}</span>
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
      aria-label={`${placeLabel(step.id, house)}, ${formatNumber(step.price)} coins`}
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

/** The way into the next race: always one that has to be won before anything else can happen. */
function RaceDay({ economy, place, race: id }: { economy: EconomyState, place: Place, race: RaceId }) {
  const { house, balance, career } = place
  const race = raceById(career, id)
  const races = racesHere(place)
  const rooms = roomsHere(balance)
  const beyond = rooms[rooms.indexOf(race.room) + 1]
  const short = race.level - teamLevel(economy)
  const name = raceLabel(race)
  const goal = house > 0 && races[races.indexOf(race) + 1]?.room === race.room
    ? `Race ${formatNumber(races.indexOf(race) + 1)} of ${formatNumber(races.length)}`
    : beyond
      ? `Any medal opens the ${placeLabel(beyond, house).toLowerCase()}`
      : house > 0 ? 'Any medal wins the house' : 'Any medal finishes the season'
  return (
    <Link to={`/race/${id}`} replace data-press data-testid="race-day" className="sb-clip sb-ready flex h-full w-full flex-col justify-center gap-1 bg-primary px-3 text-left text-primary-content">
      <span className="truncate text-xl font-bold leading-none -my-0.5 py-0.5">{house > 0 ? name : `Race day: ${name}`}</span>
      <span className="block truncate text-sm leading-tight">{short > 0 ? `${goal}  ·  ${formatNumber(short)} ${short === 1 ? 'level' : 'levels'} short` : goal}</span>
    </Link>
  )
}

/** Fills with taps; full, it sets itself off and drains while the cars run faster. */
function TurboBar({ economy, place }: { economy: EconomyState, place: Place }) {
  const { charge, leftMs } = economy.turbo
  const { taps, ms, speed } = rulesFor(economy, place.balance).turbo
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
