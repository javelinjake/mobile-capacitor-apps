import type { CelebrationContent } from './Celebration'
import type { RaceRun } from '@/lib/game/race-run'
import type { GameView } from '@/lib/game/session'
import type { RaceStage, StageInsets } from '@/lib/race'
import { Floaters } from '@ld/game'
import { batteryNow, placeOf, rulesFor } from '@ld/skirting-board-gp-core'
import { formatCompact } from '@ld/utils/number/format-number'
import { useCallback, useEffect, useRef } from 'react'
import { haptics } from '@/lib/feedback'
import { game } from '@/lib/game/game'
import { playSound, playTap } from '@/lib/sounds'
import { LooseBattery } from './LooseBattery'

/** Coins from a tap, a lucky one, a lap and a caught battery. Styled by `.sb-floater` in base.css. */
const COINS = {
  className: 'sb-floater',
  kinds: { tap: { px: 70, ms: 650, peak: 1.1 }, lucky: { px: 110, ms: 1100 }, lap: { px: 46, ms: 900 }, bonus: { px: 120, ms: 1500 } },
}
type CoinFloaters = Floaters<keyof typeof COINS.kinds>

/**
 * The whole race is the button. Every finger that lands pays at once, where it lands, so two thumbs earn twice as fast.
 * Over it rise the coins from taps, laps and caught batteries. During a race it pushes the player's car too.
 */
export function TapSurface({ view, run, stage, insets, reducedMotion, onCelebrate }: {
  view: GameView
  /** The race on now: taps push the player's car as well as paying. */
  run: RaceRun | null
  stage: RaceStage | null
  insets: StageInsets
  reducedMotion: boolean
  onCelebrate: (content: CelebrationContent) => void
}) {
  const { economy } = view.save
  const { balance } = placeOf(economy)
  const floaters = useRef<CoinFloaters | null>(null)
  const surface = useRef<HTMLButtonElement>(null)
  const layer = useCallback((element: HTMLDivElement | null) => {
    if (!element)
      return
    const made = new Floaters(element, COINS)
    floaters.current = made
    return () => {
      floaters.current = null
      made.dispose()
    }
  }, [])

  const tapAt = (clientX: number, clientY: number) => {
    const box = surface.current!.getBoundingClientRect()
    const before = game.getView().save.economy.turbo
    const result = game.tap()
    if (!result)
      return
    floaters.current?.show(clientX - box.left, clientY - box.top, `+${formatCompact(result.credits)}`, result.lucky ? 'lucky' : 'tap', reducedMotion)
    if (run) {
      if (run.push())
        playTap(run.getView().push)
      haptics.tick(result.lucky ? 'heavy' : 'light')
      return
    }
    const { turbo } = rulesFor(result.state, balance)
    if (result.turbo) {
      playSound('turbo')
      haptics.buzz('success')
      onCelebrate({ title: 'Turbo', detail: `Every car ${turbo.speed}× as fast` })
      return
    }
    if (result.lucky)
      playSound('lucky')
    else
      playTap(before.leftMs > 0 ? 1 : before.charge / turbo.taps)
    haptics.tick(result.lucky ? 'heavy' : 'light')
  }

  // A lap's coins rise from the finish line.
  const { payout } = view
  const seen = useRef(payout?.serial ?? 0)
  useEffect(() => {
    if (!payout || payout.serial === seen.current)
      return
    seen.current = payout.serial
    if (run)
      return
    const line = stage?.finishLine()
    if (line)
      floaters.current?.show(line.x, line.y, `+${formatCompact(payout.credits)}`, 'lap', reducedMotion)
  }, [payout, run, stage, reducedMotion])

  const battery = run ? null : batteryNow(economy, balance)
  const catchIt = (serial: number, clientX: number, clientY: number) => {
    const box = surface.current!.getBoundingClientRect()
    const result = game.catchBattery(serial)
    if (!result.ok)
      return
    playSound('battery')
    haptics.buzz('success')
    floaters.current?.show(Math.min(box.width - 70, Math.max(70, clientX - box.left)), clientY - box.top, `+${formatCompact(result.credits)}`, 'bonus', reducedMotion)
  }

  return (
    <>
      <button
        ref={surface}
        type="button"
        aria-label={run ? 'Tap the track to push your car' : 'Tap the track to earn coins'}
        data-testid="tap-surface"
        data-haptics="none"
        className="absolute inset-0 touch-none outline-offset-[-4px]"
        onPointerDown={(event) => {
          if (event.button === 0)
            tapAt(event.clientX, event.clientY)
        }}
        onClick={(event) => {
          // A finger has been paid for already: a click with no pointer behind it is a key or a screen reader.
          if (event.detail !== 0)
            return
          const box = event.currentTarget.getBoundingClientRect()
          tapAt(box.left + box.width / 2, box.top + box.height / 2)
        }}
      >
        {economy.taps === 0 ? <span className="sb-here" style={{ top: `calc(${insets.top}px + (100% - ${insets.top + insets.bottom}px) / 2)` }} aria-hidden="true" /> : null}
      </button>
      {battery ? <LooseBattery key={battery.serial} battery={battery} staysMs={balance.battery.staysMs} insets={insets} reducedMotion={reducedMotion} onCatch={catchIt} /> : null}
      <div ref={layer} className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden="true" />
    </>
  )
}
