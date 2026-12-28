import type { Month, Planted, Weather } from '@ld/little-fixing-core'
import { howFarOn } from '@ld/little-fixing-core'
import { CORAL, dyed } from '../paint'

/**
 * What each month does to the greens, the leaves, the ground, the water and the stone.
 *
 * Every drawing outdoors is written in May’s colours, and stays that way. Other months are a dye: while a place is being
 * painted, `box` swaps each of May’s colours for this month’s. So a new drawing in the usual greens has twelve months for
 * nothing, and May, which has no dye, is exactly what was drawn.
 */

/** What a place is wearing: all a picture can ask about the day it is painted for. */
export interface Dress {
  month: Month
  weather: Weather
  /** 1 to 7: how far through the month it is. A snowman does not last. */
  day: number
  /** Up on the hill the white stays. Indoors only what is out of the window changes. */
  where: 'outdoors' | 'high' | 'indoors'
}

/** What was drawn first, and what everything not painted for a day of its own still wears. */
export const MAY: Dress = { month: 'May', weather: 'dry', day: 1, where: 'outdoors' }

/** May’s colours, by what they are the colour of. The first of each is the main one, and the rest move with it. */
const MAYS = {
  grass: ['#79C267', '#93D67D', '#5FA952', '#68B358', '#6DB85C', '#4F9A4A', '#B9E89F', '#8ACB72', '#549A4B', '#A5DE8C', '#4F8F5A', '#3F7A4C', '#7FB26B', '#3D7A54', '#6FB866', '#93D47F'],
  /** Round trees, bushes, and the leaves on whatever grows in a bed. */
  leaves: ['#2F8A57', '#48B06E', '#7FD48E', '#1F6B45'],
  /** Fruit trees, stalks, and anything the sun has been at. */
  lime: ['#5B9A3F', '#7FBB55', '#B4E07F', '#3F732E', '#A9D977', '#A5CC6A', '#6FA648', '#4F7F36'],
  /** They keep their leaves, so they hardly change. */
  pines: ['#2C7A60', '#419B78', '#80CDA6', '#1D5646', '#2A6154', '#34735F'],
  /** The fields you see from the hill, and the far side of the bay. */
  far: ['#8CC58C', '#7EBB86', '#9BCB88', '#B4CF8C', '#C9CB8E', '#86BF93', '#5B9A78', '#55A055', '#4F9560', '#4B8B66', '#4A846C'],
  sand: ['#F3DDA6', '#E2C684', '#FFF0C8', '#E6CC8C', '#EBDDAF'],
  sea: ['#3FA3C4', '#3796B8', '#5FBBD6', '#6DB7D2', '#4FA3C6', '#3E93BB'],
  /** Behind the wall it is deeper. */
  harbour: ['#2F749C', '#28658B', '#408EB4'],
  /** Flags and kerbs. */
  stone: ['#CFC4B8', '#D5CBC0', '#CABEB1', '#C2B6A9', '#DAD1C6', '#B9ADA0', '#D9CFC0', '#C2B6A6', '#E9E1D4'],
  quay: ['#B7ADBC', '#BCB3C1', '#B1A7B7', '#CAC1CC', '#A299A8', '#C6BCCB'],
  cobbles: ['#837D90', '#8C8698', '#6F697C', '#9A92A4', '#706C84', '#787590', '#696680', '#57536B'],
  path: ['#E8D3A6', '#EBDAB2', '#E4CD9B', '#CDB380', '#D2C5AC', '#DED2BC', '#C2B498'],
  soil: ['#7A4F30', '#94633E', '#694226', '#5F3B23', '#A97750'],
  /** The sky over the hill, from the top down. */
  sky: ['#A7DBF4', '#8CCBEF', '#99D3F2', '#B7E3F6', '#C8EBF7', '#DAF2F7', '#94D0EF', '#79BFE8', '#86C8EC', '#A3D8F2', '#B4E0F4', '#C6E9F6', '#D9F1F8'],
} as const

type Dye = keyof typeof MAYS
/** The main colour of each. What is left out is as it is in May. */
type Colours = Partial<Record<Dye, string>>

