import type { Save } from '@ld/little-fixing-core'
import { isThere, rooms, scenes, village, whereIs } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createTram } from '@/game/ride'
import { newGame } from '@/game/store'
import { places } from '@/world/places'
import { standInCanvas } from './canvas'
import { mendedBut } from './play'

const everything = mendedBut()
/** Ten at night, with the light just gone round for the first time and everything there is to hear already heard. */
const night: Save = {
  ...newGame(1).save,
  // Not a Friday, so there is no market to count the lights of.
  day: 23,
  minute: 22 * 60,
  hasTicket: true,
  place: 'works-3',
  open: village.areas.map(({ id }) => id),
  fitted: { ...everything, 'lens-gear': { ...everything['lens-gear']!, day: 23 } },
  seen: scenes.map(({ id }) => id).filter(id => id !== 'last-tram' && id !== 'morning-after'),
}
const morning = { ...night, day: 24, minute: 8 * 60 }

beforeEach(() => standInCanvas())
afterEach(() => vi.restoreAllMocks())

describe('the red boat', () => {
  it('is gone from the quay the night it puts out, with its lamp, its soup and its light on the water', () => {
    // 1. Set up: the harbour that night, and the next morning
    const { sprites, glows } = places.harbour!
    const names = ['red-boat', 'red-boat-lit', 'soup-steam']
    const look = (save: Save) => names.map(name => sprites.find(sprite => sprite.name === name)!.now!({ save, now: 0, isCalm: true, lamps: 1, you: { x: 0, y: 0 } }))
    const shining = (save: Save) => glows.filter(({ when }) => !when || when(save)).length

    // 2. Do one thing: look at its mooring, both times
    const [gone, back] = [night, morning].map(look)

    // 3. Check: black water, and then the boat again
    expect(gone).toEqual([null, null, null])
    expect(back).toEqual(['mended', 'plain', '0'])
    expect(shining(morning) - shining(night)).toBe(1)
  })
})

describe('a tram after the last tram', () => {
  it('has nobody on it who is out at sea or in bed', () => {
    // 1. Set up: you have ridden the last one, and it is a hundred minutes of the same night
    const tram = createTram(village)
    const later = Array.from({ length: 100 }, (_, index) => ({ ...night, minute: night.minute + index, seen: [...night.seen, 'last-tram'] }))

    // 2. Do one thing: get on another at each of them
    const aboard = new Set(later.flatMap((save) => {
      tram.getOn(save, 'street')
      return tram.riders.map(({ who }) => who)
    }))

    // 3. Check: there were people to overhear, and every one of them is still up
    expect(aboard.size).toBeGreaterThan(3)
    expect([...aboard].filter(who => !whereIs(village, later[0]!, who))).toEqual([])
  })
})

describe('somebody sitting on your front step', () => {
  it('is there to be seen exactly when there is somebody to talk to, and sits still when things should', () => {
    // 1. Set up: that night, the next morning, and the next afternoon
    const step = rooms.garden.things.find(({ id }) => id === 'on-the-step')!
    const sitter = places.garden!.sprites.find(({ name }) => name === 'on-the-step')!
    const times = [night, morning, { ...morning, minute: 13 * 60 }]
    const blinks = (isCalm: boolean) => new Set(Array.from({ length: 50 }, (_, index) => sitter.now!({ save: morning, now: index / 10, isCalm, lamps: 0, you: { x: 0, y: 0 } })))

    // 2. Do one thing: look at the step each time
    const seen = times.map(save => sitter.now!({ save, now: 0, isCalm: true, lamps: 0, you: { x: 0, y: 0 } }))

    // 3. Check: the picture and the map agree, and he only blinks when nothing has been asked to keep still
    expect(seen).toEqual([null, 'still', null])
    expect(times.map(save => isThere(save, step))).toEqual([false, true, false])
    expect([blinks(false).size, blinks(true).size]).toEqual([2, 1])
  })
})
