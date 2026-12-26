import type { Grip, InCase, Over } from '@ld/little-fixing-core'
import type { Dropping } from './drop'
import type { CasePlan } from './plan'
import type { Swing } from './swing'
import type { Brush } from '@/world/art/paint'
import { CLAW, underTheClaw } from '@ld/little-fixing-core'
import { icon } from '@/world/art/icons'
import { within } from '@/world/art/kit/shapes'
import { beam, cable, claw, CLAW_TALL, paintBear, paintCaseBehind, paintCaseFront, paintWonCard, plumb, under } from '@/world/art/pier/case-close'
import { marks } from '@/world/art/pier/marks'
import { paintConfetti } from '../confetti'
import { prizeIcon } from '../prizes'
import { SLIP_DEPTH } from './drop'
import { hangsAt, heldAt, onTheFloor } from './plan'

export interface CaseMoment {
  swing: Swing
  /** The square it is over. */
  over: Over
  /** What you see of the drop, or null while you are still deciding. */
  drop: Dropping | null
  /** What it came down on, and whether that is yours now. */
  on: InCase | null
  isWon: boolean
  /** Milliseconds since it was. */
  after: number
  isCalm: boolean
}

const ROWS = Array.from({ length: CLAW.back }, (_, back) => CLAW.back - 1 - back)
/** The furthest the claw swings from under the truck, in pixels. It gets nearer and nearer to that, and never there. */
const SWINGS = 14
const swinging = (pixels: number) => SWINGS * Math.tanh(pixels / SWINGS)

/** Paints the case as it is at one moment. What never moves is painted once. */
export function createCasePainter(plan: CasePlan, things: readonly InCase[], grip: Grip) {
  const behind = paintCaseBehind(plan, ROWS.map(back => onTheFloor(plan, { across: 0, back }).y))
  const [front, frontOpen] = [paintCaseFront(plan, false), paintCaseFront(plan, true)]
  const bear = paintBear()
  let card: HTMLCanvasElement | null = null

  /** Standing with its feet here. */
  function stand(brush: Brush, { prize }: InCase, x: number, feet: number) {
    const what = prize ? icon(prizeIcon(prize)) : bear
    brush.drawImage(what, x - 7, feet - what.height + 1)
  }

  /** How high the thing is that was grabbed, by its feet, and how far along: in the claw, falling, or on its way out. */
  function grabbed(brush: Brush, { drop, on, over, isWon }: CaseMoment, x: number, tips: number) {
    if (!drop || !on)
      return
    const aside = (on.across - over.across) * plan.cell
    const from = heldAt(plan, on, tips)
    if (drop.isHolding)
      return stand(brush, on, x + aside, from)
    if (isWon && drop.fallen > 0 && drop.fallen < 1) {
      const { chute } = plan
      within(brush, 0, 0, plan.width, chute.y + chute.deep - 5, () =>
        stand(brush, on, chute.x + Math.floor(chute.wide / 2), Math.round(from + (chute.y + chute.deep + 14 - from) * drop.fallen ** 2)))
    }
  }

  function theClaw(brush: Brush, moment: CaseMoment) {
    const { swing, drop } = moment
    const depth = drop?.depth ?? 0
    const truck = onTheFloor(plan, swing.at)
    const { beam: rail, top } = hangsAt(plan, swing.at.back, depth)
    // It swings less the further down it is, and its string is slack by the time it gets there.
    const loose = 1 - 0.85 * depth
    const aside = swinging((swing.claw.across - swing.at.across) * plan.cell * 0.8) * loose
    const x = Math.round(truck.x + aside)
    const high = top - Math.round(Math.abs(aside) * 0.16) + Math.round(swinging((swing.at.back - swing.claw.back) * plan.row * 0.4) * 0.5 * loose)
    beam(brush, plan.left, plan.right, rail, truck.x)
    cable(brush, truck.x, rail + 4, x, high)
    const isShut = drop?.isShut ?? false
    if (drop?.isHolding)
      grabbed(brush, moment, x, high + CLAW_TALL - 2)
    claw(brush, x, high, isShut ? 'shut' : 'open', grip === 'poor')
    if (!drop?.isHolding)
      grabbed(brush, moment, x, high + CLAW_TALL - 2)
  }

  return (brush: Brush, moment: CaseMoment) => {
    const { swing, over, drop, on, isWon, after, isCalm } = moment
    brush.drawImage(behind, 0, 0)
    const hangsOver = Math.max(0, Math.min(CLAW.back - 1, Math.round(swing.at.back)))
    const isAiming = !drop
    const below = isAiming ? underTheClaw(things, over) : null
    for (const back of ROWS) {
      const spot = onTheFloor(plan, swing.at)
      if (hangsOver === back)
        under(brush, spot.x, spot.y, 18, 0.42)
      for (const thing of things) {
        const isGone = thing === on && drop !== null && (drop.isHolding || drop.fallen > 0)
        if (thing.back !== back || (isGone && (drop.isHolding || isWon)))
          continue
        const { x, y } = onTheFloor(plan, thing)
        under(brush, x, y, 14, 0.24)
        stand(brush, thing, x, isGone ? falling(plan, back, y, drop.fallen) : y)
        if (below?.thing === thing)
          marks(brush, x, y, below.isMiddle ? 'sure' : 'edge')
      }
      if (hangsOver === back) {
        if (isAiming)
          plumb(brush, spot.x, hangsAt(plan, swing.at.back, 0).top + CLAW_TALL + 2, spot.y - 1)
        within(brush, plan.left, 0, plan.right - plan.left, plan.height, () => theClaw(brush, moment))
      }
    }
    brush.drawImage(isWon && drop?.isOver ? frontOpen : front, 0, 0)
    if (!isWon || !drop?.isOver || !on?.prize)
      return
    card ??= paintWonCard(prizeIcon(on.prize))
    brush.drawImage(card, Math.round(plan.width / 2) - 21, Math.round((plan.top + plan.floorFront) / 2) - 19 + (isCalm || after > 90 ? 0 : 3))
    if (!isCalm)
      paintConfetti(brush, plan.width, plan.height, after)
  }
}

/** Off the claw and back to where it was, with one small bounce. */
function falling(plan: CasePlan, back: number, floor: number, fallen: number): number {
  const from = heldAt(plan, { back }, hangsAt(plan, back, SLIP_DEPTH).top + CLAW_TALL - 2)
  if (fallen < 0.75)
    return Math.round(from + (floor - from) * (fallen / 0.75) ** 2)
  return floor - Math.round(3 * Math.sin((fallen - 0.75) * 4 * Math.PI))
}
