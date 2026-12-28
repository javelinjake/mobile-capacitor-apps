import type { RoomId } from '@ld/little-fixing-core'
import type { Dress } from '../art/kit/months'
import type { Sprite } from '../places/types'
import type { MonthThing, RoomMonths } from './things'
import { isWeatherFor } from '../art/kit/months'
import { allotments } from './allotments'
import { isAway } from './away'
import { sandbank, tideline } from './beach'
import { garden } from './garden'
import { harbour } from './harbour'
import { jugIn } from './indoors'
import { observatory } from './observatory'
import { pier } from './pier'
import { puddlesIn } from './puddles'
import { station } from './station'
import { street } from './street'
import { villageMonths } from './villages'

/** What each month brings to each place. Only this month's are ever looked at, and only where you are. */

export const months: Partial<Record<RoomId, RoomMonths>> = { garden, street, harbour, tideline, sandbank, allotments, pier, station, observatory, ...villageMonths }

/** Everything there is to draw in a place today: what is always there, and what the month has brought. */
export const spritesFor = (id: RoomId, always: readonly Sprite[], dress: Dress): Sprite[] => [...always.filter(sprite => !isAway(sprite, dress)), ...thingsFor(id, dress)]

export function thingsFor(id: RoomId, dress: Dress): (Sprite & MonthThing)[] {
  const things = dress.month === 'May' ? [] : [...months[id]?.[dress.month] ?? [], ...jugIn(id)]
  return [...things, ...puddlesIn(id, dress)].filter(({ fussy }) => !fussy || isWeatherFor(fussy, dress.weather)).map((thing, index) => ({ ...thing, name: `month-${index}` }))
}
