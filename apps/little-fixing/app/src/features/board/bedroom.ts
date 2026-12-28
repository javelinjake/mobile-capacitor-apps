import type { Save } from '@ld/little-fixing-core'
import type { Sprite } from '@/world/places/types'
import { BEDTIME, hasComeRound, isCatIn, lightAt, monthOf } from '@ld/little-fixing-core'
import { windowInNight } from '@/world/art/kit/windows'
import { CREAM, picture, stamp } from '@/world/art/paint'
import { paintAsleep } from '@/world/art/people'
import { glowsNow, seenBy } from '@/world/cracked'
import { places } from '@/world/places'
import { catSprite } from '@/world/places/common'
import { takeTurns } from '@/world/places/types'
import { setStill } from '@/world/still'

/** Your bedroom for the page at the bed: at night with you asleep in it, and by day as it is, with the bed made. */

/** However early you go up, it is dark once you are asleep, and as blue as this in every month. */
const NIGHT = lightAt(23 * 60, 'May')
/** Your head on the pillow, from the bed’s own tile. */
const PILLOW = { x: 8, feet: 31 }
const RUG = { x: 50, feet: 70 }
/** A small z and a smaller one, on their way up. */
const SNORES = [{ x: 27, y: 12 }, { x: 34, y: 4 }]

const BIG_Z = ['CCCCC', '...C.', '..C..', '.C...', 'CCCCC']
const SMALL_Z = ['CCCC', '..C.', '.C..', 'CCCC']
const paintSnore = (rows: string[]) => picture(rows[0]!.length, rows.length, brush => stamp(brush, rows, { C: CREAM }))

/** Where the window’s corner is in the picture of the room, which has a daytime sea in it. */
const WINDOW = { x: 44, y: 10, width: 36, height: 30 }
const paintNightWindow = () => picture(WINDOW.width, WINDOW.height, brush => windowInNight(brush, 0, 0, { curtains: 'coral' }))
const RAIL_HANGS = { from: 9, falls: 0.2 }
/** With the curtain on the floor there is more of the night, and the rail is hanging down across the corner of it. */
function paintBareWindow() {
  return picture(WINDOW.width, WINDOW.height, (brush) => {
    windowInNight(brush, 0, 0)
    for (let x = 0; x < WINDOW.width; x++)
      brush.clearRect(x, 0, 1, Math.max(0, RAIL_HANGS.from - Math.round(x * RAIL_HANGS.falls)))
    brush.clearRect(WINDOW.width - 6, 0, 6, WINDOW.height)
  })
}

const asleep: Sprite = { name: 'asleep', ...PILLOW, looks: { plain: paintAsleep } }
const snores = SNORES.map(({ x, y }, index): Sprite => ({
  name: `snore-${index}`,
  x,
  feet: y,
  isLit: true,
  looks: { plain: () => paintSnore([BIG_Z, SMALL_Z][index]!) },
  // One, then both, then a breath in.
  now: moment => moment.isCalm || takeTurns(moment, 4, 0.8) > index ? 'plain' : null,
}))

/** Paints the room at a moment, with your own printers on the desk and whatever they are making. */
export function setBedroom(now: Save) {
  const { minute, day } = now
  const { bedroom } = places
  const isLate = minute >= BEDTIME
  const light = isLate ? NIGHT : lightAt(minute, monthOf(day))
  // Mended, it is shut for the night, and there is no window to see.
  const curtain = 'curtain-rail-end'
  const isShut = seenBy(curtain, now).fitted[curtain] !== undefined
  const paintWindow = !isShut && hasComeRound(now, curtain) ? paintBareWindow : paintNightWindow
  // With a flap of its own to come in by, it has the end of the bed. Until then it has the rug, and nobody asks how.
  const hasCat = isCatIn(now) || bedroom.sprites.some(({ name }) => name === 'cat')
  const window: Sprite = { name: 'night-sky', x: bedroom.picture.x + WINDOW.x, feet: bedroom.picture.y + WINDOW.y + WINDOW.height, isLit: true, looks: { plain: paintWindow } }
  const inBed = isLate ? [...(isShut ? [] : [window]), asleep, ...snores] : []
  const paint = setStill({ ...bedroom, glows: glowsNow(bedroom, now), sprites: [...bedroom.sprites, ...inBed, ...(hasCat ? [] : [catSprite(RUG.x, RUG.feet)])] }, light)
  return (brush: CanvasRenderingContext2D, save: Save, at: number, isCalm: boolean) =>
    paint(brush, { save, now: at, isCalm, lamps: light.lamps, you: { x: 0, y: 0 } })
}
