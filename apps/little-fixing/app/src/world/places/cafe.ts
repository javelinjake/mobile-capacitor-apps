import type { Save } from '@ld/little-fixing-core'
import type { Moment, Place } from './types'
import { answerTo, hasCracked, hasGotRound, isDone, isIn, village } from '@ld/little-fixing-core'
import { CAFE_LAMP, CAFE_PICTURE, paintBackCounter, paintCafe, paintCafeLamp, paintCafeLit, paintCornerTable, paintCupHeap, paintCupsUp, paintHighChair, paintJet, paintLowCakeCase, paintSaucer, paintSteamer, paintSun, paintSunitasCounter, paintTeaTable, paintUmbrellas, TALLER } from '../art/insides/cafe'
import { paintChair } from '../art/kit/furniture'
import { paintHousePlant } from '../art/kit/small-things'
import { catSprite } from './common'
import { seeThrough, through } from './harbour-helpers'
import { still } from './helpers'
import { takeTurns, untilMended } from './types'

/** The Chipped Mug. The steam goes everywhere until it has a knob, and after that only when you come close. */

const { left, top, width, height } = CAFE_PICTURE
const picture = { x: -left, y: -top, width, height }
const hasKnob = isIn('steam-tap-knob')
const hasInes = hasGotRound('suitcase-wheel')
const hasMrsLall = hasGotRound('music-box-key')

const PUFFS = 4
/** Out of the side with the pliers on: a second of it, and then it gets its breath back. */
function escaping(moment: Moment, seconds: number): string | null {
  const along = through(moment, seconds)
  return along === null || along > 0.4 ? null : String(Math.min(PUFFS - 1, Math.floor(along * 10)))
}
const isNear = ({ you }: Pick<Moment, 'you'>) => Math.abs(you.x - 6.5) <= 2 && you.y <= 5
/** Nobody has to touch it. */
const isByCorner = ({ you }: Pick<Moment, 'you'>) => you.x >= 9 && you.y >= 6
const SWAYS = [0, 1, 0, -1]

/** Whether Sunita has the tall feet on her corner table, and so a tall chair to go with it. */
const isTall = (save: Save) => isDone(village, save, 'table-foot') && !hasCracked(village, save, 'table-foot') && answerTo(save, 'wobbly-table') === 'tall'

export const cafe: Place = {
  paint: paintCafe,
  paintLit: paintCafeLit,
  hasWayOutBelow: true,
  picture,
  bounds: picture,
  // High enough to see a face over the notebook, however tall the table under it is, and over the teapot.
  seats: { writing: save => isTall(save) ? 10 + TALLER : 10, table: 8 },
  sprites: [
    still('sun', 8, 52, paintSun, { layer: 'floor', alpha: ({ lamps }) => 1 - lamps }),
    still('back-counter', 112, 19, paintBackCounter),
    {
      name: 'cups',
      x: 113,
      feet: 19.1,
      part: 'cup-hooks',
      looks: look => look === 'up' ? paintCupsUp() : paintCupHeap(Number(look)),
      now: moment => isIn('cup-hooks')(moment.save) ? 'up' : String(SWAYS[takeTurns(moment, SWAYS.length, 0.8)]),
    },
    still('counter', 96, 64, paintSunitasCounter),
    { name: 'coffee', x: 95, feet: 64.1, part: 'steam-tap-knob', looks: { broken: () => paintSteamer(false), mended: () => paintSteamer(true) }, now: untilMended('steam-tap-knob'), at: () => ({ x: 0, y: -28 }) },
    {
      name: 'steam',
      x: 127,
      feet: 64.2,
      breaksWith: 'steam-tap-knob',
      looks: puff => paintJet(Number(puff)),
      now: moment => hasKnob(moment.save) ? isNear(moment) ? escaping(moment, 1.6) : null : escaping(moment, 2.2),
      at: () => ({ x: 0, y: -44 }),
    },
    { name: 'steam-too', x: 97, feet: 64.2, breaksWith: 'steam-tap-knob', looks: puff => paintJet(Number(puff)), now: moment => hasKnob(moment.save) ? null : escaping({ ...moment, now: moment.now + 1.1 }, 2.2), at: () => ({ x: 0, y: -56 }) },
    { name: 'tea-table', x: 16, feet: 97, alpha: seeThrough(1, 3, [4]), looks: { crumbs: () => paintTeaTable(false), tidy: () => paintTeaTable(true) }, now: ({ save }) => hasMrsLall(save) ? 'tidy' : 'crumbs' },
    still('tea-chair', 33, 79, () => paintChair({ facing: 'down', seat: 'coral' })),
    {
      name: 'corner-table',
      x: 162,
      feet: 128,
      part: 'table-foot',
      alpha: seeThrough(10, 12, [6]),
      looks: {
        'left': () => paintCornerTable({ hasInes: false, down: 'left' }),
        'right': () => paintCornerTable({ hasInes: false, down: 'right' }),
        'steady': () => paintCornerTable({ hasInes: true }),
        'level': () => paintCornerTable({ hasInes: false, feet: 'level' }),
        'tall': () => paintCornerTable({ hasInes: false, feet: 'tall' }),
        'level-hers': () => paintCornerTable({ hasInes: true, feet: 'level' }),
        'tall-hers': () => paintCornerTable({ hasInes: true, feet: 'tall' }),
      },
      now: (moment) => {
        // Sunita's side quest gives it feet of its own, for good.
        const feet = moment.save.fitted['table-foot'] && answerTo(moment.save, 'wobbly-table')
        if (feet)
          return hasInes(moment.save) ? `${feet}-hers` : feet
        return hasInes(moment.save) ? 'steady' : isByCorner(moment) && takeTurns(moment, 2, 0.35) ? 'right' : 'left'
      },
    },
    { name: 'corner-chair', x: 177, feet: 111, looks: { low: () => paintChair({ facing: 'down', tone: 'chestnut', seat: 'teal' }), high: paintHighChair }, now: ({ save }) => isTall(save) ? 'high' : 'low' },
    still('saucer', 50, 143, paintSaucer, { layer: 'floor' }),
    catSprite(30, 143),
    still('umbrellas', 126, 143, paintUmbrellas),
    still('plant', -1, 143, () => paintHousePlant('tall', 'blue')),
    still('lamp', CAFE_LAMP.x, CAFE_LAMP.y + CAFE_LAMP.drop + 10, paintCafeLamp, { layer: 'over' }),
    // The cakes have a light of their own, so you can see what is left from across the road.
    still('cakes-lit', 151, 37, paintLowCakeCase, { isLit: true }),
  ],
  glows: [
    { x: left + 152, y: top + 16, reach: { x: 96, y: 84 } },
    { x: left + CAFE_LAMP.x + 8, y: top + 70, reach: { x: 72, y: 60 } },
    { x: left + 176, y: top + 104, reach: { x: 60, y: 50 } },
  ],
}
