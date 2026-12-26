import type { Pond, PrizeKind } from '@ld/little-fixing-core'
import type { PondPlan } from './plan'
import type { Brush } from '@/world/art/paint'
import { fromTheHook, hookDepth, NUMBERS } from '@ld/little-fixing-core'
import { scatter } from '@/world/art/paint'
import { paintGerald } from '@/world/art/pier/ducks'
import { marks } from '@/world/art/pier/marks'
import { createAfloat, createHook, glint, hookShadow, paintPondBehind, paintShown, RING_UP, ripple, SHOWN } from '@/world/art/pier/pond-close'
import { paintConfetti } from '../confetti'
import { KIND_ICONS, prizeIcon } from '../prizes'
import { onTheWater } from './plan'

export interface PondMoment {
  pond: Pond
  /** Milliseconds the page has been up, for the bobbing. It stays at nothing for anybody who would rather things kept still. */
  time: number
  /** Where on the water the hook is over: the front, or on its way from one duck to another. */
  over: { x: number, y: number }
  /** Milliseconds since there was a duck on the hook. */
  after: number
  isCalm: boolean
}

/** Milliseconds for a duck to come up out of the water, and then it is turned over. */
export const COMES_UP = 520
/** How far over the rings the hook waits, and how far it goes down when it finds nothing. */
const WAITS_UP = 34
const GOES_DOWN = 5
const GLINTS = 11
const between = (from: number, to: number, share: number) => from + (to - from) * share
const eased = (share: number) => share * (2 - share)

/** Paints the pond as it is at one moment. What never moves is painted once. */
export function createPondPainter(plan: PondPlan, pond: Pond) {
  const inIt = new Set<PrizeKind>(pond.ducks.map(({ prize }) => prize.kind))
  const behind = paintPondBehind(plan, NUMBERS.flatMap((kind, index) => inIt.has(kind) ? [{ number: index + 1, icon: KIND_ICONS[kind] }] : []))
  const [gerald, blinking] = [paintGerald('tie/open'), paintGerald('tie/shut')]
  const float = createAfloat()
  const hang = createHook(plan.width)
  let shown: HTMLCanvasElement | null = null

  function water(brush: Brush, { pond: { turn }, isCalm }: PondMoment) {
    for (let index = 0; index < GLINTS; index++) {
      const out = 0.35 + 0.6 * scatter(index, 3)
      const angle = (index / GLINTS + (isCalm ? 0 : turn) + scatter(index, 5) * 0.06) * Math.PI * 2
      const wide = 4 + Math.round(scatter(index, 7) * 5)
      glint(brush, Math.round(plan.x + Math.sin(angle) * plan.across * out - wide / 2), Math.round(plan.y + Math.cos(angle) * plan.down * out), wide)
    }
  }

  /** Up and down on the water, each in its own time. */
  function duck(brush: Brush, { pond: now, time, isCalm }: PondMoment, index: number) {
    const { x, y, isGoingRight } = onTheWater(plan, fromTheHook(now, index))
    const bob = isCalm ? 0 : Math.round(1.5 * Math.sin(time / 380 + index * 1.9))
    const [left, level] = [Math.round(x), Math.round(y)]
    float(brush, left, level + bob, { isGoingRight, number: index })
    glint(brush, left - (isGoingRight ? 15 : 0) - 1, level + 1, 15, true)
  }

  function catching(brush: Brush, { pond: { ducks, caught }, over, after, isCalm }: PondMoment) {
    const share = isCalm ? 1 : eased(Math.min(1, after / COMES_UP))
    const x = Math.round(between(over.x, plan.x, share))
    const bottom = Math.round(between(over.y - RING_UP + 3, plan.show, share))
    hang(brush, x, bottom, { x, y: Math.max(4, bottom - 18) })
    float(brush, x, bottom + RING_UP + 1, { isGoingRight: true, number: caught! })
    if (share < 1) {
      for (let drip = 0; drip < 3; drip++)
        glint(brush, x - 10 + drip * 4, bottom + RING_UP + 3 + Math.round((after / 9 + drip * 7) % 16), 1, true)
      ripple(brush, over.x, over.y, share)
      return
    }
    const { number, prize } = ducks[caught!]!
    shown ??= paintShown(number, prizeIcon(prize))
    const since = after - COMES_UP
    brush.drawImage(shown, plan.x - SHOWN.wide / 2, plan.card + (isCalm || since > 90 ? 0 : 3))
    if (!isCalm)
      paintConfetti(brush, plan.width, plan.height, since)
  }

  return (brush: Brush, moment: PondMoment) => {
    const { pond: now, over, time, isCalm } = moment
    brush.drawImage(behind, 0, 0)
    water(brush, moment)
    const afloat = now.ducks.flatMap((_, index) => index === now.caught ? [] : [{ index, y: onTheWater(plan, fromTheHook(now, index)).y }])
      .sort((one, other) => one.y - other.y)
    afloat.filter(({ y }) => y < plan.y).forEach(({ index }) => duck(brush, moment, index))
    // Towards the back, where the hook does not hang in front of his face.
    brush.drawImage(!isCalm && time % 5200 < 180 ? blinking : gerald, plan.x - 9, plan.y - 20 - Math.round(plan.down * 0.65))
    if (now.caught === null)
      hookShadow(brush, Math.round(over.x), Math.round(over.y))
    afloat.filter(({ y }) => y >= plan.y).forEach(({ index }) => duck(brush, moment, index))
    if (now.caught !== null)
      return catching(brush, moment)
    // It hangs well over the water, so it looks as if it might be over one behind. This says which.
    if (now.isHeld) {
      const { x, y } = onTheWater(plan, fromTheHook(now, now.over))
      marks(brush, Math.round(x), Math.round(y), 'chosen', RING_UP + 8)
    }
    const depth = hookDepth(now)
    const [x, bottom] = [Math.round(over.x), Math.round(over.y - between(WAITS_UP, GOES_DOWN, depth))]
    if (now.hook === 'in' && !now.isHeld)
      ripple(brush, over.x, over.y, Math.min(1, now.since / 240))
    // It hangs from the end of the pole, and is never quite still.
    const sway = isCalm ? 0 : Math.round(1.4 * Math.sin(time / 520) * (1 - depth))
    hang(brush, x + sway, bottom, { x, y: Math.max(4, Math.round(over.y) - WAITS_UP - 19 + Math.round(depth * 7)) })
  }
}
