import type { feteGame, Save, Who } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import { dressOf } from '../../../dress'
import { partyNow } from '../../kit/big-days'
import { wordsWide, write } from '../../kit/letters'
import { wearing } from '../../kit/months'
import { oval, roundThing } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM } from '../../paint'
import { paintPerson } from '../../people'
import { awningTall, LIT, paintAcrossTheRoad, paintAwning, paintRosettes, SHADED } from './stall'

/** Name the bear: a very large one, on a very small chair, on a platform, with everybody looking at it. */

export interface BearPlan {
  width: number
  height: number
  awning: number
  /** The top of the platform, and how big the bear is: 1 fits on the smallest phone. */
  floor: number
  size: number
}

/** The front of the platform, with room for a button on it. */
const PLATFORM = 25

export function planBear(width: number, height: number): BearPlan {
  const awning = awningTall(height)
  const floor = height - PLATFORM
  return { width, height, awning, floor, size: Math.max(0.86, Math.min(2.1, (floor - awning + 3) / 67, width / 92)) }
}

export interface BearShown {
  /** The label round its neck. */
  label: string | null
  /** The envelope is open, and this is what was in it. */
  answer: string | null
  isRight: boolean
  /** Up on its chair, in pixels, and how far its head is over to one side. */
  hop: number
  tilt: number
  isBlinking: boolean
  heard: readonly Who[]
  rosettes: feteGame.Rosettes
}

const FUR = { main: '#B9783F', light: '#D39A5C', dark: '#8F5729', pale: '#F2D3A2' }

/** `x` is its middle, and `y` the ground. */
function paintBear(brush: Brush, x: number, y: number, size: number, { hop, tilt, isBlinking, label }: BearShown) {
  const by = (many: number) => Math.round(many * size)
  /** An oval by its middle, in the bear’s own sizes, from the seat up. */
  const seat = y - by(9) - Math.round(hop)
  const lump = (colour: string, across: number, up: number, wide: number, tall: number, over = 0) =>
    roundThing(brush, colour, x + by(across) - Math.round(by(wide) / 2) + over, seat - by(up) - Math.round(by(tall) / 2), by(wide), by(tall))
  const patch = (colour: string, across: number, up: number, wide: number, tall: number, over = 0) =>
    oval(brush, colour, x + by(across) - Math.round(by(wide) / 2) + over, seat - by(up) - Math.round(by(tall) / 2), by(wide), by(tall))

  oval(brush, SHADED, x - by(24), y - 3, by(48), 6)
  // The chair, what there is to see of it.
  for (const leg of [-13, 9])
    outlined(brush, '#4F8FCB', x + by(leg), y - by(10), by(4), by(10))
  outlined(brush, '#4F8FCB', x - by(16), y - by(12), by(32), by(4))

  const lean = Math.round(tilt)
  lump(FUR.dark, 0, 15, 40, 33)
  lump(FUR.main, 0, 16, 38, 32)
  patch(FUR.pale, 0, 13, 24, 22)
  for (const side of [-1, 1]) {
    lump(FUR.main, side * 19, 17, 12, 22)
    lump(FUR.main, side * 15, 1, 17, 15)
    patch(FUR.pale, side * 15, 1, 10, 9)
    patch(FUR.light, side * 15, 1, 4, 3)
    lump(FUR.main, side * 14, 48, 13, 13, lean)
    patch(FUR.pale, side * 14, 48, 6, 6, lean)
  }
  lump(FUR.main, 0, 38, 36, 28, lean)
  patch(FUR.light, -5, 46, 14, 4, lean)
  lump(FUR.pale, 0, 32, 17, 13, lean)
  patch(PLUM, 0, 36, 8, 5, lean)
  patch('#FFFFFF', -1, 37, 2, 1, lean)
  box(brush, PLUM, x + lean, seat - by(34), 1, by(4))
  box(brush, PLUM, x + lean - by(3), seat - by(30), by(6) + 1, 1)
  for (const side of [-1, 1]) {
    const eye = x + lean + by(side * 9) - Math.round(by(4) / 2)
    if (isBlinking) {
      box(brush, PLUM, eye, seat - by(40), by(4), 1)
      continue
    }
    roundThing(brush, PLUM, eye, seat - by(43), by(4), by(5))
    box(brush, '#FFFFFF', eye + 1, seat - by(43) + 1, Math.max(1, by(1.4)), Math.max(1, by(1.4)))
  }
  // Its best ribbon, and the label hanging off that.
  const knot = seat - by(24)
  outlined(brush, CORAL, x - by(11), knot - by(3), by(9), by(7))
  outlined(brush, CORAL, x + by(3), knot - by(3), by(9), by(7))
  roundThing(brush, '#F78E7C', x - by(3), knot - by(3), by(6), by(6))
  const words = label ?? '?'
  const wide = wordsWide(words) + 8
  const top = knot + by(5)
  box(brush, PLUM, x, knot + by(2), 1, by(4))
  outlined(brush, CREAM, x - Math.floor(wide / 2), top, wide, 11)
  write(brush, words, x - Math.floor(wide / 2) + 4, top + 3, PLUM)
}

