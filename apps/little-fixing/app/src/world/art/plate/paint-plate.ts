import type { Block } from '@ld/little-fixing-core'
import type { MadeIn } from '../mat/plastics'
import type { Brush } from '../paint'
import type { Area, Lying, PlatePlan } from './plan'
import { BED, BRASS, CARRIAGE, HOT, MAT_SHADOW, RAIL, WAY } from '../mat/paints'
import { stuffOf } from '../mat/plastics'
import { box, CORAL, CREAM, PLUM, YELLOW } from '../paint'
import { dotted, paintBlock } from './blocks'
import { byDepth, covers, inPlace, LIP, onBed } from './plan'

/** One of the things to put on a plate, as it is drawn. */
export interface Shown extends Lying {
  /** The name its picture goes by. */
  item?: string
}

/** The one in your hand. */
export interface Held {
  id: number
  /** Its back left corner on the ground, in pixels. It is drawn over that. */
  x: number
  y: number
  /** Where it would come down, in squares, or null when it would not. */
  over: { x: number, y: number } | null
  /** It is over the plate, and there is no room for it there. */
  isNoRoom: boolean
}

export interface PlateScene {
  things: readonly Shown[]
  madeIn: MadeIn
  held: Held | null
  chosen: number | null
  /** How far each is off the ground, for the ones that are on their way down. */
  lifts: ReadonlyMap<number, number>
  /** How high the rail is, in squares, and which column the nozzle is over. */
  rail: number
  nozzle: number
  /** Nobody could lay it any quicker. */
  isNeat: boolean
  /** Squares of height that are printed so far, once it is printing. */
  made?: number
}

/** Pixels off the ground that the one in your hand is. */
export const IN_HAND = 7
const POST = 3

/** The printer’s bed, a line round every square, and the front edge of it. */
function paintBed(brush: Brush, { bed, scale, size }: PlatePlan, isNeat: boolean) {
  const { x, y, width, height } = bed
  box(brush, MAT_SHADOW, x - 3, y + height + LIP, width + 10, 3)
  box(brush, PLUM, x - 3, y - 3, width + 6, height + LIP + 5)
  box(brush, isNeat ? BRASS.face : BED.edge, x - 2, y - 2, width + 4, height + LIP + 3)
  box(brush, isNeat ? BRASS.shade : BED.shade, x - 2, y + height + 1, width + 4, LIP)
  box(brush, BED.face, x, y, width, height)
  for (let down = 0; down < size; down++) {
    for (let across = down % 2; across < size; across += 2)
      box(brush, BED.lit, x + across * scale.across, y + down * scale.along, scale.across, scale.along)
  }
  for (let square = 1; square < size; square++) {
    box(brush, BED.rule, x + square * scale.across, y, 1, height)
    box(brush, BED.rule, x, y + square * scale.along, width, 1)
  }
}

/** Two posts at the back, with the rail across them as high as the tallest thing is, and a mark on each post for every square. */
function paintRail(brush: Brush, { bed, scale, top }: PlatePlan, rail: number, nozzle: number) {
  const [left, right] = [bed.x - 7, bed.x + bed.width + 4]
  const foot = bed.y + 1
  for (const x of [left, right]) {
    box(brush, PLUM, x - 1, top, POST + 2, foot - top + 1)
    box(brush, RAIL.face, x, top + 1, POST, foot - top - 1)
    box(brush, RAIL.lit, x, top + 1, 1, foot - top - 1)
    for (let square = 1; bed.y - square * scale.up > top + 2; square++)
      box(brush, PLUM, x, bed.y - square * scale.up, POST, 1)
  }
  const y = bed.y - Math.round(rail * scale.up)
  box(brush, PLUM, left - 2, y - 5, right - left + POST + 4, 5)
  box(brush, RAIL.shade, left - 1, y - 4, right - left + POST + 2, 3)
  box(brush, RAIL.lit, left - 1, y - 4, right - left + POST + 2, 1)
  // The nozzle, over whatever the rail is resting on.
  const middle = Math.round(bed.x + nozzle * scale.across)
  box(brush, PLUM, middle - 5, y - 8, 10, 8)
  box(brush, CARRIAGE.face, middle - 4, y - 7, 8, 5)
  box(brush, CARRIAGE.lit, middle - 4, y - 7, 8, 1)
  box(brush, HOT.face, middle - 2, y - 7, 4, 2)
  box(brush, BRASS.face, middle - 2, y - 2, 4, 1)
  box(brush, BRASS.shade, middle - 1, y - 1, 2, 1)
}

