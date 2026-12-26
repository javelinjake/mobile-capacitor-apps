import type { RoomId } from '@ld/little-fixing-core'
import type { Dress } from '../art/kit/months'
import type { MonthThing } from '../months/things'
import type { Moment, Sprite } from '../places/types'
import { blown } from '../art/kit/lean'
import { takeTurns } from '../places/types'

/** On a windy day: what blows about, and how. A gust comes across a place from the left, so nothing moves quite together. */

interface Leaning {
  hold: 'bottom' | 'top'
  /** Art pixels at each end that are a post. */
  posts?: number
}

const PLANT: Leaning = { hold: 'bottom' }
const CLOTH: Leaning = { hold: 'top' }
const WASHING: Leaning = { hold: 'top', posts: 5 }

export const LEANS: Partial<Record<RoomId, Record<string, Leaning>>> = {
  garden: { beans: PLANT },
  allotments: { 'beans': PLANT, 'sunflowers': PLANT, 'lavender': PLANT, 'apple-tree': PLANT },
  station: { flags: CLOTH, buddleia: PLANT, geraniums: PLANT },
  observatory: { washing: WASHING },
}
/** What the months bring, by the start of its sheet’s name. */
const BROUGHT: [string, Leaning][] = [['month-washing', WASHING], ['month-bunting', CLOTH], ['month-foxgloves', PLANT], ['month-tall sunflowers', PLANT], ['month-daffodils', PLANT], ['month-tulips', PLANT]]

/** How far over it is, in art pixels, one after the other. */
const GUST = [1, 2, 4, 3, 2, 3] as const
const HELD = 3
const SECONDS = 0.16

export function leaningOf(id: RoomId, { name, sheet }: Pick<Sprite, 'name'> & Partial<Pick<MonthThing, 'sheet'>>, { weather, where }: Pick<Dress, 'weather' | 'where'>): Leaning | null {
  if (weather !== 'wind' || where === 'indoors')
    return null
  return LEANS[id]?.[name] ?? BROUGHT.find(([start]) => sheet?.startsWith(start))?.[1] ?? null
}

/** Over, and a bit further, and back. With things calm it has been blown over, and it stays there. */
export const gustAt = ({ now, isCalm }: Pick<Moment, 'now' | 'isCalm'>, x: number): number => isCalm ? HELD : GUST[takeTurns({ now: now + 100 - x * 0.006, isCalm }, GUST.length, SECONDS)]!

export const leant = (thing: HTMLCanvasElement, by: number, { hold, posts }: Leaning) => blown(thing, by, hold, posts)
