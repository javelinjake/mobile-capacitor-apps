import type { RoomId, Save, Tile } from '../src'
import { describe, expect, it } from 'vitest'
import { bigDayOn, bigDays, DAYS_IN_A_YEAR, doorsOf, isThere, rooms, scenes, village, walkTo, whoIsIn } from '../src'
import { setUps } from '../src/rules/big-day-set-ups'
import { allPlans, everywhere, fitted, saveWith } from './save-with'

/** Every big day there is, in a village with all twelve plans built: the stalls and the crowds need room, and so does a bandstand. */

const mended = fitted(...[...village.parts, ...village.extras].map(({ id }) => id))
/** The first time it comes round after the light. */
const dayOf = (id: string) => Array.from({ length: DAYS_IN_A_YEAR }, (_, later) => 50 + later).find(day => bigDayOn(day)?.id === id)!
const during = (id: string, minute: number): Save => saveWith({ day: dayOf(id), minute, hasTicket: true, open: everywhere, place: 'works-3', fitted: mended, seen: scenes.map(scene => scene.id), rewards: ['harbour'], plans: allPlans('done') })
const isHere = (tiles: readonly Tile[], { x, y }: Tile) => tiles.some(tile => tile.x === x && tile.y === y)

describe.each(bigDays.map(day => [day.name, day] as const))('%s, with everything on the board built', (_, { id, opens, closes }) => {
  it('puts nothing on top of a plan, and stands nobody in one', () => {
    // 1. Set up: half way through it, and everywhere it has anything in
    const save = during(id, (opens + closes) / 2)
    const places = [...new Set(setUps[id]!.things.map(({ room }) => room))]

    // 2. Do one thing: look for two things on one tile, and for anybody on a tile with a plan or a way through on it
    const clashes = places.flatMap((name: RoomId) => {
      const room = rooms[name]
      const there = room.things.filter(thing => isThere(save, thing))
      const built = there.filter(({ use }) => use.kind === 'plan')
      const ways = doorsOf(room, save).filter(({ when }) => when)
      const taken = [...built, ...ways].flatMap(({ at }) => at)
      return [
        ...there.filter(({ use, at }) => use.kind === 'big-day' && at.some(tile => isHere(taken, tile))).map(thing => `${name}: ${thing.id}`),
        ...whoIsIn(village, save, name).filter(({ at }) => isHere(taken, at)).map(({ who }) => `${name}: ${who}`),
      ]
    })

    // 3. Check: there is nothing in the way of anything
    expect(clashes).toEqual([])
  })

  it('still lets you walk in, tap a plan and be taken to it, for every one of them', () => {
    // 1. Set up: half way through it, with everybody in their places
    const save = during(id, (opens + closes) / 2)
    const places = [...new Set(setUps[id]!.things.map(({ room }) => room))]

    // 2. Do one thing: tap each plan from the first way in
    const lost = places.flatMap((name: RoomId) => {
      const people = whoIsIn(village, save, name)
      const from = Object.values(rooms[name].entrances)[0]!.at
      return rooms[name].things.filter(thing => thing.use.kind === 'plan' && isThere(save, thing)).filter(({ at }) => walkTo(rooms[name], save, from, at[0]!, people)?.then !== 'press').map(thing => `${name}: ${thing.id}`)
    })

    // 3. Check: you end up beside it with something to press, every time
    expect(lost).toEqual([])
  })
})