/** What the things that are not on yet are lying on. */
function paintTray(brush: Brush, { tray }: PlatePlan) {
  if (!tray)
    return
  const { x, y, width, height } = tray
  box(brush, 'rgba(20, 44, 38, 0.42)', x + 1, y, width - 2, height)
  box(brush, 'rgba(20, 44, 38, 0.42)', x, y + 1, width, height - 2)
}

/** The squares that the one in your hand would land on. */
function landingOf(plan: PlatePlan, over: { x: number, y: number }, [across, along]: Block): Area {
  return { ...onBed(plan, over), width: across * plan.scale.across + 1, height: along * plan.scale.along + 1 }
}

/** Where the one in your hand would land, on the squares themselves. */
function paintLanding(brush: Brush, { x, y, width, height }: Area) {
  box(brush, YELLOW, x, y, width, height)
  box(brush, WAY.dots, x + 2, y + 2, width - 4, height - 4)
}

const area = ({ x, y, width, height }: Area) => ({ x, y, width, height })

/** So much of the top of it is behind something that you would not know it was there. */
function isHidden(top: Area, front: Area): boolean {
  const across = Math.min(top.x + top.width, front.x + front.width) - Math.max(top.x, front.x)
  const down = Math.min(top.y + top.height, front.y + front.height) - Math.max(top.y, front.y)
  return across > 0 && down > 0 && across * down * 2 > top.width * top.height
}

/** The whole picture. It is painted afresh each time, which on the oldest phone is a few hundred little boxes. */
export function paintPlate(brush: Brush, plan: PlatePlan, { things, madeIn, held, chosen, lifts, rail, nozzle, isNeat, made }: PlateScene) {
  const stuff = stuffOf(madeIn)
  const highest = Math.max(0, ...things.map(({ at, now }) => at ? now[2] : 0))
  brush.clearRect(0, 0, plan.width, plan.height)
  paintBed(brush, plan, isNeat)
  paintRail(brush, plan, rail, nozzle)
  paintTray(brush, plan)

  const inHand = held && things.find(({ id }) => id === held.id)
  const on = byDepth(things).filter(({ id }) => id !== held?.id)
  const landing = inHand && held.over ? landingOf(plan, held.over, inHand.now) : null
  if (landing)
    paintLanding(brush, landing)
  for (const { id, now, at, item } of on) {
    const { x, y } = onBed(plan, at!)
    if (made !== undefined)
      dotted(brush, BED.ghost, { x, y, width: now[0] * plan.scale.across, height: now[1] * plan.scale.along })
    if (made === undefined || made > 0)
      paintBlock(brush, plan.scale, stuff, x, y, now, { item: made === undefined || made >= now[2] ? item : undefined, isTallest: made === undefined && now[2] === highest && highest > 1, isChosen: id === chosen, lift: lifts.get(id), made: made === undefined ? undefined : Math.round(made * plan.scale.up) })
  }
  // Anything behind something taller still shows where it is.
  on.forEach(({ now, at }, index) => {
    const top = { ...covers(plan.scale, onBed(plan, at!).x, onBed(plan, at!).y, now), height: now[1] * plan.scale.along }
    const inFront = on.slice(index + 1).map(other => covers(plan.scale, onBed(plan, other.at!).x, onBed(plan, other.at!).y, other.now))
    if (inFront.some(front => isHidden(top, front)))
      dotted(brush, CREAM, area(top))
  })

  // There is room behind something tall, and nobody could see it without this.
  if (landing && on.some(({ now, at }) => isHidden(landing, covers(plan.scale, onBed(plan, at!).x, onBed(plan, at!).y, now))))
    dotted(brush, YELLOW, landing)

  for (const { id, now, at, item } of things) {
    if (!plan.places.has(id))
      continue
    const { x, y } = inPlace(plan, id, now)
    // Its place is kept for it, and shows how much room it takes.
    if (at || id === held?.id)
      dotted(brush, RAIL.shade, { x, y, width: now[0] * plan.beside.across, height: now[1] * plan.beside.along })
    else
      paintBlock(brush, plan.beside, stuff, x, y, now, { item, isChosen: id === chosen, lift: lifts.get(id) })
  }
  if (inHand)
    paintHeld(brush, plan, held, inHand, stuff)
}

function paintHeld(brush: Brush, { scale }: PlatePlan, { x, y, isNoRoom }: Held, { now, item }: Shown, stuff: Parameters<typeof paintBlock>[2]) {
  const [width, height] = [now[0] * scale.across, now[1] * scale.along]
  box(brush, 'rgba(32, 18, 58, 0.35)', x + 1, y + 1, width - 2, height - 2)
  if (isNoRoom)
    dotted(brush, CORAL, { x, y, width, height })
  paintBlock(brush, scale, stuff, x, y, now, { item, isChosen: true, lift: IN_HAND })
}
