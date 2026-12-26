import type { Light, Save } from '@ld/little-fixing-core'
import type { Sky } from '../art/works/windows'
import type { Moment, Place, Sprite } from './types'
import { DAY_STARTS, monthOf, rules } from '@ld/little-fixing-core'
import { AISLE, BAYS, BELT, CANTEEN, GEAR, HILL_DOOR, PASSAGE, WINDOW, WINDOWS, WORKS_PICTURE } from '../art/works/shape'
import { paintGlass, paintPatch, paintShaft } from '../art/works/windows'

/**
 * The light in Unit 4. With nothing mended there is what comes in at the windows, and one lamp somebody left on over the
 * old gear. Every bay you buy and every part you fit lights its own corner, and lifts the whole place a little.
 */

type Test = (save: Save) => boolean

export const isIn = (part: string): Test => save => save.fitted[part] !== undefined
/** The first bay, and the first two, and all three. */
export const hasBay = [
  (save: Save) => save.place.startsWith('works'),
  (save: Save) => save.place === 'works-2' || save.place === 'works-3',
  (save: Save) => save.place === 'works-3',
] as const satisfies Test[]

const LIT: Test[] = [...hasBay, isIn('pattern-drawer-pulls'), isIn('skylight-catch'), isIn('canteen-urn-tap'), isIn('belt-roller'), isIn('telescope-focus-knob')]

/** How much of the works is lit, from 0 to 1. */
export const howLit = (save: Save) => LIT.filter(isLit => isLit(save)).length / LIT.length

/** The colour of the dark in here, a part of whatever it is outside. It is never too dark to see where you are going. */
const GLOOM = [0.46, 0.5, 0.82]
const DARKEST = [96, 104, 184]

export function worksLight(save: Save, { colour, lamps }: Light): Light {
  const lit = howLit(save)
  return {
    colour: colour.map((outside, part) => {
      const gloom = Math.max(outside * GLOOM[part]!, DARKEST[part]!)
      return Math.round(gloom + (Math.max(outside, gloom) - gloom) * lit)
    }) as Light['colour'],
    // The lamps are for the dark in here as much as for the night.
    lamps: Math.max(lamps, 1 - lit * 0.6),
    shadows: 1,
  }
}

const { left, top } = WORKS_PICTURE
function pool(x: number, y: number, across: number, down: number, when?: Test): Place['glows'][number] {
  return { x: left + x, y: top + y, reach: { x: across, y: down }, ...(when ? { when } : {}) }
}

export const worksGlows: Place['glows'] = [
  // Left on. Nobody says by whom.
  pool(GEAR.x, 262, 96, 66),
  // Behind the letters over the inside door.
  pool(GEAR.x, 118, 88, 30, hasBay[0]),
  ...BAYS.flatMap(({ x, wide }, bay) => [
    pool(x + wide / 2, 24, wide / 2 + 18, 64, hasBay[bay]),
    pool(x + wide / 2, 120, wide / 2 + 14, 72, hasBay[bay]),
  ]),
  pool(680, 112, 60, 44, hasBay[2]),
  pool(44, 54, 64, 50, isIn('pattern-drawer-pulls')),
  pool(100, 56, 70, 62, isIn('pattern-drawer-pulls')),
  pool(HILL_DOOR.x + 11, 8, 34, 28, isIn('telescope-focus-knob')),
  pool(PASSAGE.x + 26, 78, 48, 66, isIn('skylight-catch')),
  ...CANTEEN.tables.map(x => pool(x + 32, 320, 74, 60, isIn('canteen-urn-tap'))),
  pool(CANTEEN.x + 80, CANTEEN.floor - 14, 78, 34, isIn('canteen-urn-tap')),
  pool(BELT.x + 50, BELT.feet, 84, 56, isIn('belt-roller')),
  pool(BELT.x + 160, BELT.feet, 84, 56, isIn('belt-roller')),
]

/**
 * What is behind the glass. It is old and thick, so the works is half an hour late to get light, and turns half way from
 * each light to the next: in May, half past five for the dusk and eight o’clock for the night.
 */
export function windowsAt({ minute, day }: Save): Sky {
  const { firstLight = DAY_STARTS, orangeFrom, roseFrom, blueFrom } = rules.daylight[monthOf(day)]
  if (minute < firstLight + 30 || minute >= (roseFrom + blueFrom) / 2)
    return 'night'
  return minute >= (orangeFrom + roseFrom) / 2 ? 'dusk' : 'day'
}

/** The beams show in the dark, and are lost in the light once there is some. */
const fades = ({ save }: Moment) => 1 - howLit(save) * 0.65

export const daylight: Sprite[] = [
  ...WINDOWS.map((x, index): Sprite => ({
    name: `glass-${index}`,
    sheet: 'glass',
    isLit: true,
    x,
    feet: WINDOW.y + WINDOW.tall,
    looks: (look) => {
      const [sky, salt] = look.split('/')
      return paintGlass(sky as Sky, Number(salt))
    },
    now: ({ save }) => `${windowsAt(save)}/${x}`,
  })),
  ...WINDOWS.map((x, index): Sprite => ({
    name: `shaft-${index}`,
    sheet: 'shaft',
    isLit: true,
    x: x + 2,
    feet: WINDOW.y + 8 + 190,
    looks: look => paintShaft(look as Sky),
    now: ({ save }) => windowsAt(save),
    alpha: fades,
  })),
  // Where it lands: along the aisle from the back windows, and in the hall from the ones over the street door.
  ...[...WINDOWS.slice(1, -1).map(x => ({ x: x + 50, feet: AISLE.y + 40 })), { x: 18, feet: 344 }, { x: 160, feet: 360 }, { x: 520, feet: 364 }].map(({ x, feet }, index): Sprite => ({
    name: `patch-${index}`,
    sheet: 'patch',
    layer: 'floor',
    x,
    feet,
    looks: look => paintPatch(look as Sky),
    now: ({ save }) => windowsAt(save),
    alpha: () => 0.34,
  })),
]