const COLOURS: Record<Month, Colours> = {
  May: {},
  // Deeper.
  June: { grass: '#5DB45A', leaves: '#1F7A4A', lime: '#478B38', far: '#74BA7C', sea: '#38A6CC', sky: '#9ED9F7' },
  // The green is going out of the grass.
  July: { grass: '#A9C45C', leaves: '#2C7C44', lime: '#6C9838', far: '#A9C67A', sand: '#F8DF9C', sea: '#2FAACB', harbour: '#2A7CA6', stone: '#D8CBB4', quay: '#C2B5B6', path: '#EFD8A2', sky: '#97D9FA' },
  // Nobody has seen it rain, except on the bank holiday.
  August: { grass: '#D0BC66', leaves: '#4C7C3C', lime: '#8C983C', pines: '#3A7A56', far: '#D2C57C', sand: '#F9DA92', sea: '#36A8C2', harbour: '#2E7CA2', stone: '#DBCBAE', quay: '#C6B8B2', cobbles: '#8E8490', path: '#F0D69C', soil: '#8A5C3A', sky: '#A4DCF5' },
  September: { grass: '#A8BE5E', leaves: '#8A9438', lime: '#D09A34', far: '#C4C478', sea: '#3E9AB8', stone: '#CEC2AE', sky: '#B0D8EE' },
  October: { grass: '#A6A855', leaves: '#BC5628', lime: '#DC9A2A', pines: '#33705A', far: '#BFA766', sand: '#E9D2A0', sea: '#4490AC', harbour: '#336C8C', stone: '#C6B9AC', quay: '#AFA3B0', soil: '#6C4730', sky: '#BCD4E2' },
  November: { grass: '#929260', leaves: '#7C6240', lime: '#94783E', pines: '#33695A', far: '#A29A72', sand: '#D9C6A2', sea: '#4C7E96', harbour: '#355F7A', stone: '#B9AFAA', quay: '#A49CA8', cobbles: '#767286', path: '#D5C3A0', soil: '#614230', sky: '#B8C6D2' },
  // Blue, and going bluer.
  December: { grass: '#869F92', leaves: '#4E6E5C', lime: '#6E8268', pines: '#2C6864', far: '#97AAA2', sand: '#D3C8B2', sea: '#457892', harbour: '#2E5876', stone: '#B9B7C0', quay: '#A5A3B8', cobbles: '#747490', path: '#CFC4B0', soil: '#5C4438', sky: '#B4C8DE' },
  // Frost that has not gone by noon.
  January: { grass: '#B2C6C0', leaves: '#6E8A80', lime: '#8E9E8E', pines: '#3E7672', far: '#C2D0CE', sand: '#DCD6C8', sea: '#527E94', harbour: '#3A637E', stone: '#C9CBD4', quay: '#B9BBCB', cobbles: '#84869C', path: '#D8D2C8', soil: '#6E5A50', sky: '#CADBE8' },
  February: { grass: '#8CA680', leaves: '#5E7A5A', lime: '#82906A', pines: '#306A5C', far: '#9DB094', sand: '#D9CBAA', sea: '#54879A', harbour: '#3A667E', stone: '#BDB9B8', quay: '#A8A3B2', cobbles: '#7A788E', path: '#D6C9AE', soil: '#64483A', sky: '#C0D0DA' },
  March: { grass: '#8EBC62', leaves: '#5E9250', lime: '#9CB44C', far: '#A6C67E', sand: '#E8D4A4', sea: '#4A98B2', harbour: '#336F90', stone: '#C6BEB6', path: '#E0CEA8', sky: '#B0D6EC' },
  April: { grass: '#82CC62', leaves: '#44A254', lime: '#82BE50', far: '#96CC80', sea: '#42A0C0', sky: '#A8DAF2' },
}

/** Snow that is lying. Blue in the hollows, so that you can still see the shape of the ground. */
export const SNOW = { top: '#FFFFFF', face: '#EDF2FB', shade: '#C9D6EA', dark: '#A9BAD6' }
const WHITE_GROUND: Colours = { grass: '#E9EFF9', far: '#DCE5F0' }

/** What you can see through a window. The plant on the sill is as green as it was, whatever it is doing outside. */
const OUT_OF_THE_WINDOW: readonly Dye[] = ['grass', 'far', 'sea', 'harbour', 'sky']

/** Frozen, thick on the hill and thin everywhere else. */
const isWhiteOver = ({ month, weather, where }: Dress) => weather === 'snow' || (month === 'January' && where === 'high')