/** What somebody is waiting to tell you, over their head: three dots until they have, and a tick after. */
function paintKnows(brush: Brush, x: number, y: number, hasSaid: boolean) {
  outlined(brush, hasSaid ? '#E4DCEB' : '#FFFFFF', x, y, 13, 9)
  box(brush, PLUM, x + 5, y + 9, 3, 1)
  box(brush, PLUM, x + 6, y + 10, 1, 1)
  if (hasSaid) {
    for (const [across, down] of [[3, 4], [4, 5], [5, 6], [6, 5], [7, 4], [8, 3], [9, 2]] as const)
      box(brush, '#2F8A57', x + across, y + down - 1, 1, 2)
    return
  }
  for (const dot of [3, 6, 9])
    box(brush, CORAL, x + dot, y + 4, 1, 2)
}

export function createBearPainter(plan: BearPlan, save: Save, knows: readonly Who[]) {
  const { width, height, awning, floor, size } = plan
  const middle = Math.round(width / 2)
  /** Mrs Lall and one of them on the left, and the other two on the right, as far apart as there is room for. */
  const near = Math.round(24 * size) + 4
  const apart = Math.max(13, Math.min(24, middle - near - 14))
  const places = [middle - near - 14 - apart, middle - near - 14, middle + near, middle + near + apart]
  const people: Who[] = ['Mrs Lall', ...knows]
  const behind = wearing(dressOf('street', save), () => picture(width, height, (brush) => {
    const [main, other, bright, pale] = partyNow()
    paintAcrossTheRoad(brush, width, awning - 4, floor, (save.seed + 4) % 5)
    box(brush, PLUM, 0, floor - 1, width, 1)
    box(brush, '#D9A86C', 0, floor, width, 6)
    box(brush, '#EFC78F', 0, floor, width, 1)
    for (let x = 9; x < width; x += 24)
      box(brush, '#B98449', x, floor + 1, 1, 5)
    box(brush, PLUM, 0, floor + 6, width, 1)
    box(brush, main, 0, floor + 7, width, height - floor)
    for (let x = 0; x < width; x += 14) {
      oval(brush, pale, x, floor + 3, 14, 9)
      box(brush, main, x, floor + 7, 14, 1)
      box(brush, SHADED, x + 6, floor + 13, 2, height)
    }
    box(brush, other, 0, height - 2, width, 2)
    box(brush, bright, 0, floor + 7, width, 1)
    box(brush, LIT, 0, floor + 8, width, 1)
  }))
  const before = wearing(dressOf('street', save), () => picture(width, awning + 2, brush => paintAwning(brush, width, awning)))

  return (brush: Brush, shown: BearShown) => {
    const { heard, rosettes, answer, isRight } = shown
    brush.drawImage(behind, 0, 0)
    people.forEach((who, index) => {
      const at = places[index]!
      oval(brush, SHADED, at, floor + 2, 14, 4)
      brush.drawImage(paintPerson(who).down.stand, at, floor - 22)
    })
    paintBear(brush, middle, floor + 4, size, shown)
    if (answer === null) {
      knows.forEach((who, index) => paintKnows(brush, places[index + 1]!, Math.max(awning + 1, floor - 35), heard.includes(who)))
      // The envelope, sealed, and held where everybody can see it.
      outlined(brush, CREAM, places[0]! + 6, floor - 12, 14, 9)
      box(brush, '#C9BFA8', places[0]! + 7, floor - 11, 12, 1)
      roundThing(brush, CORAL, places[0]! + 11, floor - 10, 5, 5)
    }
    brush.drawImage(before, 0, 0)
    paintRosettes(brush, rosettes, awning)
    if (answer !== null) {
      const wide = wordsWide(answer) * 2 + 16
      const [x, y] = [middle - Math.floor(wide / 2), floor + 3]
      outlined(brush, isRight ? '#FFF1B8' : CREAM, x, y, wide, 19)
      box(brush, '#C9BFA8', x + 2, y + 15, wide - 4, 1)
      brush.save()
      brush.translate(x + 8, y + 4)
      brush.scale(2, 2)
      write(brush, answer, 0, 0, PLUM)
      brush.restore()
    }
  }
}
