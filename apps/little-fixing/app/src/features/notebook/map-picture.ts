import type { AreaId, NearbyId, Save } from '@ld/little-fixing-core'
import type { Dress } from '@/world/art/kit/months'
import type { Brush } from '@/world/art/paint'
import { TONES } from '@/world/art/kit/colours'
import { asItIs, wearing } from '@/world/art/kit/months'
import { box, CORAL, picture, YELLOW } from '@/world/art/paint'
import { paintPlayer, PERSON } from '@/world/art/people'
import { dressOf } from '@/world/dress'
import { paintAllotments, paintBeach, paintBoat, paintHarbour, paintHouse, paintLighthouse, paintObservatory, paintPier, paintStation, paintTram, paintTree, paintWorks } from './map-buildings'
import { paintBay, paintLand, paintRails, paintWays } from './map-land'
import { BEACH, MAP, SPOTS } from './map-layout'

/** The whole village, painted small: open places bright, shut ones in the shade, and you. */
export interface MapLook {
  /** Everywhere you can go. The rest is in the shade. */
  open: readonly AreaId[]
  /** Where you are standing. Nowhere on it, when you are down the line. */
  here: NearbyId | 'beach' | null
  /** The tram runs. */
  hasTram: boolean
  /** The station clock has both its hands. */
  hasClock: boolean
  isLit: boolean
  /** The month and the weather, which are the same on here as they are outside. */
  dress: Dress
  /** The beach is there: from the second week or so of anybody’s May. */
  hasBeach: boolean
}

/** What the map and the strips under it wear. Nothing on them is any different for being later in the month. */
export const mapDress = (save: Save): Dress => ({ ...dressOf('street', save), day: 1 })

const MIDDLE = MAP.width / 2
/** How deep the shade is, from the edge of it inwards, and how many pixels each step is. */
const SHADES = [0.35, 0.7, 1]
const SOFT = 5

const TREES: [x: number, y: number][] = [[0, 34], [-60, 72], [4, 74], [-1, 100], [62, 72], [56, 128], [-56, 138], [60, 148], [-62, 192], [4, 272], [6, 300]]

function paint(brush: Brush, { open, here, hasTram, hasClock, isLit, hasBeach }: MapLook) {
  paintLand(brush, MIDDLE)
  paintWays(brush, MIDDLE)
  if (hasTram)
    paintRails(brush, MIDDLE)
  if (hasBeach)
    paintBay(brush, MIDDLE + BEACH.x)

  const at = (place: NearbyId) => [MIDDLE + SPOTS[place].x, SPOTS[place].y] as const
  paintObservatory(brush, ...at('observatory'))
  paintStation(brush, ...at('station'), hasClock)
  for (const [x, y] of TREES.filter(([, y]) => !hasBeach || y < 300))
    paintTree(brush, MIDDLE + x, y)
  paintAllotments(brush, ...at('allotments'))
  paintWorks(brush, ...at('works'))

  const [street, ground] = at('street')
  paintHouse(brush, street - 25, ground, { roof: 'walnut', wall: 'cream', door: TONES.blue.main })
  paintHouse(brush, street, ground - 1, { roof: 'coral', wall: 'blue' })
  paintHouse(brush, street + 25, ground, { roof: 'teal', wall: 'mint', door: CORAL })
  if (hasTram)
    paintTram(brush, MIDDLE + 48, 169)

  paintHouse(brush, ...at('home'), { roof: 'navy', wall: 'brick', door: YELLOW, width: 28 })
  paintHarbour(brush, ...at('harbour'))
  paintBoat(brush, MIDDLE + 74, 244)
  paintPier(brush, ...at('pier'))
  paintLighthouse(brush, ...at('lighthouse'), isLit)
  if (hasBeach)
    paintBeach(brush, MIDDLE + BEACH.x, BEACH.y)

  shade(brush, open, hasBeach)
  if (!here)
    return
  const { you } = here === 'beach' ? BEACH : SPOTS[here]
  brush.drawImage(asItIs(paintPlayer).down.stand, MIDDLE + you.x - PERSON.width / 2, you.y - PERSON.height)
}

interface Place { x: number, y: number }

/** How far it is to the nearest of these. Going up or down counts for more, because the map is taller than it is wide. */
function nearest(places: readonly Place[], x: number, y: number): number {
  let least = Number.POSITIVE_INFINITY
  for (const place of places)
    least = Math.min(least, (place.x - x) ** 2 * 0.6 + (place.y - y) ** 2)
  return Math.sqrt(least)
}

/** Everywhere nearer to a shut place than to an open one goes into the shade, in three steps like the light of a lamp. */
function shade(brush: Brush, open: readonly AreaId[], hasBeach: boolean) {
  const middles = (isOpen: boolean) => Object.entries(SPOTS)
    .filter(([id]) => open.includes(id as AreaId) === isOpen)
    .map(([, { x, y }]) => ({ x: MIDDLE + x, y: y - 12 }))
  const [lit, shut] = [[...middles(true), ...(hasBeach ? [{ x: MIDDLE + BEACH.x, y: BEACH.y }] : [])], middles(false)]
  const stepAt = (x: number, y: number) => {
    const deep = nearest(lit, x, y) - nearest(shut, x, y)
    return SHADES.findLastIndex((_, step) => deep > step * SOFT)
  }
  brush.save()
  brush.globalCompositeOperation = 'multiply'
  for (let y = 0; y < MAP.height; y++) {
    let from = 0
    let step = stepAt(0, y)
    for (let x = 1; x <= MAP.width; x++) {
      const next = x < MAP.width ? stepAt(x, y) : -1
      if (next === step && x < MAP.width)
        continue
      if (step >= 0) {
        brush.globalAlpha = SHADES[step]!
        box(brush, TONES.plum.light, from, y, x - from, 1)
      }
      from = x
      step = next
    }
  }
  brush.restore()
}

let last: { key: string, url: string } | null = null

/** The map as a picture address. Painted again only when something on it has changed. */
export function mapUrl(look: MapLook): string {
  const key = JSON.stringify(look)
  if (last?.key !== key)
    last = { key, url: wearing(look.dress, () => picture(MAP.width, MAP.height, brush => paint(brush, look))).toDataURL() }
  return last.url
}
