import type { RoomId, Save } from '@ld/little-fixing-core'
import type { Moment, Place, Sprite } from './types'
import { rooms } from '@ld/little-fixing-core'
import { paintTideline } from '../art/beach/ground'
import { TIDELINE_PICTURE, WALL, WALL_ENDS } from '../art/beach/layout'
import { paintTidelineSea, WAVE_SECONDS, WAVES } from '../art/beach/sea'
import { paintDinghy, paintGroyne, paintOldBoat, paintStones, paintTideBoard } from '../art/beach/things'
import { paintCrab } from '../art/harbour/boats'
import { paintFence } from '../art/kit/fences'
import { paintLifebelt } from '../art/kit/harbour-things'
import { paintSignpost, paintStreetLamp, streetLampGlow, streetLampLit } from '../art/kit/street-things'
import { picture } from '../art/paint'
import { paintBuoy, paintSailingBoat, paintSailingBoatLit } from '../art/street/beach'
import { paintDeckchair } from '../art/street/things'
import { gulls } from './beach-gulls'
import { sandbank } from './beach-sandbank'
import { catSprite } from './common'
import { bobs, whileIt } from './harbour-helpers'
import { still } from './helpers'
import { takeTurns } from './types'
import { washedUp } from './washed-up'

/** The beach along from the high street. The sandbank is in `beach-sandbank.ts`. */

const { left, top, width, height } = TIDELINE_PICTURE
const SEA_BOTTOM = height - top

/** Along the promenade, over the wall. */
const LAMPS = [30, 142, 254, 366].map(x => ({ x, feet: 4 }))
/** By the way up to the harbour, and so nobody has to find it in the dark. */
const PATH_LAMP = { x: 614, feet: 56 }

/** Seconds for the sailing boat to go by, a long way out. */
const CROSSING = 130
const passing = ({ now, isCalm }: Pick<Moment, 'now' | 'isCalm'>) => isCalm ? { x: 0, y: 0 } : { x: Math.round((1.15 - ((now / CROSSING + 0.45) % 1) * 1.3) * width - 340), y: Math.round(Math.sin(now * 1.2)) }

/** Nobody leaves a crab in charge of a pool and expects him to keep still. */
const sidles = ({ now, isCalm }: Pick<Moment, 'now' | 'isCalm'>) => isCalm ? { x: 0, y: 0 } : { x: [0, 3, 6, 6, 9, 5, 2, 0][Math.floor(now / 0.7) % 8]!, y: 0 }

const isHarbourOpen = (save: Save) => !rooms.tideline.doors.find(({ to }) => to.room === 'harbour')!.shut?.(save)

const sprites: Sprite[] = [
  {
    name: 'sea',
    layer: 'floor',
    x: -left,
    feet: SEA_BOTTOM,
    looks: Object.fromEntries(Array.from({ length: WAVES }, (_, frame) => [String(frame), () => paintTidelineSea(frame)])),
    now: moment => String(takeTurns(moment, WAVES, WAVE_SECONDS)),
  },
  still('railings', -left, WALL.top + 4, () => paintFence('seafront', left + WALL_ENDS)),
  ...LAMPS.map(({ x, feet }, index) => still(`lamp-${index}`, x, feet, paintStreetLamp, { sheet: 'lamp' })),
  still('lamp-path', PATH_LAMP.x, PATH_LAMP.feet, paintStreetLamp, { sheet: 'lamp' }),
  still('lifebelt', 196, WALL.top + 5, paintLifebelt),
  still('path-sign', 516, 62, () => paintSignpost([{ words: 'Harbour', way: 'right' }]), { now: whileIt(isHarbourOpen) }),
  still('tide-board', 78, 80, paintTideBoard),
  still('deckchair', 148, 96, paintDeckchair),
  still('old-boat', 286, 97, paintOldBoat),
  still('stones', 368, 95, paintStones),
  still('groyne', 207, 220, paintGroyne),
  still('far-groyne', 431, 220, paintGroyne, { sheet: 'groyne' }),
  catSprite(529, 94),
  still('dinghy', 490, 206, paintDinghy, { at: bobs(1.6) }),
  { name: 'crab', x: 624, feet: 160, looks: { one: () => paintCrab(0), two: () => paintCrab(1) }, now: moment => takeTurns(moment, 2, 0.35) === 0 ? 'one' : 'two', at: sidles },
  still('buoy', 120, 262, paintBuoy, { at: bobs(1.1) }),
  { name: 'boat', x: 340, feet: 276, looks: { one: () => paintSailingBoat(0), two: () => paintSailingBoat(1) }, now: moment => takeTurns(moment, 2, 0.5) === 0 ? 'one' : 'two', at: passing },
  { ...still('boat-lit', 340, 276, paintSailingBoatLit), isLit: true, at: passing },
  ...gulls,
  ...washedUp('tideline'),
]

const tideline: Place = {
  paint: paintTideline,
  paintLit: () => picture(width, height, brush => [...LAMPS, PATH_LAMP].forEach(({ x, feet }) => streetLampLit(brush, x + left, feet + top))),
  picture: { x: -left, y: -top, width, height },
  bounds: { x: -left, y: -top, width, height },
  sprites,
  glows: [
    ...LAMPS.map(({ x, feet }) => streetLampGlow(x + left, feet + top)),
    // What gets over the wall lies on the sand.
    ...LAMPS.map(({ x }) => ({ x: x + 7 + left, y: 88 + top, reach: { x: 66, y: 34 } })),
    streetLampGlow(PATH_LAMP.x + left, PATH_LAMP.feet + top),
  ],
}

export const beach = { tideline, sandbank } satisfies Partial<Record<RoomId, Place>>
