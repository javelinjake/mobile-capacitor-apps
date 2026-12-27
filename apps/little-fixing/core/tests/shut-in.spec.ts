import type { Room, Save, Tile } from '../src'
import { describe, expect, it } from 'vitest'
import { ahead, bigDayOn, bigDays, DAYS_IN_A_YEAR, doorsOf, isFree, isThere, ROOM_OF, ROOM_OF_PLAN, rooms, scenes, village, waysFrom, whoIsIn } from '../src'
import { allPlans, fitted, printers, saveWith } from './save-with'

/**
 * Wherever you are standing when somebody comes and stands beside you, or something turns up, there is a way out. Not on
 * the very tile a thing turns up on, which is the clock's to see to, and not on the tram, which has no doors.
 */

const PLACES = village.places.map(({ id }) => id)
const PRINTERS = Object.fromEntries(village.places.map(place => [place.id, place.printers]))
const everySceneSeen = scenes.map(({ id }) => id)
const withDoors = Object.values(rooms).filter(({ doors }) => doors.length > 0)

/** The village once the first so many parts are in, and in as big a place as the last of them needed. */
function stage(count: number, more: Partial<Save> = {}): Save {
  const parts = village.parts.slice(0, count)
  const place = PLACES[Math.max(0, ...parts.map(part => PLACES.indexOf(part.place ?? 'box-room')))]!
  return saveWith({
    fitted: fitted(...parts.map(({ id }) => id)),
    open: ['home', ...parts.flatMap(({ opens }) => opens ?? [])],
    hasTicket: count >= 14,
    place,
    printers: printers(PRINTERS[place]!),
    stock: { 'gate-handle': 3 },
    // Whoever is in one of these moves off when it is over, and it starts as soon as you are near them.
    seen: everySceneSeen,
    ...more,
  })
}

/** Every half hour from when you get up until you nod off. */
const HOURS = Array.from({ length: 36 }, (_, half) => 420 + half * 30)
const through = (save: Save, ...days: number[]) => days.flatMap(day => HOURS.map((minute): Save => ({ ...save, day, minute })))

const around = (tile: Tile) => (['up', 'down', 'left', 'right'] as const).map(way => ahead(tile, way))
const name = ({ x, y }: Tile) => `${x},${y}`
const everyTile = ({ width, height }: Room) => Array.from({ length: width * height }, (_, index): Tile => ({ x: index % width, y: Math.floor(index / width) }))

/** Every tile you could walk out from, by any door that is open. */
function withAWayOut(room: Room, save: Save, isClear: (tile: Tile) => boolean): Set<string> {
  const out = new Set<string>()
  const byTheDoors = doorsOf(room, save).filter(({ shut }) => !shut?.(save)).flatMap(({ at }) => at.flatMap(around)).filter(isClear)
  for (const tile of byTheDoors) {
    if (!out.has(name(tile)))
      waysFrom(room, isClear, tile).tiles.forEach(other => out.add(name(other)))
  }
  return out
}

/** "pier 30,6 at 16:00": everywhere you could have walked to at one of these times, and are shut in at another. */
function shutIn(room: Room, saves: Save[]): string[] {
  const walked = new Set<string>()
  // Most half hours are the same as the one before.
  const known = new Map<string, { free: Tile[], out: Set<string>, when: string }>()
  for (const save of saves) {
    const people = whoIsIn(village, save, room.id)
    const there = room.things.filter(thing => isThere(save, thing)).map(({ id }) => id)
    const key = JSON.stringify([people, there, Object.keys(save.fitted).length])
    if (known.has(key))
      continue
    const isClear = (tile: Tile) => isFree(room, save, tile, people)
    withAWayOut(room, save, tile => isFree(room, save, tile, [])).forEach(tile => walked.add(tile))
    known.set(key, { free: everyTile(room).filter(isClear), out: withAWayOut(room, save, isClear), when: `day ${save.day} ${Math.floor(save.minute / 60)}:${save.minute % 60}` })
  }
  return [...known.values()].flatMap(({ free, out, when }) => free.map(name).filter(tile => walked.has(tile) && !out.has(tile)).map(tile => `${room.id} ${tile} on ${when}`))
}

describe('wherever you are standing', () => {
  /** Nothing in, then as each part of the village opens, and all of it. A Tuesday, a Friday, a Saturday and a Sunday. */
  it.each([0, 5, 15, 26, 34, 43, 50, 55, 60])('nobody, and nothing that turns up, shuts you in with %s parts in', (count) => {
    // 1. Set up: four days of the week, half hour by half hour
    const saves = through(stage(count), 58, 61, 62, 63)

    // 2. Do one thing: look in every room for somewhere you could be, with no way to any door
    const stuck = withDoors.flatMap(room => shutIn(room, saves))

    // 3. Check: there is nowhere
    expect(stuck).toEqual([])
  })

  it.each(['pegs', 'half', 'done'] as const)('nobody, and nothing that goes up on the board, shuts you in with all twelve of the village plans at “%s”', (begun) => {
    // 1. Set up: everything mended, with every plan this far on, and four days of the week, half hour by half hour
    const saves = through(stage(60, { plans: allPlans(begun) }), 65, 68, 69, 70)

    // 2. Do one thing: look in every room for somewhere you could be, with no way to any door
    const stuck = withDoors.flatMap(room => shutIn(room, saves))

    // 3. Check: there is nowhere
    expect(stuck).toEqual([])
  })

  it.each(bigDays.map(({ name, id }) => [name, id]))('nobody shuts you in on %s, with all twelve of the village plans built', (_, id) => {
    // 1. Set up: the first time it comes round after the light, half hour by half hour, and the rooms that have a plan in them
    const day = Array.from({ length: DAYS_IN_A_YEAR }, (_, later) => 50 + later).find(one => bigDayOn(one)?.id === id)!
    const saves = through(stage(60, { plans: allPlans('done') }), day)
    const places = [...new Set(Object.values(ROOM_OF_PLAN))].map(room => rooms[room])

    // 2. Do one thing: look for somewhere you could be, with no way to any door
    const stuck = places.flatMap(room => shutIn(room, saves))

    // 3. Check: there is nowhere
    expect(stuck).toEqual([])
  })

  it('nobody who comes to watch a part go in shuts you in, before or after', () => {
    // 1. Set up: each part in turn, with it in your hands, then fitted today, and then the day after
    const turns = village.parts.map(({ id, plastic, pieces = 1 }, index) => {
      const before = stage(index, { place: 'works-3', printers: printers(24) })
      const after = { ...before, fitted: { ...before.fitted, [id]: { day: 61, plastic, pieces } } }
      return { id, saves: [...through({ ...before, asked: [id], carrying: [{ part: id, plastic }] }, 61), ...through(after, 61, 62)] }
    })

    // 2. Do one thing: look for somewhere you are shut in, in the room each belongs in
    const stuck = turns.flatMap(({ id, saves }) => shutIn(rooms[ROOM_OF[id]!], saves).map(words => `${id}: ${words}`))

    // 3. Check: there is nowhere
    expect(stuck).toEqual([])
  })
})
