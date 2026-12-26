import type { BigDayThing } from '../rules/big-day-set-ups'
import type { Save, Who } from '../rules/types'
import type { Room, RoomId, Standing, Thing } from './types'
import { bigDayFor, haveBeenTo } from '../rules/big-day-prints'
import { setUps } from '../rules/big-day-set-ups'
import { bigDayOn } from '../rules/big-days'
import numbers from '../rules/big-days/numbers.json'
import { isStillOut } from '../rules/still-out'
import { tiles } from './types'

/** What the big days put out on the maps, and where everybody stands who comes. All of it is in `rules/big-days/<id>.json`. */

/** The place is dressed for it all that day, from the morning. */
export const isDressedFor = (save: Pick<Save, 'day'>, id: string): boolean => bigDayOn(save.day)?.id === id

/** Something put out for it, as a thing on the map like any other. One or two are left where they are for a while afterwards. */
export function putOut(day: string, { id, at, tap }: BigDayThing): Thing {
  return {
    id: `${day}-${id}`,
    at: tiles(...at),
    ...(tap ? { tap: tiles(...tap) } : {}),
    use: { kind: 'big-day', day, thing: id },
    when: save => isDressedFor(save, day) || isStillOut(save, day, id),
  }
}

/** The same maps, with room made for the big days. Theirs come first in a room, so a table over a flower bed is a table. */
export function withBigDays(rooms: Record<RoomId, Room>): Record<RoomId, Room> {
  const entries = Object.values(rooms).map((room): [RoomId, Room] => {
    const things = Object.entries(setUps).flatMap(([day, setUp]) => setUp.things.filter(thing => thing.room === room.id).map(thing => putOut(day, thing)))
    return [room.id, things.length === 0 ? room : { ...room, things: [...things, ...room.things] }]
  })
  return Object.fromEntries(entries) as Record<RoomId, Room>
}

/**
 * Where somebody is for today’s, or null when it is not on or they have not come. Whoever runs it is there an hour before,
 * putting things out, and nobody goes home until an hour after it closes, so there is time for a word at the end.
 */
export function placeAtTheBigDay(save: Save, who: Who): (Standing & { room: RoomId, isHost: boolean }) | null {
  // Asked every village minute of everybody, and it is nearly always no.
  const today = bigDayFor(save, save.day)
  if (!today)
    return null
  const { big: { id, opens, closes }, setUp: { host, ...setUp } } = today
  const comes = setUp.comes.filter(({ once }) => !once || save.seen.includes(once))
  const isHost = who === host
  const arrives = isHost ? opens - numbers.hostComesEarly : opens
  if (save.minute < arrives || save.minute >= closes + numbers.lingers)
    return null
  const isOver = haveBeenTo(save, id)
  const place = comes.findLast(comer => comer.who === who && save.minute >= (comer.from ?? 0) && (!comer.isAfter || isOver))
  return place ? { room: place.room, at: { x: place.at[0], y: place.at[1] }, facing: place.facing, isHost } : null
}
