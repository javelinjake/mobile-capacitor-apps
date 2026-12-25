import type { Quest, RoomId, Save } from '@ld/little-fixing-core'
import { decodeSave, village } from '@ld/little-fixing-core'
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

beforeEach(standInCanvas)
afterEach(() => void vi.restoreAllMocks())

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
