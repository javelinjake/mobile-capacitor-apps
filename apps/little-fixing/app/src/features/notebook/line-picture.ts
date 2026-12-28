import type { VillageId } from '@ld/little-fixing-core'
import type { Dress } from '@/world/art/kit/months'
import type { Brush } from '@/world/art/paint'
import { TONES } from '@/world/art/kit/colours'
import { grass } from '@/world/art/kit/ground'
import { asItIs, wearing } from '@/world/art/kit/months'
import { flowers, paintHedge } from '@/world/art/kit/nature'
import { box, outlined, picture, PLUM } from '@/world/art/paint'
import { paintPlayer, PERSON } from '@/world/art/people'
import { MAP } from './map-layout'
import { villagesOnTheMap } from './villages'

/** The line past the station, a village at a time: as wide as the map above it, so a wider page only shows more of the fields. */
export const STRIP = { width: MAP.width, height: 86 }
const GROUND = 62
const RAILS = 72

export interface StripLook {
  id: VillageId
  /** Until you have been there it is in the shade, like anywhere else you have not been. */
  hasBeen: boolean
  isHere: boolean
  /** The month and the weather, the same as on the map above it. */
  dress: Dress
}

function paint(brush: Brush, { id, hasBeen, isHere }: StripLook) {
  const { width, height } = STRIP
  const middle = width / 2
  grass(brush, 0, 0, width, height)
  flowers(brush, 0, 4, width, 50)
  villagesOnTheMap[id](brush, middle, GROUND)
  box(brush, TONES.plum.main, 0, RAILS - 2, width, 11)
  for (let sleeper = 1; sleeper < width; sleeper += 7)
    box(brush, TONES.walnut.shade, sleeper, RAILS - 1, 4, 9)
  for (const rail of [RAILS + 1, RAILS + 5])
    box(brush, TONES.steel.main, 0, rail, width, 1)
  if (hasBeen)
    railcar(brush, middle + 44, RAILS + 6)
  // Hedges come in whole bushes, so this is one more than fits.
  brush.drawImage(paintHedge(width + 16), 0, height - 9)
  if (!hasBeen)
    inTheShade(brush)
  if (isHere)
    brush.drawImage(asItIs(paintPlayer).down.stand, middle + 22 - PERSON.width / 2, GROUND + 7 - PERSON.height)
}

/** Where it stops. */
function railcar(brush: Brush, x: number, ground: number) {
  outlined(brush, TONES.green.shade, x - 12, ground - 12, 25, 11)
  box(brush, TONES.cream.main, x - 11, ground - 11, 23, 5)
  for (const pane of [-9, -3, 3, 8])
    box(brush, TONES.blue.light, x + pane, ground - 10, 3, 3)
  for (const wheel of [x - 8, x + 5])
    box(brush, PLUM, wheel, ground - 2, 4, 3)
}

function inTheShade(brush: Brush) {
  brush.save()
  brush.globalCompositeOperation = 'multiply'
  box(brush, TONES.plum.light, 0, 0, STRIP.width, STRIP.height)
  brush.restore()
}

export const drawStrip = (look: StripLook) => wearing(look.dress, () => picture(STRIP.width, STRIP.height, brush => paint(brush, look)))

const painted = new Map<string, string>()

/** One village’s strip as a picture address. It has a few looks a month, so all of them are kept. */
export function stripUrl(look: StripLook): string {
  const key = JSON.stringify(look)
  if (!painted.has(key))
    painted.set(key, drawStrip(look).toDataURL())
  return painted.get(key)!
}
