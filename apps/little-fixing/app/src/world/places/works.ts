import type { RoomId, Save } from '@ld/little-fixing-core'
import type { Place } from './types'
import { paintWorks } from '../art/works/ground'
import { SHELF, WORKS_PICTURE } from '../art/works/shape'
import { catSprite, finishSprites, shelfSprite } from './common'
import { baySprites } from './works-bays'
import { daylight, worksGlows, worksLight } from './works-light'
import { roomSprites } from './works-rooms'

const { left, top, width, height } = WORKS_PICTURE
const picture = { x: -left, y: -top, width, height }

const isYourWorkshop = (save: Save) => save.place.startsWith('works')

/** Unit 4. The map it goes with is in the core, and the same things are in the same places. */
const unitFour: Place = {
  paint: paintWorks,
  picture,
  bounds: picture,
  hasWayOutBelow: true,
  sprites: [
    ...daylight,
    ...roomSprites,
    ...baySprites,
    shelfSprite(SHELF.x, SHELF.feet, isYourWorkshop),
    ...finishSprites(SHELF.x, SHELF.feet, isYourWorkshop),
    catSprite(525, 334),
  ],
  glows: worksGlows,
  light: worksLight,
}

export const works = { works: unitFour } satisfies Partial<Record<RoomId, Place>>
