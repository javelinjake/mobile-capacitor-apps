import type { Quest, RoomId, Save } from '@ld/little-fixing-core'
import { decodeSave, rooms, village } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { newGame } from '@/game/store'
import { poseOf } from '@/world/cracked'
import { places } from '@/world/places'
import { standInCanvas } from './canvas'
import { onlyQuest } from './side-quests'

/** What the village shows for each side quest: nothing until you say yes, and what you chose for good after that. */

const { list } = village.quests
const late: Save = { ...newGame(1).save, day: 60, minute: 21 * 60, open: village.areas.map(({ id }) => id), seen: ['the-light'] }
const over = (quest: Quest, which: 0 | 1) => onlyQuest(late, quest, quest.steps.length, which)
const roomsOf = ({ things }: Quest): RoomId[] => [...new Set(things.map(({ room }) => room as RoomId))]

/** Everything there is to see in the rooms it happens in, with the lamps lit, by name and look. */
function seenIn(rooms: RoomId[], save: Save): string[] {
  const moment = { save, now: 0, isCalm: true, lamps: 1, you: { x: 0, y: 0 } }
  return rooms.flatMap(room => places[room].sprites.flatMap((sprite) => {
    const pose = poseOf(sprite, moment)
    return pose ? [`${sprite.name}: ${pose.look}`] : []
  }))
}

/** How many of a doorway's sixteen pixels this may stand in front of: a bit of outline. */
const NEARLY_NONE = 2

/** Everything up against the wall and in front of somebody's door, by name and which door. A lamp post out on the pavement is not in the way. */
function inTheDoorway(room: RoomId, save: Save): string[] {
  const moment = { save, now: 0, isCalm: true, lamps: 0, you: { x: 0, y: 0 } }
  const doorways = rooms[room].doors.flatMap(({ name, at }) => at.map(tile => ({ name, left: tile.x * 16, top: tile.y * 16 })))
  return places[room].sprites.filter(({ name, layer }) => name.startsWith('quest-') && !layer).flatMap((sprite) => {
    const pose = poseOf(sprite, moment)
    if (!pose)
      return []
    const { width, height } = typeof sprite.looks === 'function' ? sprite.looks(pose.look) : sprite.looks[pose.look]!()
    const left = sprite.x + pose.moved.x
    const isOver = (door: { left: number, top: number }) => Math.min(left + width, door.left + 16) - Math.max(left, door.left) > NEARLY_NONE && sprite.feet > door.top && sprite.feet <= door.top + 16 && sprite.feet - height < door.top + 16
    return doorways.filter(isOver).map(door => `${sprite.name}, ${pose.look}: ${door.name}`)
  })
}

beforeEach(standInCanvas)
afterEach(() => void vi.restoreAllMocks())

describe('the tallest table in the room', () => {
  it('has a chair as tall as it is, so you can still see who is sitting there', () => {
    // 1. Set up: Sunita’s table as it was, with one new foot, and with four; and four with the wrong plastic cracked
    const table = list.find(({ id }) => id === 'wobbly-table')!
    const tall = over(table, 1)
    const saves = [onlyQuest(late, table, 0), over(table, 0), tall, { ...tall, fitted: { ...tall.fitted, 'table-foot': { day: 1, plastic: 'PLA' as const, pieces: 1 } }, asked: ['table-foot'] }]
    const { writing } = places.cafe.seats!

    // 2. Do one thing: see which chair is there, and how high up somebody sits on it
    const chairs = saves.map(save => seenIn(['cafe'], save).find(name => name.startsWith('corner-chair')))
    const heights = saves.map(save => typeof writing === 'function' ? writing(save) : writing!)

    // 3. Check: only the tall table has the high chair, and Ines goes up by as much as the table did
    expect(chairs).toEqual(['corner-chair: low', 'corner-chair: low', 'corner-chair: high', 'corner-chair: low'])
    expect(heights).toEqual([10, 10, 20, 10])
  })
})

describe.each(list.map(quest => [quest.id, quest] as const))('the side quest %s in the village', (_, quest) => {
  it('leaves the village as it was until you have said yes', () => {
    // 1. Set up: never asked, and said "Not now"
    const never = onlyQuest(late, quest, 0)
    const notNow: Save = { ...never, quests: { [quest.id]: { step: 0, day: 59 } } }

    // 2. Do one thing: look round the rooms it would happen in
    const seen = [never, notNow].map(save => seenIn(roomsOf(quest), save).filter(name => name.startsWith('quest-')))

    // 3. Check: there is nothing of it to see
    expect(seen).toEqual([[], []])
  })

  it('shows something different for each answer, and neither is how it was', () => {
    // 1. Set up: before anybody asked, and over with either answer
    const saves = [onlyQuest(late, quest, 0), over(quest, 0), over(quest, 1)]

    // 2. Do one thing: look at all three
    const seen = saves.map(save => seenIn(roomsOf(quest), save).join())

    // 3. Check: no two of them look the same
    expect(new Set(seen).size).toBe(3)
  })

  it('still shows what you chose months later, in a save that has been put away and got out again', () => {
    // 1. Set up: over with either answer, on the last day of the year
    const saves = ([0, 1] as const).map(which => ({ ...over(quest, which), day: 84 }))

    // 2. Do one thing: put each away and get it out again
    const back = saves.map((save) => {
      const read = decodeSave(village, JSON.stringify(save))
      if (!read.ok)
        throw new Error(read.detail)
      return read.value
    })

    // 3. Check: it all looks the way it did
    expect(back.map(save => seenIn(roomsOf(quest), save))).toEqual(saves.map(save => seenIn(roomsOf(quest), save)))
  })

  it('never leaves anything leaning on a door', () => {
    // 1. Set up: every step of it, with either answer
    const steps = quest.steps.flatMap((_step, index) => ([0, 1] as const).map(which => onlyQuest(late, quest, index + 1, which)))

    // 2. Do one thing: look at every doorway in the rooms it happens in
    const covered = steps.flatMap(save => roomsOf(quest).flatMap(room => inTheDoorway(room, save)))

    // 3. Check: you can see all of them
    expect(covered).toEqual([])
  })

  it('has every one of its things in the picture for as long as it is on the map', () => {
    // 1. Set up: every step of it, with either answer
    const steps = quest.steps.flatMap((_step, index) => ([0, 1] as const).map(which => onlyQuest(late, quest, index + 1, which)))
    const shown = (save: Save) => quest.things.filter(({ from = 1, until = quest.steps.length, answer }) => {
      const { step, answer: given } = save.quests[quest.id]!
      return step >= from && step <= until && (answer === undefined || answer === given)
    })

    // 2. Do one thing: look for each thing that should be there
    const missing = steps.flatMap(save => shown(save).filter(({ id, room }) => {
      const names = seenIn([room as RoomId], save).map(name => name.split(': ')[0])
      return !names.includes(id === 'wobbly-table' ? 'corner-table' : `quest-${id}`)
    }).map(({ id }) => `${id} at ${save.quests[quest.id]!.step}`))

    // 3. Check: all of them are
    expect(missing).toEqual([])
  })
})