const UNDER_CLOUD: Partial<Record<Weather, Colours>> = {
  rain: { sky: '#A9B8C6', sea: '#5B8FA4' },
  fog: { sky: '#D3DADF' },
  snow: { sky: '#CDD6E2', stone: '#D9DCE6', path: '#E4E2E4', cobbles: '#9294A8', sand: '#E4E0DC' },
}

const parts = (colour: string) => [1, 3, 5].map(at => Number.parseInt(colour.slice(at, at + 2), 16))
const hex = (channels: readonly number[]) => `#${channels.map(part => Math.min(255, Math.max(0, Math.round(part))).toString(16).padStart(2, '0')).join('').toUpperCase()}`

/** How light it is to look at. */
const lightness = ([red, green, blue]: number[]) => red! * 0.3 + green! * 0.59 + blue! * 0.11

/** How much of a tone's own tint it keeps. The rest of what sets it apart is only how light or dark it is. */
const TINT = 0.4

/**
 * As much lighter or darker than the main colour as it was in May, so the light side stays light and the shaded side shaded.
 * Moving red, green and blue all as far as the main colour moved would turn the shade under white grass mauve.
 */
function moved(colour: string, from: string, to: string): string {
  const [was, main, wanted] = [colour, from, to].map(parts) as [number[], number[], number[]]
  const lighter = lightness(was) - lightness(main)
  return hex(wanted.map((part, channel) => part + lighter + TINT * (was[channel]! - main[channel]! - lighter)))
}

const made = new Map<string, ReadonlyMap<string, string> | null>()

/** May’s colour to this month’s, or nothing at all for a dry day in May. Worked out once for each kind of day. */
export function dyeOf(dress: Dress): ReadonlyMap<string, string> | null {
  const { month, weather, where } = dress
  const key = `${month}/${weather}/${where}`
  const known = made.get(key)
  if (known !== undefined)
    return known
  const colours = { ...COLOURS[month], ...UNDER_CLOUD[weather], ...(isWhiteOver(dress) ? WHITE_GROUND : {}) }
  const kinds = (Object.entries(colours) as [Dye, string][]).filter(([kind]) => where !== 'indoors' || OUT_OF_THE_WINDOW.includes(kind))
  const dye = kinds.flatMap(([kind, wanted]) => MAYS[kind].map(colour => [colour, moved(colour, MAYS[kind][0], wanted)] as const))
  made.set(key, dye.length > 0 ? new Map(dye) : null)
  return made.get(key)!
}

let worn = MAY

/** What the picture being painted now is for. */
export const dressNow = () => worn

/** Paints something for a day of the year. Whatever it is made of can ask `dressNow`, and its greens are changed for it. */
export function wearing<Painted>(dress: Dress, paint: () => Painted): Painted {
  const before = worn
  worn = dress
  try {
    return dyed(dyeOf(dress), paint)
  }
  finally {
    worn = before
  }
}

/** Paints what is on the other side of the glass, for a room with the whole village going past it. */
export const outThere = <Painted>(paint: () => Painted): Painted => wearing({ ...worn, where: 'outdoors' }, paint)

/** What clipped hedges and garden bushes are, in the green of LEAVES. They keep theirs all year, and only go dull. */
const EVERGREEN: Record<Month, string> = {
  May: '#2F8A57',
  June: '#237D4C',
  July: '#2E7F4A',
  August: '#477F4A',
  September: '#4B7F48',
  October: '#567C44',
  November: '#4C6E48',
  December: '#40705C',
  January: '#5A8478',
  February: '#4E7657',
  March: '#458C52',
  April: '#3A9C52',
}

const evergreens = new Map<ReadonlyMap<string, string>, ReadonlyMap<string, string>>()

/** Paints something that has leaves all winter. */
export function asEvergreen<Painted>(paint: () => Painted): Painted {
  const dye = dyeOf(worn)
  if (!dye)
    return paint()
  const [main] = MAYS.leaves
  const known = evergreens.get(dye) ?? new Map([...dye, ...MAYS.leaves.map(colour => [colour, moved(colour, main, EVERGREEN[worn.month])] as const)])
  evergreens.set(dye, known)
  return dyed(known, paint)
}

/** For what is painted green and does not grow: a hosepipe. */
export const asItIs = <Painted>(paint: () => Painted): Painted => dyed(null, paint)

/** How much snow is lying: none, what is left of it, or a good deal. */
export function snowNow(): 0 | 1 | 2 {
  if (worn.where === 'indoors')
    return 0
  return worn.weather === 'snow' ? 2 : worn.month === 'January' ? 1 : 0
}

