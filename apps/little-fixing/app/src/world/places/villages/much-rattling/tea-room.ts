import type { Moment, Place } from '../../types'
import { isIn, isRattling } from '@ld/little-fixing-core'
import { paintLampOnAFlex } from '../../../art/insides/flex'
import { paintSteam } from '../../../art/kit/cookery'
import { paintStool } from '../../../art/kit/furniture'
import { paintBarometer, paintBeltedDresser, paintBoxesOfTea, paintCupRail, paintGoodTeapot, paintHatStand, paintHildasCounter, paintHomework, paintSmallPot, paintStove, paintTeacup, paintTeaRoom, paintTeaRoomLit, paintWindowTable, TEA_LAMP, TEA_ROOM_PICTURE } from '../../../art/villages/much-rattling/tea-room'
import { seeThrough } from '../../harbour-helpers'
import { still } from '../../helpers'
import { takeTurns } from '../../types'
import { hasPads, rattles } from './trains'

/** The tea room. Whatever is not strapped in is on its way to the edge. */

const { left, top, width, height } = TEA_ROOM_PICTURE
const picture = { x: -left, y: -top, width, height }

/** Cups that are walking: there and back along the rail, a pixel at a time, and in a hurry on the hour. */
const WALKS = [0, 1, 2, 3, 2, 1]
const walking = (moment: Moment) => String(WALKS[takeTurns(moment, WALKS.length, isRattling(moment.save) ? 0.12 : 0.9)])

/** How far across its table the cup has got: all the way, between breakfast and four o'clock. Then somebody turns it round. */
function across({ save: { minute } }: Pick<Moment, 'save'>): number {
  const day = 8 * 60
  return Math.round((minute + day) % day / day * 22)
}

export const teaRoom: Place = {
  paint: paintTeaRoom,
  paintLit: paintTeaRoomLit,
  hasWayOutBelow: true,
  picture,
  bounds: picture,
  shakes: isRattling,
  seats: { tea: 7, homework: 7 },
  sprites: [
    { name: 'stove', x: 78, feet: 18, looks: hot => paintStove(Number(hot)), now: moment => String(takeTurns(moment, 4, 1.6)) },
    { name: 'steam', layer: 'over', x: 82, feet: -28, looks: frame => paintSteam(Number(frame)), now: moment => String(takeTurns(moment, 2, 0.5)), at: moment => ({ x: [0, 18, 1, 19][takeTurns(moment, 4, 1.6)]!, y: takeTurns(moment, 4, 1.6) > 1 ? 7 : 0 }) },
    { name: 'cup-rail', part: 'cup-rail-caps', x: 111, feet: 19, looks: paintCupRail, now: moment => isIn('cup-rail-caps')(moment.save) ? `mended/${isRattling(moment.save) ? takeTurns(moment, 2, 0.12) : 0}` : `broken/${walking(moment)}`, at: () => ({ x: 0, y: 0 }) },
    { name: 'dresser', x: 176, feet: 20, looks: { belted: () => paintBeltedDresser(false), trying: () => paintBeltedDresser(true) }, now: ({ save }) => hasPads(save) ? 'trying' : 'belted' },
    still('boxes', 128, 31, paintBoxesOfTea),
    still('counter', 80, 64, paintHildasCounter),
    still('small-pot', 90, 64.1, paintSmallPot, { at: () => ({ x: 12, y: -26 }) }),
    { name: 'teapot', part: 'teapot-lid-ring', x: 123, feet: 64.2, looks: paintGoodTeapot, now: moment => isIn('teapot-lid-ring')(moment.save) ? 'mended' : takeTurns(moment, 2, isRattling(moment.save) ? 0.09 : 0.35) ? 'up' : 'down', at: () => ({ x: 0, y: -21 }) },
    still('window-table', 12, 63.6, paintWindowTable, { alpha: seeThrough(1, 2, [2]) }),
    { name: 'teacup', x: 15, feet: 63.7, looks: { plain: paintTeacup }, at: moment => ({ x: (hasPads(moment.save) ? 11 : across(moment)) + rattles(3)(moment).x, y: -18 }) },
    still('tea-stool', 50, 63.8, () => paintStool({ seat: 'coral' })),
    still('homework', 12, 111.6, paintHomework, { alpha: seeThrough(1, 2, [5]) }),
    still('homework-stool', 50, 111.8, () => paintStool({ seat: 'yellow' })),
    { name: 'hats', x: 188, feet: 113, looks: { colander: () => paintHatStand(true), hats: () => paintHatStand(false) }, now: ({ save }) => hasPads(save) ? 'hats' : 'colander', at: rattles(5) },
    { name: 'barometer', x: 207, feet: 65, looks: turn => paintBarometer(Number(turn)), now: ({ save }) => String(hasPads(save) ? 1 : Math.floor(save.minute % 60 / 7.5)) },
    still('lamp', TEA_LAMP.x, TEA_LAMP.y + TEA_LAMP.drop + 10, () => paintLampOnAFlex({ tone: 'coral', drop: TEA_LAMP.drop }), { layer: 'over' }),
  ],
  glows: [
    { x: left + 130, y: top + 20, reach: { x: 96, y: 80 } },
    { x: left + TEA_LAMP.x + 8, y: top + 60, reach: { x: 72, y: 62 } },
    { x: left + 160, y: top + 104, reach: { x: 64, y: 50 } },
  ],
}
