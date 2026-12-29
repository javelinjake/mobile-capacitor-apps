import type { Quest, Save } from '../src'
import { describe, expect, it } from 'vitest'
import { find, isThere, rooms, village, whoIsIn } from '../src'
import { cutOff, everyQuestAt } from '../src/check/quest-places'

/** The things side quests put on the maps: there when they should be, and never in the way. */

const everyRoom = Object.values(rooms)
const mended = { ...everyQuestAt(village, 0, 0), quests: {} }
const LONGEST = Math.max(...village.quests.list.map(({ steps }) => steps.length))
const moments = Array.from({ length: LONGEST }, (_, index) => index + 1).flatMap(step => ([0, 1] as const).map(answer => ({ name: `step ${step}, answer ${answer + 1}`, save: everyQuestAt(village, step, answer) })))

describe('what a side quest puts on the maps', () => {
  it.each(moments)('is never in the way of anybody or anything, at $name', ({ save }) => {
    // 1. Set up: every quest this far on at once, which is more than there could ever be
    // 2. Do one thing: look in every room for something you cannot get to, and for a spot with something on it
    const lost = everyRoom.flatMap(room => cutOff(room, save))

    // 3. Check: there is nothing
    expect(lost).toEqual([])
  })

  it('is found out when it is somewhere nobody could get to, or where somebody has to stand', () => {
    // 1. Set up: the harbour with a post out in the water, and another where Noor stands to see the grips go in
    const { harbour } = rooms
    const post = (id: string, at: { x: number, y: number }) => ({ ...harbour.things[0]!, id, at: [at], when: undefined })
    const water = harbour.map.flatMap((row, y) => [...row].map((tile, x) => ({ tile, x, y }))).find(({ tile, x, y }) => tile === '#' && [[0, 1], [0, -1], [1, 0], [-1, 0]].every(([dx, dy]) => (harbour.map[y + dy!]?.[x + dx!] ?? '#') === '#'))!
    const changed = { ...harbour, things: [...harbour.things, post('far-post', water), post('near-post', harbour.spots['by-step-grips']!.at)] }

    // 2. Do one thing: look at both, with every quest one step in
    const found = cutOff(changed, everyQuestAt(village, 1, 0)).map(({ problem }) => problem)

    // 3. Check: it says so in plain words, and nothing else is wrong
    expect(found).toEqual(['nobody can get to “far-post” in the harbour', '“by-step-grips” in the harbour is where somebody stands, and there is something on it'])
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
      const save: Save = { ...everyQuestAt(village, step, 0), asked: [part], measured: [part], carrying: [{ part, plastic: 'PLA' }] }
      const room = village.quests.list.flatMap(({ things }) => things).find(thing => thing.part === part)!.room
      const people = whoIsIn(village, save, room as 'cafe')
      const tiles = people.map(({ at }) => `${at.x},${at.y}`)
      return { isThere: people.some(person => person.who === who), isCrowded: new Set(tiles).size < tiles.length }
    })

    // 3. Check: they always are, and nobody is standing on anybody
    expect(watching.filter(({ isThere: isIn, isCrowded }) => !isIn || isCrowded)).toEqual([])
  })
})
