import type { Save } from '@ld/little-fixing-core'
import type { Place, Sprite } from './types'
import { BENCHES, GARAGE_PICTURE, paintDoorLight, paintGarage, paintGarageInsideLit, paintSeedTrays } from '../art/home/garage'
import { paintCar, paintSpider, paintTyreBed } from '../art/home/projects'
import { paintBoxes, paintSpools } from '../art/kit/small-things'
import { catSprite, finishSprites, printerSprites, shelfSprite } from './common'
import { takeTurns } from './types'

/** The garage: four printers, a car, and a spider who was here first. */

const isYourWorkshop = (save: Save) => save.place === 'garage'
const { back, island, wide, feet } = BENCHES

/** Two bays on each bench, three tiles wide, which is room for a large one. */
const printers = [back, back, island, island].flatMap(({ x, y }, slot) =>
  printerSprites(slot, x + 3 + (slot % 2) * (wide / 2), y + feet, isYourWorkshop))

const trays = [back, island].map(({ x, y }, index): Sprite => ({
  name: `trays-${index}`,
  sheet: 'trays',
  x: x + 2,
  feet: y + feet - 1,
  looks: { plain: paintSeedTrays },
  now: ({ save }) => isYourWorkshop(save) ? null : 'plain',
}))

/** Down a bit, and up a bit. It has all day. */
const THREADS = [18, 19, 20, 21, 20, 19]

const { left, top, width, height } = GARAGE_PICTURE
const picture = { x: -left, y: -top, width, height }

export const garage: Place = {
  paint: paintGarage,
  paintLit: paintGarageInsideLit,
  hasWayOutBelow: true,
  picture,
  bounds: picture,
  sprites: [
    { name: 'daylight', layer: 'floor', x: 66, feet: 144, looks: { plain: paintDoorLight }, alpha: ({ lamps }) => 1 - lamps },
    ...printers,
    ...trays,
    shelfSprite(64, 17, isYourWorkshop),
    ...finishSprites(64, 17, isYourWorkshop),
    { name: 'car', x: 0, feet: 114, looks: { plain: paintCar } },
    // Up on the roof of the car, which is the warmest place in here and the hardest to be moved from.
    { ...catSprite(30, 62), layer: 'over' },
    { name: 'spider', layer: 'over', x: 5, feet: -26, looks: name => paintSpider(Number(name)), now: moment => String(THREADS[takeTurns(moment, THREADS.length, 0.5)]!), at: ({ now, isCalm }) => ({ x: 0, y: THREADS[takeTurns({ now, isCalm }, THREADS.length, 0.5)]! - 18 }) },
    { name: 'tyre', x: 0, feet: 143, looks: { plain: paintTyreBed } },
    { name: 'spools', x: 157, feet: 143, looks: { plain: () => paintSpools(['TPU', 'PLA', 'PETG']) } },
    { name: 'boxes', x: 173, feet: 143.5, looks: { plain: paintBoxes } },
  ],
  glows: [
    // One long light over the lot, and the glow of the benches.
    { x: left + 60, y: top - 10, reach: { x: 150, y: 124 } },
    { x: left + 144, y: top, reach: { x: 66, y: 40 } },
    { x: left + 144, y: top + 76, reach: { x: 80, y: 46 } },
    // The lamp over the sign, coming in at the door.
    { x: left + 88, y: top + 146, reach: { x: 70, y: 44 } },
  ],
}