export type TreeState = 'leaves' | 'blossom' | 'thin' | 'bare' | 'buds'
const TREES: Record<Month, TreeState> = {
  May: 'leaves',
  June: 'leaves',
  July: 'leaves',
  August: 'leaves',
  September: 'leaves',
  October: 'thin',
  November: 'bare',
  December: 'bare',
  January: 'bare',
  February: 'bare',
  March: 'buds',
  April: 'blossom',
}

/** What the trees that lose their leaves look like. */
export const treesNow = () => TREES[worn.month]

/** The little wild flowers in the grass: three colours, or none at this time of year. */
const WILD: Record<Month, readonly [string, string, string] | null> = {
  May: ['#FFFFFF', '#FFE08A', '#E8604E'],
  June: ['#FFFFFF', '#F093B4', '#CBB4F0'],
  July: ['#FFFFFF', '#E8604E', '#E8604E'],
  August: ['#F2B53A', '#FFE08A', '#E8604E'],
  September: ['#CBB4F0', '#FFE08A', '#A48FE0'],
  October: null,
  November: null,
  December: null,
  January: null,
  February: ['#FFFFFF', '#FFFFFF', '#D8EFC8'],
  March: ['#FFD93D', '#FFE98A', '#FFFFFF'],
  April: ['#F093B4', '#FFD93D', '#FFFFFF'],
}
export const wildFlowersNow = () => WILD[worn.month]

/** What is on a garden bush: its own flowers while they are out, then berries, then nothing. */
export function bushFlowersNow(mays: readonly string[]): readonly string[] {
  const { month } = worn
  if (['November', 'December', 'January'].includes(month))
    return mays.length > 0 ? [CORAL, '#B23F3A'] : []
  return ['October', 'February'].includes(month) ? [] : mays
}

/** Red things in pots, and the big purple weed at the works. They stop for the frost, and nobody can stop them otherwise. */
export const areGeraniumsOut = () => plantedNow('geraniums') === 'out'

/** What is out in a flower bed. Null is bare earth. */
export function bedNow<Colour extends string>(mays: readonly Colour[]): readonly string[] | null {
  const { month } = worn
  if (plantedNow('beds') === 'bare')
    return null
  if (month === 'September')
    return ['#A48FE0', '#F2B53A', '#C4628C']
  if (month === 'October')
    return ['#C98622', '#A03A50', '#F2B53A']
  if (month === 'February')
    return ['#FFFFFF', '#CBB4F0', '#FFFFFF']
  if (month === 'March')
    return ['#FFD93D', '#FFE98A', '#8FA3E8']
  if (month === 'April')
    return ['#E8604E', '#F093B4', '#FFD93D', '#FFFFFF']
  return mays
}

/** There is cloud all over it, so no sun by day, and nothing to see by night. */
export const isOvercast = ({ weather }: Pick<Dress, 'weather'>) => weather === 'rain' || weather === 'fog' || weather === 'snow'

/** Whether there would be stars and a moon, if it were night. */
export const areStarsOut = () => !isOvercast(worn)

/** What lies in the dips of a road. It was drawn just after rain, and it is only high summer that dries it. */
export function puddlesOn({ month, weather }: Pick<Dress, 'month' | 'weather'>): 'water' | 'ice' | 'none' {
  if (weather === 'snow' || (weather !== 'rain' && (month === 'January' || month === 'February')))
    return 'ice'
  return weather === 'rain' || !['June', 'July', 'August', 'September'].includes(month) ? 'water' : 'none'
}

export const puddlesNow = () => puddlesOn(worn)

/** What stays away in some weather: no shimmer without the sun and still air, no kite in the wet, and no ice once it has been rained on. */
const STAYS_AWAY = {
  heat: ['rain', 'wind', 'fog', 'snow'],
  kite: ['rain', 'fog', 'snow'],
  ice: ['rain', 'snow'],
} satisfies Record<string, Weather[]>
export type Fussy = keyof typeof STAYS_AWAY
export const isWeatherFor = (what: Fussy, weather: Weather) => !(STAYS_AWAY[what] as Weather[]).includes(weather)

/** How far on what somebody planted is. What is said about it goes by the same table. */
export function plantedNow(what: Planted) {
  return howFarOn(what, worn.month)
}
