import type { Place } from './types'
import { canSort, isIn } from '@ld/little-fixing-core'
import { paintSortingTubs } from '../art/beach/tubs'
import { CHANDLERY_PICTURE, LAMP, paintBigReel, paintBikeForSale, paintCatsCoil, paintChandlery, paintChandleryLit, paintDovsCounter, paintLamp, paintLeftBoots, paintOilskins, paintPricedSheet, paintRule, paintStuffed, paintTinTower } from '../art/harbour/chandlery'
import { paintBarrel } from '../art/kit/harbour-things'
import { paintShelves } from '../art/kit/shelves'
import { catSprite } from './common'
import { through } from './harbour-helpers'
import { still } from './helpers'
import { takeTurns, untilMended } from './types'

/** Dov's chandlery. He has no plastic in here, except the handle, and the nylon, and the oilskins. */

const { left, top, width, height } = CHANDLERY_PICTURE
const picture = { x: -left, y: -top, width, height }
const hasHandle = isIn('reel-handle')
const WINDS = 7

export const chandlery: Place = {
  paint: paintChandlery,
  paintLit: paintChandleryLit,
  hasWayOutBelow: true,
  picture,
  bounds: picture,
  sprites: [
    { name: 'rule', x: 114, feet: -38, layer: 'floor', looks: { broken: () => paintRule(false), mended: () => paintRule(true) }, now: untilMended('reel-handle') },
    still('back-shelves', 130, 20, () => paintShelves({ wide: 60, kinds: ['tins', 'bottles', 'mixed'], tone: 'chestnut', salt: 4 })),
    {
      // He winds a yard off, looks at it, and has a think.
      name: 'reel',
      x: -3,
      feet: 32,
      part: 'reel-handle',
      looks: look => look === 'broken' ? paintBigReel(false) : paintBigReel(true, Number(look)),
      now: (moment) => {
        if (!hasHandle(moment.save))
          return 'broken'
        const along = through(moment, WINDS)
        return along !== null && along < 0.4 ? String(takeTurns(moment, 4, 0.17)) : '2'
      },
    },
    { name: 'counter', x: 112, feet: 64, looks: { plain: () => paintDovsCounter(false), nylon: () => paintDovsCounter(true) }, now: ({ save }) => hasHandle(save) ? 'nylon' : 'plain' },
    { name: 'oilskins', x: -2, feet: 66, looks: { hanging: () => paintOilskins(), dripping: () => paintOilskins(true) }, now: moment => takeTurns(moment, 5, 0.4) === 4 ? 'dripping' : 'hanging' },
    // For sale until it is yours.
    still('bike', 154, 66, paintBikeForSale, { now: ({ save }) => save.gear.includes('bike') ? null : 'plain' }),
    { name: 'sorting-tubs', x: 0, feet: 95, looks: { bare: () => paintSortingTubs(false), waiting: () => paintSortingTubs(true) }, now: ({ save }) => canSort(save) ? 'waiting' : 'bare' },
    still('coil', 43, 111, paintCatsCoil),
    { ...catSprite(46, 111.1), at: () => ({ x: 0, y: -4 }) },
    still('sheet', 146, 127, paintPricedSheet),
    { name: 'stuffed', x: 107, feet: 143, looks: { away: () => paintStuffed(), looking: () => paintStuffed(true) }, now: ({ you }) => you.x <= 8 && you.y >= 6 ? 'looking' : 'away' },
    still('barrel', 172, 143, () => paintBarrel('lid')),
    still('tins', 146, 143, paintTinTower),
    still('boots', 0, 143, paintLeftBoots),
    still('lamp', LAMP.x, LAMP.y + LAMP.drop + 10, paintLamp, { layer: 'over' }),
  ],
  glows: [
    { x: left + LAMP.x + 8, y: top - 6, reach: { x: 74, y: 76 } },
    { x: left + 30, y: top + 20, reach: { x: 60, y: 60 } },
    { x: left + 96, y: top + 96, reach: { x: 84, y: 56 } },
  ],
}
