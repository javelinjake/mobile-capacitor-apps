import type { Place } from '../../types'
import { isIn } from '@ld/little-fixing-core'
import { paintLampOnAFlex } from '../../../art/insides/flex'
import { MILL_LAMP, MILL_PICTURE, paintBroom, paintChurn, paintMill, paintMillLit, paintOldCalendar, paintSacks, paintShaft, paintStones, paintTwoCups, paintWorks, WORKS_FRAMES } from '../../../art/villages/nether-creak/mill'
import { turnsWith } from '../../backwards'
import { still } from '../../helpers'
import { isGearIn, isTurning, sinceMorning, withTheWheel } from './goes-round'

/** Inside the mill: nothing moves, and then everything does. */

const { left, top, width, height } = MILL_PICTURE
const picture = { x: -left, y: -top, width, height }
const areTalking = isIn('flag-clips')

export const mill: Place = {
  paint: paintMill,
  paintLit: paintMillLit,
  hasWayOutBelow: true,
  picture,
  bounds: picture,
  sprites: [
    { name: 'shaft', layer: 'floor', breaksWith: 'mill-wheel', x: 50, feet: -46, looks: turn => paintShaft(Number(turn)), now: moment => isTurning(moment.save) ? String(turnsWith('mill-wheel', moment, 4, 0.1)) : '0' },
    { name: 'works', part: 'mill-wheel', x: -1, feet: 19, looks: paintWorks, now: moment => isGearIn(moment.save) ? withTheWheel(WORKS_FRAMES, 0.12, 'still/0')(moment) : 'broken/0' },
    { name: 'stones', breaksWith: 'mill-wheel', x: 78, feet: 18, looks: paintStones, now: withTheWheel(2, 0.2, 'still/0') },
    { name: 'calendar', layer: 'floor', x: 226, feet: -20, looks: { crossed: () => paintOldCalendar(false), jam: () => paintOldCalendar(true) }, now: moment => sinceMorning('flag-clips')(moment) ? 'jam' : 'crossed' },
    { name: 'churn', part: 'butter-churn', x: 156, feet: 80, looks: paintChurn, now: moment => !isIn('butter-churn')(moment.save) ? 'broken' : isTurning(moment.save) ? `going/${turnsWith('butter-churn', moment, 4, 0.22)}` : 'mended/0' },
    { name: 'table', x: 47, feet: 80, looks: { one: () => paintTwoCups(false), two: () => paintTwoCups(true) }, now: ({ save }) => areTalking(save) ? 'two' : 'one' },
    { name: 'sacks', x: 206, feet: 112, looks: { corn: () => paintSacks(false), flour: () => paintSacks(true) }, now: moment => sinceMorning('mill-wheel')(moment) ? 'flour' : 'corn' },
    still('broom', 1, 94, paintBroom),
    still('lamp', MILL_LAMP.x, MILL_LAMP.y + MILL_LAMP.drop + 10, () => paintLampOnAFlex({ tone: 'coral', drop: MILL_LAMP.drop }), { layer: 'over' }),
  ],
  glows: [
    { x: left + MILL_LAMP.x + 8, y: top + 56, reach: { x: 84, y: 66 } },
    { x: left + 160, y: top + 20, reach: { x: 80, y: 70 } },
    { x: left + 190, y: top + 104, reach: { x: 74, y: 54 } },
  ],
}
