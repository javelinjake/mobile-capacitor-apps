import type { Moment, Place } from './types'
import { hasGotRound, isHoldingIt, isIn, wrenIsAsleep } from '@ld/little-fixing-core'
import { FLATS_PICTURE, paintFireBucket, paintFlats, paintFlatsLit, paintNewel } from '../art/insides/flats'
import { paintAlarmClocks, paintCatsCushion, paintDevsBed, paintDevsLaundry, paintDigger, paintDoorbell, paintEmptyMat, paintMusicDrawer, paintSuitcaseGarden, paintToastUnit, paintTwoBicycles, paintWalkingWasher, paintWrensBed } from '../art/insides/flats-things'
import { paintSettee } from '../art/kit/furniture'
import { paintHousePlant } from '../art/kit/small-things'
import { paintBath } from '../art/kit/wash-things'
import { catSprite } from './common'
import { through, whileIt } from './harbour-helpers'
import { still } from './helpers'
import { takeTurns } from './types'

/** The flats: four homes with the fronts off, if you count the bicycles'. */

const { left, top, width, height } = FLATS_PICTURE
const picture = { x: -left, y: -top, width, height }
const isDone = { digger: isIn('digger-wheel'), washer: isIn('washing-machine-foot'), box: isIn('music-box-key'), bell: isIn('belt-roller') }
/** What a night does: Dev has slept in his bed, and Wren has gone home and started mending. */
const hasSlept = hasGotRound('washing-machine-foot')
const hasStarted = hasGotRound('star-map-pins')

const WALK = { seconds: 12, far: 20 }
/** Out into the hall in four goes, a lie down, and all the way back again. */
function walked(moment: Pick<Moment, 'now' | 'isCalm'>): { far: number, isShaking: boolean } {
  const along = through(moment, WALK.seconds)
  if (along === null)
    return { far: WALK.far - 4, isShaking: false }
  const there = along < 0.5 ? along * 2 : (1 - along) * 2
  const goes = there * 4
  const part = Math.min(1, (goes % 1) * 1.6)
  return { far: Math.round((Math.floor(goes) + part) / 4 * WALK.far), isShaking: goes < 4 && part < 1 }
}

/** What is under it, and whether she is in it. */
function wrensBed(look: string) {
  const [under, ...inIt] = look.split(' ')
  const wren = inIt.join(' ')
  return paintWrensBed(under === 'mended', wren === 'asleep' || wren === 'holding it' ? wren : undefined)
}

const isRinging = ({ now, isCalm }: Pick<Moment, 'now' | 'isCalm'>) => !isCalm && now % 7 > 6.2

export const flats: Place = {
  paint: paintFlats,
  paintLit: paintFlatsLit,
  hasWayOutBelow: true,
  picture,
  bounds: picture,
  sprites: [
    // Marta and Wren's.
    still('bath', 1, 17, () => paintBath({ panelTone: 'yellow' })),
    {
      name: 'digger',
      x: 15,
      feet: 40,
      part: 'digger-wheel',
      looks: look => look === 'away' ? paintEmptyMat() : look === 'broken' ? paintDigger({ isMended: false }) : paintDigger({ isMended: true, scoop: Number(look) }),
      now: moment => isHoldingIt(moment.save) ? 'away' : isDone.digger(moment.save) ? String([0, 0, 0, 1, 2, 1][takeTurns(moment, 6, 0.3)]) : 'broken',
    },
    { name: 'doorbell', x: 47, feet: 17, looks: { pieces: () => paintDoorbell(false), whole: () => paintDoorbell(true) }, now: ({ save }) => isDone.bell(save) ? 'whole' : 'pieces' },
    { name: 'wrens-bed', x: 79, feet: 51, looks: wrensBed, now: ({ save }) => `${hasStarted(save) ? 'mended' : 'broken'} ${isHoldingIt(save) ? 'holding it' : wrenIsAsleep(save) ? 'asleep' : 'empty'}` },
    still('suitcase', -2, 62, paintSuitcaseGarden),
    // Mrs Lall's.
    still('lalls-chair', 136, 31, () => paintSettee({ tone: 'pink', cushion: 'cream' })),
    {
      name: 'music-box',
      x: 192,
      feet: 18,
      part: 'music-box-key',
      looks: look => paintMusicDrawer(look === 'broken' ? { hasKey: false } : { hasKey: true, frame: Number(look) }),
      now: moment => isDone.box(moment.save) ? String(takeTurns(moment, 2, 0.6)) : 'broken',
    },
    still('lalls-plant', 207, 63, () => paintHousePlant('tall', 'wine')),
    // The landing.
    still('fire-bucket', 0, 95, paintFireBucket),
    still('newel-left', 139, 137, paintNewel),
    still('newel-right', 172, 137, paintNewel, { sheet: 'newel-left' }),
    // Dev's.
    { name: 'devs-bed', x: 1, feet: 191, looks: { made: () => paintDevsBed(false), slept: () => paintDevsBed(true) }, now: ({ save }) => hasSlept(save) ? 'slept' : 'made' },
    { name: 'clocks', x: 47, feet: 146, looks: { quiet: () => paintAlarmClocks(), ringing: () => paintAlarmClocks(true) }, now: moment => isRinging(moment) && takeTurns(moment, 2, 0.08) ? 'ringing' : 'quiet' },
    { name: 'toast', x: 80, feet: 147, looks: { up: () => paintToastUnit(true), down: () => paintToastUnit(false) }, now: moment => (through(moment, 9) ?? 0) < 0.6 ? 'up' : 'down' },
    {
      // It walks. It gets as far as the bicycles, has a lie down, and thinks better of it.
      name: 'washer',
      x: 97,
      feet: 176,
      part: 'washing-machine-foot',
      looks: (look) => {
        const [foot, frame] = look.split('/')
        return paintWalkingWasher({ hasFoot: foot === 'mended', frame: Number(frame) })
      },
      now: moment => `${isDone.washer(moment.save) ? 'mended' : 'broken'}/${isDone.washer(moment.save) || walked(moment).isShaking ? takeTurns(moment, 2, 0.22) : 0}`,
      at: (moment) => {
        if (isDone.washer(moment.save))
          return { x: 0, y: 0 }
        const { far, isShaking } = walked(moment)
        return { x: far, y: isShaking ? -takeTurns(moment, 2, 0.09) : 0 }
      },
    },
    still('laundry', 125, 175, paintDevsLaundry, { breaksWith: 'washing-machine-foot', now: whileIt(isDone.washer) }),
    // The hall.
    still('bicycles', 177, 145, paintTwoBicycles),
    still('cushion', 188, 176, paintCatsCushion),
    { ...catSprite(190, 175.9), feet: 176.1, at: () => ({ x: 0, y: -4 }) },
  ],
  glows: [
    { x: left + 63, y: top - 20, reach: { x: 76, y: 74 } },
    { x: left + 172, y: top + 10, reach: { x: 74, y: 66 } },
    { x: left + 135, y: top + 116, reach: { x: 70, y: 66 } },
    { x: left + 200, y: top + 160, reach: { x: 60, y: 46 } },
    { x: left + 62, y: top + 140, reach: { x: 44, y: 40 } },
  ],
}
