import type { Moment, Place, Sprite } from '../../types'
import { isStandingStill } from '@ld/little-fixing-core'
import { CAFE_PICTURE, LAMPS, paintCafe, paintCafeChair, paintCafeLamp, paintCafeLampLit, paintCafeLit, paintCafeStove, paintCafeTable, paintCoatHooks, paintCocoaUrn, paintCups, paintKettle, paintMarble, paintMarbleStool, paintPicnicBox, paintStools, paintViewCard } from '../../../art/villages/great-wobbling/cafe'
import { still } from '../../harbour-helpers'
import { takeTurns, untilMended } from '../../types'
import { sinceMorning } from '../nether-creak/goes-round'
import { hangsAt, slides } from './leans'

/** Inside The Spirit Level. The tables are screwed to the floor. Nobody thought of the chairs. */

const { left, top, width, height } = CAFE_PICTURE
const picture = { x: -left, y: -top, width, height }

const chair = (name: string, x: number, feet: number): Sprite => still(name, x, feet, paintCafeChair, { sheet: 'chair', at: slides(9) })

export const cafe: Place = {
  paint: paintCafe,
  paintLit: paintCafeLit,
  hasWayOutBelow: true,
  picture,
  bounds: picture,
  sprites: [
    { name: 'coats', part: 'coat-hooks', x: 11, feet: 15, looks: paintCoatHooks, now: moment => `${untilMended('coat-hooks')(moment)}/${untilMended('coat-hooks')(moment) === 'mended' ? hangsAt(moment) : 0}`, at: () => ({ x: 0, y: -2 }) },
    { name: 'view-card', layer: 'floor', x: 65, feet: -16, looks: { alone: () => paintViewCard(false), both: () => paintViewCard(true) }, now: moment => sinceMorning('picnic-box-latch')(moment) ? 'both' : 'alone' },
    { name: 'urn', part: 'cocoa-tap', x: 98, feet: 18.1, looks: paintCocoaUrn, now: moment => untilMended('cocoa-tap')(moment) === 'broken' ? 'broken' : takeTurns(moment, 9, 0.6) === 8 ? 'pouring' : 'shut', at: () => ({ x: 0, y: -24 }) },
    { name: 'cups', x: 127, feet: 18.2, looks: paintCups, now: hangsAt, at: () => ({ x: 0, y: -42 }) },
    { name: 'picnic-box', part: 'picnic-box-latch', x: 160, feet: 18.1, looks: paintPicnicBox, now: moment => sinceMorning('picnic-box-latch')(moment) ? 'been' : untilMended('picnic-box-latch')(moment), at: () => ({ x: 0, y: -20 }) },
    { name: 'stools', x: 208, feet: 15.5, looks: { one: () => paintStools(1), two: () => paintStools(2) }, now: moment => sinceMorning('picnic-box-latch')(moment) ? 'two' : 'one' },
    chair('chair-0', 14, 74),
    chair('chair-1', 65, 78),
    still('table', 31, 80, () => paintCafeTable('laid')),
    chair('chair-2', 158, 78),
    chair('chair-3', 209, 74),
    still('other-table', 175, 80, () => paintCafeTable('names')),
    { name: 'marble-stool', x: 111, feet: 80, looks: { plain: () => paintMarbleStool(false), sure: () => paintMarbleStool(true) }, now: ({ save }: Moment) => isStandingStill(save) ? 'sure' : 'plain' },
    { name: 'marble', x: 118, feet: 80.1, looks: { plain: paintMarble }, at: moment => ({ x: slides(4)(moment).x, y: -22 }) },
    { name: 'stove', x: 235, feet: 80, looks: paintCafeStove, now: moment => String(takeTurns(moment, 2, 0.7)) },
    { name: 'kettle', x: 236, feet: 80.1, looks: paintKettle, now: moment => isStandingStill(moment.save) ? 'sitting' : hangsAt(moment), at: moment => ({ x: 0, y: isStandingStill(moment.save) ? -29 : -31 }) },
    ...LAMPS.flatMap(({ x, y }, index): Sprite[] => [
      { name: `lamp-${index}`, sheet: 'lamp', layer: 'over', x, feet: y + 6, looks: paintCafeLamp, now: hangsAt, at: () => ({ x: 0, y: -22 }) },
      { name: `lamp-${index}-lit`, sheet: 'lamp-lit', isLit: true, x, feet: y + 6, looks: paintCafeLampLit, now: hangsAt, at: () => ({ x: 0, y: -22 }) },
    ]),
  ],
  glows: [
    ...LAMPS.map(({ x }) => ({ x: left + x + 9, y: top + 20, reach: { x: 92, y: 72 } })),
    { x: left + 246, y: top + 70, reach: { x: 50, y: 40 } },
  ],
}
