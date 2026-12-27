import type { ScaleLook } from '../art/insides/post-office'
import type { Moment, Place } from './types'
import { hasGotRound, isIn } from '@ld/little-fixing-core'
import { IDAS_HOLE, paintFlatParcel, paintIdasPost, paintIdasStick, paintKettleCorner, paintMarrowCup, paintParcelScale, paintPatsCounter, paintPenDesk, paintPile, paintPostcards, paintPostLamp, paintPostOffice, paintPostOfficeLit, paintSacks, POST_LAMP, POST_OFFICE_PICTURE } from '../art/insides/post-office'
import { paintSteam } from '../art/kit/cookery'
import { paintSettee } from '../art/kit/furniture'
import { catSprite } from './common'
import { through, whileIt } from './harbour-helpers'
import { still } from './helpers'
import { takeTurns } from './types'

/** The post office. The scale is all over the counter until it has feet, and the pile leans until everything is weighed. */

const { left, top, width, height } = POST_OFFICE_PICTURE
const picture = { x: -left, y: -top, width, height }
const hasFeet = isIn('parcel-scale-feet')
const isIdaDown = isIn('walking-stick-foot')

/** Along the counter and back, turning as it goes: how far, and which way it faces. It is still for most of it. */
const SLIDES: readonly { x: number, look: ScaleLook }[] = [
  { x: 6, look: 'back' },
  { x: 6, look: 'back' },
  { x: 9, look: 'side' },
  { x: 14, look: 'front' },
  { x: 14, look: 'front' },
  { x: 14, look: 'front' },
  { x: 8, look: 'side' },
  { x: 1, look: 'back' },
  { x: 1, look: 'back' },
  { x: 3, look: 'side' },
]
const slide = (moment: Pick<Moment, 'now' | 'isCalm'>) => SLIDES[takeTurns(moment, SLIDES.length, 0.7)]!
const SWAYS = [0, 1, 2, 1]

export const postOffice: Place = {
  paint: paintPostOffice,
  paintLit: paintPostOfficeLit,
  hasWayOutBelow: true,
  picture,
  bounds: picture,
  sprites: [
    { name: 'idas-post', layer: 'floor', x: IDAS_HOLE.x, feet: IDAS_HOLE.feet, looks: { waiting: () => paintIdasPost(false), collected: () => paintIdasPost(true) }, now: ({ save }) => isIdaDown(save) ? 'collected' : 'waiting' },
    still('marrow-cup', 160, -34, paintMarrowCup, { layer: 'floor', now: whileIt(save => save.seen.includes('fitz-cup')) }),
    still('kettle', 160, 20, paintKettleCorner),
    { name: 'steam', x: 164, feet: 20.1, looks: { 0: () => paintSteam(0), 1: () => paintSteam(1) }, now: moment => String(takeTurns(moment, 2, 0.4)), at: () => ({ x: 0, y: -46 }) },
    {
      name: 'pile',
      x: -2,
      feet: 40,
      looks: look => paintPile(look === 'straight' ? { isStraight: true } : { isStraight: false, sway: Number(look) }),
      now: moment => hasGotRound('parcel-scale-feet')(moment.save) ? 'straight' : String(SWAYS[takeTurns(moment, SWAYS.length, 0.9)]),
    },
    still('flat-parcel', 12, 49, paintFlatParcel),
    { ...catSprite(14, 48.1), at: () => ({ x: 0, y: -5 }) },
    still('counter', 48, 64, paintPatsCounter),
    {
      // Up on the counter, so it is drawn from the counter's feet.
      name: 'scale',
      x: 98,
      feet: 64.1,
      part: 'parcel-scale-feet',
      looks: look => paintParcelScale(look as ScaleLook),
      now: (moment) => {
        if (!hasFeet(moment.save))
          return slide(moment).look
        const along = through(moment, 5)
        return along !== null && along > 0.9 ? 'nudged' : 'level'
      },
      at: moment => ({ x: hasFeet(moment.save) ? 8 : slide(moment).x, y: -30 }),
    },
    still('armchair', 152, 63, () => paintSettee({ tone: 'teal', cushion: 'yellow' })),
    still('stick', 182, 65, paintIdasStick, { breaksWith: 'walking-stick-foot', now: whileIt(isIdaDown) }),
    still('pen', 0, 95, paintPenDesk),
    { name: 'postcards', x: 29, feet: 143, looks: { stocked: () => paintPostcards(false), sold: () => paintPostcards(true) }, now: ({ save }) => hasGotRound('lens-gear')(save) ? 'sold' : 'stocked' },
    { name: 'sacks', x: 144, feet: 143, looks: { three: () => paintSacks(true), two: () => paintSacks(false) }, now: ({ save }) => isIn('tram-lever')(save) ? 'two' : 'three' },
    still('lamp', POST_LAMP.x, POST_LAMP.y + POST_LAMP.drop + 10, paintPostLamp, { layer: 'over' }),
  ],
  glows: [
    { x: left + POST_LAMP.x + 8, y: top + 6, reach: { x: 96, y: 88 } },
    { x: left + 176, y: top - 6, reach: { x: 56, y: 60 } },
    { x: left + 88, y: top + 112, reach: { x: 84, y: 52 } },
  ],
}
