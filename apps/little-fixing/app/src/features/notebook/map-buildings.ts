import type { Tone } from '@/world/art/kit/colours'
import type { WallPaint } from '@/world/art/kit/walls'
import type { Brush } from '@/world/art/paint'
import { isTooColdToSitOut } from '@ld/little-fixing-core'
import { INK } from '@/world/art/icons/ink'
import { TONES } from '@/world/art/kit/colours'
import { hillTurf } from '@/world/art/kit/ground'
import { dressNow } from '@/world/art/kit/months'
import { line, oval, roundThing } from '@/world/art/kit/shapes'
import { snowAlong, snowOnCrown } from '@/world/art/kit/snow'
import { TIN, WALLS } from '@/world/art/kit/walls'
import { box, CORAL, CREAM, outlined, PLUM, stamp, TEAL, YELLOW } from '@/world/art/paint'

/** What stands on the map, in the village’s own colours. `x` is the middle of a thing and `y` the ground under it. */

const GLASS = INK.S!
const FROSTED = INK.I!
const PERIWINKLE = INK.u!
const NAVY = TONES.navy.main
const DOOR = TONES.walnut.shade

/** A roof in stripes, narrow at the top. `width` is across the gutter, and `y` is its bottom row. */
function roof(brush: Brush, colour: Tone, x: number, y: number, width: number, deep: number) {
  const { main, shade } = TONES[colour]
  const left = x - Math.floor(width / 2)
  for (let row = 0; row < deep; row++) {
    const inset = Math.max(0, Math.round(4 * (1 - row / (deep - 3))))
    const top = y - deep + 1 + row
    box(brush, PLUM, left + inset, top, width - inset * 2, 1)
    if (row > 0)
      box(brush, row % 3 === 0 ? shade : main, left + inset + 1, top, width - inset * 2 - 2, 1)
  }
  snowAlong(brush, left + 5, y - deep + 3, width - 10, 4)
}

export function paintHouse(brush: Brush, x: number, y: number, { roof: colour, wall, door = DOOR, width = 22 }: { roof: Tone, wall: WallPaint, door?: string, width?: number }) {
  const left = x - Math.floor(width / 2)
  outlined(brush, WALLS[wall].face, left, y - 14, width, 14)
  box(brush, door, x - 2, y - 8, 5, 7)
  box(brush, GLASS, left + 3, y - 10, 4, 4)
  box(brush, GLASS, left + width - 7, y - 10, 4, 4)
  roof(brush, colour, x, y - 13, width + 2, 11)
}

export function paintTree(brush: Brush, x: number, y: number) {
  outlined(brush, TONES.walnut.main, x - 2, y - 6, 5, 6)
  stamp(brush, [
    '..KKKKKKKKK..',
    '.KgggggggggK.',
    'KggGGGGGggggK',
    'KgGLLGGGggggK',
    'KgGGGGGGggggK',
    'KgGGGGGGggggK',
    'KggGGGGgggggK',
    'KgggggggggggK',
    'KgggggggggggK',
    '.KgggggggggK.',
    '..KKKKKKKKK..',
  ], INK, x - 6, y - 16)
  snowOnCrown(brush, x - 5, y - 15, 11, 11)
}

/** The old station, with a clock over the door. The clock has both its hands once you have mended it. */
export function paintStation(brush: Brush, x: number, y: number, isMended: boolean) {
  paintHouse(brush, x, y, { roof: 'plum', wall: 'sandstone', width: 30 })
  roundThing(brush, CREAM, x - 5, y - 24, 11, 11)
  box(brush, PLUM, x, y - 21, 1, 3)
  if (isMended)
    box(brush, PLUM, x + 1, y - 19, 2, 1)
}

