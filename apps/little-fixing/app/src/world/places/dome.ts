import type { SkyTime } from '../art/hill/dome-roof'
import type { Moment, Place, Sprite } from './types'
import { hasGotRound, isIn } from '@ld/little-fixing-core'
import { DOME_PICTURE, FLOOR_LAMP, MAP_LAMP, paintDome, paintDomeLit, paintPlinth, SLIT, WALL_LAMP } from '../art/hill/dome'
import { paintBigTelescope, paintShaft, paintSlit, paintSlitCloud, paintSlitStars, paintWheel } from '../art/hill/dome-roof'
import { paintBook, paintClocks, paintCups, paintDrawerOut, paintPostcards, paintStarMap } from '../art/hill/dome-things'
import { paintCooker, paintKettle, paintSteam, paintUnits } from '../art/kit/cookery'
import { paintBed, paintSettee } from '../art/kit/furniture'
import { paintFloorLamp } from '../art/kit/lamps'
import { turnsWith } from './backwards'
import { catSprite } from './common'
import { seeThrough } from './harbour-helpers'
import { still } from './helpers'
import { isDusk, isGold, isNight, looping } from './hill-helpers'
import { takeTurns } from './types'

/** Inside the dome. Once the wheel is in, the way through the roof comes round, and the telescope with it. */

const { left, top, width, height } = DOME_PICTURE
const picture = { x: -left, y: -top, width, height }

const hasWheel = isIn('dome-wheel')
const hasPins = isIn('star-map-pins')

/** The slit is over by the map until the wheel is in, and then it comes round to where you are standing. */
const STUCK = 188
const ROUND = 74
const slitX = ({ save }: Pick<Moment, 'save'>) => ({ x: hasWheel(save) ? 0 : STUCK - ROUND, y: 0 })
const slit = { x: ROUND, feet: SLIT.y + SLIT.tall + 2, at: slitX }
const outside = (time: SkyTime, alpha: Sprite['alpha']): Sprite => ({ name: `sky-${time}`, ...slit, layer: 'floor', looks: { plain: () => paintSlit(time) }, alpha })

const shaft: Pick<Sprite, 'x' | 'feet' | 'looks' | 'now' | 'at'> = {
  x: ROUND + 4,
  feet: SLIT.y + 178,
  looks: { right: () => paintShaft(true), left: () => paintShaft(false) },
  now: ({ save }) => hasWheel(save) ? 'right' : 'left',
  at: ({ save }) => ({ x: hasWheel(save) ? 0 : STUCK - ROUND - 58, y: 0 }),
}

const roof: Sprite[] = [
  outside('day', () => 1),
  { name: 'cloud', ...slit, layer: 'floor', ...looping(paintSlitCloud, 26, 1.1, ({ lamps }) => lamps === 0), alpha: ({ save, isCalm }) => isCalm ? 0 : 1 - isGold({ save }) },
  outside('gold', isGold),
  outside('dusk', isDusk),
  outside('night', isNight),
  { name: 'stars', ...slit, isLit: true, alpha: isNight, looks: paintSlitStars, now: moment => hasWheel(moment.save) ? `left/${takeTurns(moment, 8, 3)}` : 'right/0' },
  // What comes through it, down to the floor: daylight, and then moonlight.
  { name: 'daylight', ...shaft, layer: 'over', alpha: ({ save }) => 0.13 * (1 - isNight({ save })) },
  { name: 'moonlight', ...shaft, isLit: true, alpha: ({ save }) => 0.1 * isNight({ save }) },
]

const cups = ({ save }: Moment) => hasGotRound('star-map-pins')(save) ? '4' : save.seen.includes('meeting-ida') ? '3' : '1'

const kitchen: Sprite[] = [
  { name: 'cups', x: 2, feet: 2, layer: 'floor', looks: count => paintCups(Number(count)), now: cups, at: () => ({ x: 0, y: 4 }) },
  still('units', 0, 49, () => paintUnits({ wide: 50, tone: 'teal', sink: 26 })),
  still('kettle', 5, 49.1, paintKettle, { at: () => ({ x: 0, y: -31 }) }),
  still('cooker', 52, 49, () => paintCooker({ pan: 'coral' })),
  { name: 'steam', x: 60, feet: 6, layer: 'over', ...looping(paintSteam, 3, 0.6) },
]

const mending: Sprite[] = [
  { name: 'wheel', x: 78, feet: 15, part: 'dome-wheel', looks: paintWheel, now: (moment) => {
    if (!hasWheel(moment.save))
      return 'broken'
    // A push, and then it thinks about it.
    return moment.now % 6 < 1.6 ? String(turnsWith('dome-wheel', moment, 4, 0.2)) : '0'
  } },
  { name: 'star-map', x: 198, feet: 12, layer: 'floor', part: 'star-map-pins', looks: paintStarMap, now: moment => hasPins(moment.save) ? String(takeTurns(moment, 4, 1.8)) : 'broken', at: () => ({ x: 0, y: 4 }) },
]

const furniture: Sprite[] = [
  still('plinth', 126, 98, paintPlinth, { layer: 'floor' }),
  // It leans one way and then the other, and you can see yourself through it whichever side of it you are behind.
  { name: 'telescope', x: 93, feet: 104, alpha: seeThrough(8, 10, [0, 1, 2, 3]), looks: { left: () => paintBigTelescope('left'), right: () => paintBigTelescope('right') }, now: ({ save }) => hasWheel(save) ? 'left' : 'right' },
  { name: 'clocks', x: 149, feet: -6, layer: 'floor', looks: minute => paintClocks(Number(minute)), now: ({ save }) => String(Math.floor(save.minute / 5) * 5) },
  still('postcards', 0, 113, paintPostcards),
  // The cat is in the drawer, on top of nine years of Mondays.
  still('drawer', 32, 113, paintDrawerOut),
  { ...catSprite(32, 111.9), at: () => ({ x: 3, y: -11 }) },
  still('armchair', 190, 97, () => paintSettee({ seats: 1, tone: 'coral', cushion: 'yellow', throwOver: 'navy' })),
  still('book', 189, 97.1, paintBook, { at: () => ({ x: 0, y: -14 }) }),
  still('floor-lamp', FLOOR_LAMP.x, FLOOR_LAMP.feet, () => paintFloorLamp({ tone: 'yellow' })),
  still('bed', 238, 113, () => paintBed({ blanket: 'navy' })),
]

export const dome: Place = {
  paint: paintDome,
  paintLit: paintDomeLit,
  picture,
  bounds: picture,
  hasWayOutBelow: true,
  sprites: [...roof, ...mending, ...kitchen, ...furniture],
  glows: [
    { x: left + WALL_LAMP.x + 5, y: top + WALL_LAMP.y + 16, reach: { x: 72, y: 56 } },
    { x: left + MAP_LAMP.x + 10, y: top + MAP_LAMP.y + 26, reach: { x: 54, y: 46 } },
    { x: left + FLOOR_LAMP.x + 8, y: top + FLOOR_LAMP.feet - 18, reach: { x: 66, y: 50 } },
    { x: left + 64, y: top + 34, reach: { x: 52, y: 36 } },
  ],
}
