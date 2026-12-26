import type { Quest, Room, Save, Tile } from '../src'
import { describe, expect, it } from 'vitest'
import { ahead, find, isFree, isThere, rooms, village, waysFrom, whoIsIn } from '../src'
import { everywhere, fitted, saveWith } from './save-with'

/** The things side quests put on the maps: there when they should be, and never in the way. */

const everyRoom = Object.values(rooms)
const mended = saveWith({ day: 90, open: everywhere, hasTicket: true, place: 'works-3', fitted: fitted(...village.parts.map(({ id }) => id)) })
/** This far into every quest at once, with the same one of the two answers for all of them. */
function everyQuestAt(step: number, answer: 0 | 1): Save {
  const quests = village.quests.list.map(({ id, steps, answers }): [string, Save['quests'][string]] => {
    const done = Math.min(step, steps.length)
    const hasChosen = steps.slice(0, done).some(({ kind }) => kind === 'choose')
    return [id, { step: done, day: 80, ...(hasChosen ? { answer: answers![answer] } : {}) }]
  })
  return { ...mended, quests: Object.fromEntries(quests) }
}
const LONGEST = Math.max(...village.quests.list.map(({ steps }) => steps.length))
const moments = Array.from({ length: LONGEST }, (_, index) => index + 1).flatMap(step => ([0, 1] as const).map(answer => ({ name: `step ${step}, answer ${answer + 1}`, save: everyQuestAt(step, answer) })))
const around = (tile: Tile) => (['up', 'down', 'left', 'right'] as const).map(way => ahead(tile, way))

function cutOff(room: Room, save: Save): string[] {
  const [first] = Object.values(room.entrances)
  const ways = waysFrom(room, tile => isFree(room, save, tile, []), first!.at)
  const canUse = (tile: Tile) => around(tile).some(beside => ways.to(beside) !== null)
  return [
    ...room.things.filter(thing => isThere(save, thing) && !thing.at.some(canUse)).map(({ id }) => id),
    ...room.doors.filter(({ at }) => !at.some(canUse)).map(({ name }) => name),
    ...Object.entries(room.spots).filter(([, { at }]) => !isFree(room, save, at, [])).map(([name]) => name),
  ].map(name => `${room.id}: ${name}`)
}

describe('what a side quest puts on the maps', () => {
  it.each(moments)('is never in the way of anybody or anything, at $name', ({ save }) => {
    // 1. Set up: every quest this far on at once, which is more than there could ever be
    // 2. Do one thing: look in every room for something you cannot get to, and for a spot with something on it
    const lost = everyRoom.flatMap(room => cutOff(room, save))

    // 3. Check: there is nothing
    expect(lost).toEqual([])
  })

  it('is in the place the village says, with a name nothing else in the room has', () => {
    // 1. Set up: every part they have you make, and the rooms it goes in
    const parts = village.quests.list.flatMap(({ things }) => things.flatMap(({ part, room }) => part ? [{ part, room }] : []))

    // 2. Do one thing: find the place each room is in, and count the names in it
    const areas = parts.map(({ part, room }) => [part, rooms[room as 'cafe'].area])
    const twice = everyRoom.filter(({ things }) => new Set(things.map(({ id }) => id)).size < things.length).map(({ id }) => id)

    // 3. Check: the walk you are sent on ends where the thing is, and A never means two things
    expect(areas).toEqual(parts.map(({ part }) => [part, find(village, part).area]))
    expect(twice).toEqual([])
  })

  it('is not there at all until you say yes', () => {
    // 1. Set up: a village with everything mended, and nobody’s side quest begun
    const theirs = village.quests.list.flatMap(({ things }) => things)

    // 2. Do one thing: look for any of it
    const found = theirs.filter(({ id, room }) => isThere(mended, rooms[room as 'cafe'].things.find(thing => thing.id === id)!))

    // 3. Check: somebody who skips them all has the maps as they were
    expect(found).toEqual([])
  })

  it('has whoever asked come and watch it go in, with a tile of their own', () => {
    // 1. Set up: each part, made and in your hands
    const making = (quest: Quest) => quest.steps.flatMap((step, index) => step.kind === 'make' ? [{ who: quest.who, part: step.part, step: index }] : [])
    const all = village.quests.list.flatMap(making)

    // 2. Do one thing: see who is in the room it goes in
    const watching = all.map(({ part, who, step }) => {
      const save: Save = { ...everyQuestAt(step, 0), asked: [part], measured: [part], carrying: [{ part, plastic: 'PLA' }] }
      const room = village.quests.list.flatMap(({ things }) => things).find(thing => thing.part === part)!.room
      const people = whoIsIn(village, save, room as 'cafe')
      const tiles = people.map(({ at }) => `${at.x},${at.y}`)
      return { isThere: people.some(person => person.who === who), isCrowded: new Set(tiles).size < tiles.length }
    })

    // 3. Check: they always are, and nobody is standing on anybody
    expect(watching.filter(({ isThere: isIn, isCrowded }) => !isIn || isCrowded)).toEqual([])
  })
})