/** The dome, up on its hill. */
export function paintObservatory(brush: Brush, x: number, y: number) {
  for (let row = 0; row < 16; row++)
    hillTurf(brush, x - 12 - row, y - 11 + row, 25 + row * 2, 1)
  outlined(brush, WALLS.cream.face, x - 11, y - 13, 23, 13)
  box(brush, DOOR, x - 2, y - 8, 5, 7)
  stamp(brush, [
    '.....KKKKKKKKK.....',
    '..KKKvvvvveevKKK...',
    '.KvvvvvvvveevvvvK..',
    '.KvvvvvvvveevvvvK..',
    'KvvvvvvvvveevvvvvK.',
    'KvvvvvvvvveevvvvvK.',
    'KvvvvvvvvveevvvvvK.',
    'KDDDDDDDDveevvvvvK.',
    'KDDDDDDDDDDDDDDDvK.',
  ], INK, x - 9, y - 21)
}

/** Pat's greenhouse, and the rows beside it. */
export function paintAllotments(brush: Brush, x: number, y: number) {
  outlined(brush, FROSTED, x - 9, y - 21, 19, 8)
  outlined(brush, FROSTED, x - 13, y - 15, 27, 15)
  box(brush, GLASS, x - 12, y - 14, 25, 1)
  for (const pane of [-12, -6, 0, 6, 12])
    box(brush, TONES.enamel.light, x + pane, y - 13, 1, 12)
  box(brush, TONES.green.main, x - 10, y - 7, 21, 4)
  for (const row of [0, 1, 2]) {
    box(brush, TONES.chestnut.shade, x + 17, y - 15 + row * 6, 13, 3)
    for (const plant of [0, 1, 2, 3])
      box(brush, TONES.green.shade, x + 18 + plant * 3, y - 17 + row * 6, 2, 3)
  }
}

/** Unit 4, with its name still up. */
export function paintWorks(brush: Brush, x: number, y: number) {
  outlined(brush, TIN.teal.face, x - 17, y - 25, 35, 25)
  box(brush, TONES.steel.light, x - 16, y - 24, 33, 5)
  for (let rib = 0; rib < 33; rib += 4)
    box(brush, TIN.teal.foot, x - 13 + rib - 1, y - 19, 1, 18)
  box(brush, CREAM, x - 13, y - 14, 8, 7)
  box(brush, YELLOW, x - 1, y - 14, 15, 13)
  for (const slat of [-12, -9, -6, -3])
    box(brush, TONES.yellow.shade, x - 1, y + slat, 15, 1)
}

/** The crane on the quay, and the red boat. */
export function paintHarbour(brush: Brush, x: number, y: number) {
  for (let post = -12; post < 26; post += 7)
    box(brush, TONES.walnut.main, x + post, y - 1, 5, 4)
  outlined(brush, NAVY, x + 1, y - 5, 13, 5)
  outlined(brush, YELLOW, x + 5, y - 22, 5, 18)
  outlined(brush, NAVY, x + 3, y - 26, 9, 8)
  outlined(brush, YELLOW, x - 13, y - 30, 28, 5)
  box(brush, TONES.walnut.main, x - 10, y - 25, 1, 9)
  outlined(brush, INK.i!, x - 13, y - 16, 7, 7)
}

export function paintBoat(brush: Brush, x: number, y: number) {
  outlined(brush, CREAM, x - 4, y - 11, 8, 7)
  outlined(brush, CORAL, x - 9, y - 6, 19, 4)
  outlined(brush, TONES.coral.shade, x - 7, y - 3, 15, 4)
}

