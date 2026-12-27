import type { Neighbour } from '../places/looking'
import type { Room } from '../places/types'
import type { SetUp } from '../rules/big-day-set-ups'
import type { BigDay } from '../rules/big-days'
import type { Save, Village } from '../rules/types'
import { putOut } from '../places/big-days'
import { beside, isFree, isThere, same } from '../places/looking'
import { rooms } from '../places/rooms'
import { firstDayOf } from '../rules/big-days'
import { newSave } from '../rules/save'
import { waysFrom } from '../rules/walk'

/** Whether everybody at a big day has somewhere to stand, and whether you can still get about with all of it out. */

/** A village with nothing mended and one with everything, both of them open from end to end, a minute after it opens. */
function villagesFor(village: Village, big: BigDay): Save[] {
  const nothing: Save = { ...newSave(0), day: firstDayOf(big), minute: big.opens, open: village.areas.map(({ id }) => id), hasTicket: true }
  const parts = village.parts.map(({ id, plastic, pieces = 1 }) => [id, { day: 1, plastic, pieces }])
  return [nothing, { ...nothing, place: 'works-3', fitted: Object.fromEntries(parts) }]
}

export function standingProblems(village: Village, big: BigDay, { comes, things }: SetUp): string[] {
  const unknown = [...comes, ...things].filter(({ room }) => !(room in rooms)).map(({ room }) => `has something in “${room}”, which is not a room`)
  if (unknown.length > 0)
    return unknown
  const where = [...new Set([...comes, ...things].map(({ room }) => room))]
  const saves = villagesFor(village, big)
  const found = where.flatMap(id => saves.flatMap(save => [false, true].flatMap((isAfter) => {
    const standing = comes.filter((comer, index) => comer.room === id && !comes.some((later, other) => other > index && later.who === comer.who && (isAfter || !later.isAfter) && later.from === undefined) && (isAfter || !comer.isAfter))
    // With what this plan puts out in it, which need not be what is in the game yet.
    const isOld = (thing: { id: string }) => thing.id.startsWith(`${big.id}-`)
    const room = { ...rooms[id], things: [...things.filter(thing => thing.room === id).map(thing => putOut(big.id, thing)), ...rooms[id].things.filter(thing => !isOld(thing))] }
    return inOneRoom(room, big, save, standing.map(({ who, at: [x, y] }) => ({ who, at: { x, y } })))
  })))
  return [...new Set(found)]
}

function inOneRoom(room: Room, { id: day }: BigDay, save: Save, people: Neighbour[]): string[] {
  /** The same place on any other day: nothing put out, and nobody come. */
  const usual: Save = { ...save, day: save.day + 1 }
  const free = (tile: { x: number, y: number }) => isFree(room, save, tile, people)
  const [first] = Object.values(room.entrances)
  const before = waysFrom(room, tile => isFree(room, usual, tile, []), first!.at)
  const now = waysFrom(room, free, first!.at)
  const isOurs = (thing: { id: string }) => thing.id.startsWith(`${day}-`)
  const ours = room.things.filter(isOurs)
  const covered = ours.flatMap(({ at }) => at)
  const reach = (at: readonly { x: number, y: number }[]) => beside(now, at) !== null
  return [
    ...people.filter(({ at }) => !isFree(room, save, at, [])).map(({ who, at }) => `${who} cannot stand at ${at.x}, ${at.y} in ${room.name.toLowerCase()}: there is something there`),
    ...people.filter(({ who, at }) => people.some(other => other.who !== who && same(other.at, at))).map(({ who, at }) => `${who} is standing on somebody at ${at.x}, ${at.y}`),
    ...people.filter(({ at }) => !reach([at])).map(({ who }) => `nobody can get to ${who} for a word`),
    ...ours.filter(({ at }) => !reach(at)).map(({ id }) => `nobody can get to “${id.slice(day.length + 1)}”`),
    ...Object.entries(room.spots).filter(([, { at }]) => isFree(room, usual, at, []) && covered.some(tile => same(tile, at))).map(([spot]) => `“${spot}” in ${room.name.toLowerCase()} is where somebody stands, and something has been put on it`),
    ...Object.entries(room.entrances).filter(([, { at }]) => before.to(at) && !now.to(at)).map(([entrance]) => `there is no way across ${room.name.toLowerCase()} to where you come in “${entrance}”`),
    ...room.things.filter(thing => !isOurs(thing) && isThere(usual, thing) && thing.at.some(tile => !covered.some(other => same(other, tile))) && beside(before, thing.at) && !reach(thing.at)).map(({ id }) => `“${id}” in ${room.name.toLowerCase()} cannot be got to while it is on`),
    ...room.doors.filter(({ at }) => beside(before, at) && !reach(at)).map(({ name }) => `the way to ${name.toLowerCase()} is blocked`),
    ...ours.flatMap(({ id, at }) => at.filter(({ x, y }) => (room.map[y]?.[x] ?? '#') === '#').map(({ x, y }) => `“${id.slice(day.length + 1)}” is in a wall at ${x}, ${y}`)),
  ]
}
