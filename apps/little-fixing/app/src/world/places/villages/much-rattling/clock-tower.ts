import type { Moment, Place } from '../../types'
import { isRattling, isTrainOver } from '@ld/little-fixing-core'
import { CLOCK_TOWER_PICTURE, DIAL, FLOOR, paintClockTower, paintHandsBehind, paintOutsideLit, ROPE } from '../../../art/villages/much-rattling/clock-tower'
import { paintBell, paintBellRope, paintBoots, paintCalendar, paintLouvres, paintPhotograph, paintPigeons, paintTowerWindow, paintTrumpetTable, paintWeights, paintWorks } from '../../../art/villages/much-rattling/clock-tower-things'
import { picture } from '../../../art/paint'
import { isIn, still } from '../../harbour-helpers'
import { takeTurns, untilMended } from '../../types'
import { hasPads, rattles } from './trains'

/** Up the clock tower. Half of it moves because it is a clock, and the other half because of the trains. */

const { x, y, width, height } = CLOCK_TOWER_PICTURE

/** Against the wall behind you, on each floor. */
const back = (floor: number) => floor - 32

const HOUR = 60
/** Wound at six in the morning, and right down by midnight. */
const wound = ({ save: { minute } }: Pick<Moment, 'save'>) => String(Math.floor(Math.max(0, minute - 6 * HOUR) / (18 * HOUR) * 12) / 12)

export const clockTower: Place = {
  paint: paintClockTower,
  paintLit: () => picture(width, height, paintOutsideLit),
  picture: CLOCK_TOWER_PICTURE,
  bounds: CLOCK_TOWER_PICTURE,
  shakes: isRattling,
  sprites: [
    { name: 'louvres', layer: 'floor', x: 58, feet: 90, looks: paintLouvres, now: moment => isTrainOver(moment.save) ? String(takeTurns(moment, 2, 0.14)) : 'nothing' },
    { name: 'bell', part: 'bell-clapper-collar', x: 91, feet: 92, looks: { broken: () => paintBell(false), mended: () => paintBell(true) }, now: untilMended('bell-clapper-collar') },
    { name: 'pigeons', layer: 'floor', x: 158, feet: 76, looks: paintPigeons, now: moment => ['0', '1', 'neither', '1', '0', 'neither'][takeTurns(moment, 6, 0.55)]! },
    { name: 'hands', layer: 'floor', x: DIAL.x, feet: DIAL.y + DIAL.size, looks: paintHandsBehind, now: ({ save: { minute } }) => `${Math.floor(minute / HOUR) % 12}/${Math.floor(minute % HOUR / 15) * 15}` },
    {
      name: 'window',
      part: 'window-wedges',
      x: 68,
      feet: FLOOR.works - 42,
      looks: paintTowerWindow,
      now: moment => isIn('window-wedges')(moment.save) ? 'mended' : takeTurns(moment, 2, isRattling(moment.save) ? 0.08 : 0.2) ? 'right' : 'left',
    },
    { name: 'works', x: 93, feet: back(FLOOR.works) + 2, looks: turn => paintWorks(Number(turn)), now: moment => String(takeTurns(moment, 4, 1)) },
    { name: 'trumpet', part: 'ear-trumpet', x: 149, feet: back(FLOOR.works) + 2, looks: { broken: () => paintTrumpetTable(false), mended: () => paintTrumpetTable(true) }, now: untilMended('ear-trumpet') },
    still('calendar', 180, 188, paintCalendar, { layer: 'floor' }),
    { name: 'rope', part: 'bell-rope-guide', x: ROPE - 11, feet: 323, looks: paintBellRope, now: moment => `${isIn('bell-rope-guide')(moment.save) ? 'mended' : 'broken'}/${takeTurns(moment, 2, 0.8)}` },
    { name: 'weights', layer: 'floor', x: 44, feet: 322, looks: down => paintWeights(Number(down)), now: wound },
    { name: 'boots', x: 109, feet: back(FLOOR.hall) + 4, looks: { apart: () => paintBoots(false), together: () => paintBoots(true) }, now: ({ save }) => hasPads(save) ? 'together' : 'apart', at: rattles(2) },
    still('photograph', 128, 300, paintPhotograph, { layer: 'floor' }),
  ],
  glows: [
    { x: 120 - x, y: 60 - y, reach: { x: 84, y: 60 } },
    { x: 118 - x, y: 190 - y, reach: { x: 100, y: 64 } },
    { x: 100 - x, y: 320 - y, reach: { x: 100, y: 60 } },
  ],
}