/** The big wheel, on the end of the pier. */
export function paintPier(brush: Brush, x: number, y: number) {
  const deck = y - 6
  box(brush, TONES.honey.main, x - 190, deck, 206, 1)
  box(brush, TONES.honey.shade, x - 190, deck + 1, 206, 4)
  for (let post = 12; post > -190; post -= 8)
    box(brush, TONES.walnut.main, x + post, deck + 5, 4, 4)
  const middle = y - 21
  roundThing(brush, CREAM, x - 14, middle - 14, 29, 29)
  for (const [width, colour] of [[21, PLUM], [19, FROSTED]] as const)
    oval(brush, colour, x - Math.floor(width / 2), middle - Math.floor(width / 2), width, width)
  line(brush, PLUM, x, middle - 9, x, middle + 9)
  line(brush, PLUM, x - 9, middle, x + 9, middle)
  line(brush, TONES.plum.light, x - 6, middle - 6, x + 6, middle + 6)
  line(brush, TONES.plum.light, x + 6, middle - 6, x - 6, middle + 6)
  outlined(brush, NAVY, x - 2, middle, 5, 19)
  const cars: [number, number, string][] = [[0, -12, TEAL], [9, -9, PERIWINKLE], [12, 0, CORAL], [9, 9, YELLOW], [-9, 9, PERIWINKLE], [-12, 0, CORAL], [-9, -9, YELLOW]]
  for (const [across, down, colour] of cars)
    outlined(brush, colour, x + across - 2, middle + down - 2, 5, 5)
}

/** The lighthouse on its rock: dark, until it is not. */
export function paintLighthouse(brush: Brush, x: number, y: number, isLit: boolean) {
  oval(brush, FROSTED, x - 19, y - 9, 38, 14)
  oval(brush, TONES.steel.dark, x - 17, y - 9, 34, 11)
  box(brush, TONES.steel.shade, x - 11, y - 8, 18, 3)
  outlined(brush, CORAL, x - 5, y - 29, 11, 27)
  box(brush, CREAM, x - 4, y - 23, 9, 6)
  box(brush, CREAM, x - 4, y - 11, 9, 6)
  outlined(brush, isLit ? TONES.yellow.light : TONES.plum.main, x - 3, y - 35, 7, 7)
  outlined(brush, NAVY, x - 5, y - 39, 11, 5)
  box(brush, PLUM, x - 6, y - 29, 13, 1)
  if (isLit)
    beam(brush, x - 5, y - 32)
}

/** The light, going out to the left over everything it was dark for. Wider as it goes, and fainter. */
function beam(brush: Brush, x: number, y: number) {
  brush.save()
  for (const [out, long, strength] of [[0, 14, 0.75], [14, 16, 0.55], [30, 18, 0.38], [48, 20, 0.22]] as const) {
    brush.globalAlpha = strength
    for (let along = 0; along < long; along++) {
      const wide = 1 + Math.floor((out + along) / 6)
      box(brush, INK.A!, x - out - along, y - wide, 1, wide * 2 + 1)
    }
  }
  brush.restore()
}

/** The tram, on its way to the quay. */
export function paintTram(brush: Brush, x: number, y: number) {
  outlined(brush, TEAL, x - 9, y - 12, 19, 12)
  box(brush, CREAM, x - 8, y - 11, 17, 2)
  for (const pane of [-7, -2, 3])
    box(brush, GLASS, x + pane, y - 8, 4, 4)
  box(brush, PLUM, x - 6, y - 1, 3, 2)
  box(brush, PLUM, x + 4, y - 1, 3, 2)
}

function paintParasol(brush: Brush, x: number, ground: number) {
  box(brush, PLUM, x + 8, ground - 11, 2, 13)
  const canopy = [[0, 2], [1, 5], [2, 7], [3, 8]] as const
  for (const [row, half] of canopy)
    box(brush, PLUM, x + 8 - half, ground - 16 + row, half * 2 + 2, 3)
  for (const [row, half] of canopy) {
    for (let across = -half; across < half; across++)
      box(brush, Math.floor((across + 8) / 4) % 2 === 0 ? CORAL : FROSTED, x + 9 + across, ground - 15 + row, 1, 1)
  }
}

/** A bit of an old fence going down into the sea, and a parasol until it is too cold for one. */
export function paintBeach(brush: Brush, x: number, ground: number) {
  if (!isTooColdToSitOut(dressNow().month))
    paintParasol(brush, x, ground)
  for (const [step, tall] of [6, 6, 5, 4].entries()) {
    box(brush, PLUM, x + 21 - step, ground - 3 + step * 3 - tall, 4, tall + 1)
    box(brush, TONES.honey.shade, x + 22 - step, ground - 2 + step * 3 - tall, 2, tall - 1)
  }
}
