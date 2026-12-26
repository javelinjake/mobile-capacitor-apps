import type { Look } from '@/world/art/kit/looks'
import type { Brush } from '@/world/art/paint'
import { INK } from '@/world/art/icons/ink'
import { TONES } from '@/world/art/kit/colours'
import { grass, sand } from '@/world/art/kit/ground'
import { line } from '@/world/art/kit/shapes'
import { water } from '@/world/art/kit/water'
import { box } from '@/world/art/paint'
import { MAP } from './map-layout'

/**
 * The ground of the map: the sea, the island, and the ways across it. Across is from the middle of the picture. All of it
 * is the village’s own paint, so the grass here is the grass outside.
 */

const filled = (colour: string): Look => (brush, x, y, width, height) => box(brush, colour, x, y, width, height)
const FOAM = filled(INK.I!)
const WET_SAND = filled(INK.a!)

/** How far the grass goes either way, at these heights. The land runs straight from each to the next. */
const COAST: [down: number, left: number, right: number][] = [
  [9, -45, 46],
  [22, -60, 62],
  [44, -68, 67],
  [72, -65, 60],
  [98, -72, 66],
  [122, -66, 71],
  [146, -60, 65],
  [168, -66, 66],
  [186, -70, 50],
  [204, -69, 36],
  [222, -60, 30],
  [242, -55, 34],
  [264, -58, 38],
  [284, -62, 28],
  [302, -60, 12],
]
const [TOP] = COAST[0]!
const [BOTTOM] = COAST.at(-1)!

/** The edges of the grass at a height, or of the nearest there is above and below the land. */
function coastAt(down: number): { left: number, right: number } {
  const y = Math.min(BOTTOM, Math.max(TOP, down))
  const after = Math.max(1, COAST.findIndex(([at]) => at >= y))
  const [fromY, fromLeft, fromRight] = COAST[after - 1]!
  const [toY, toLeft, toRight] = COAST[after]!
  const along = (y - fromY) / (toY - fromY)
  return { left: Math.round(fromLeft + (toLeft - fromLeft) * along), right: Math.round(fromRight + (toRight - fromRight) * along) }
}

/** The island in one sort of ground, this many pixels bigger all round than its grass. The corners are cut off. */
function island(brush: Brush, ground: Look, bigger: number, middle: number) {
  for (let y = TOP - bigger; y <= BOTTOM + bigger; y++) {
    const past = Math.max(TOP - y, y - BOTTOM, 0)
    const { left, right } = coastAt(y)
    ground(brush, middle + left - bigger + past, y, right - left + (bigger - past) * 2, 1)
  }
}

export function paintLand(brush: Brush, middle: number) {
  water(brush, 0, 0, MAP.width, MAP.height)
  island(brush, FOAM, 10, middle)
  island(brush, WET_SAND, 8, middle)
  island(brush, sand, 7, middle)
  island(brush, grass, 0, middle)
}

/** A bay in the bottom of the island, all sand, with the sea in the middle of it. */
export function paintBay(brush: Brush, middle: number) {
  for (const [ground, wide, tall] of [[sand, 34, 26], [WET_SAND, 21, 10], [FOAM, 19, 8], [water, 17, 6]] as const) {
    for (let row = 0; row < tall; row++) {
      const half = Math.round(wide * Math.sqrt(1 - ((tall - row - 0.5) / tall) ** 2))
      ground(brush, middle - half, MAP.height - tall + row, half * 2, 1)
    }
  }
}

type Way = [x: number, y: number][]

const WAYS: Way[] = [
  // The high street, and round behind it to the allotments and the station.
  [[-45, 152], [46, 152]],
  [[-18, 152], [-18, 84], [-32, 40]],
  // Up to the works, and on up the hill.
  [[18, 152], [18, 86], [36, 40]],
  // Down to your place, the quay and the pier.
  [[0, 152], [0, 208], [28, 226]],
  [[-40, 208], [0, 208]],
  [[0, 208], [-28, 270]],
]

export function paintWays(brush: Brush, middle: number) {
  for (const [colour, thick] of [[TONES.cream.dark, 7], [TONES.cream.shade, 5]] as const) {
    const half = Math.floor(thick / 2)
    for (const way of WAYS) {
      way.slice(1).forEach(([x, y], index) => {
        const [fromX, fromY] = way[index]!
        line(brush, colour, middle + fromX - half, fromY - half, middle + x - half, y - half, thick)
      })
    }
  }
}

/** The tram line from the high street to the quay. */
export function paintRails(brush: Brush, middle: number) {
  const [from, to, y] = [middle + 27, middle + 72, 166]
  for (let x = from + 1; x < to; x += 5)
    box(brush, TONES.iron.main, x, y - 1, 3, 6)
  box(brush, TONES.steel.main, from, y, to - from, 1)
  box(brush, TONES.steel.main, from, y + 3, to - from, 1)
}
