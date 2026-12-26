import type { RoomId, Save } from '@ld/little-fixing-core'
import { village } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { newGame } from '@/game/store'
import { poseOf } from '@/world/cracked'
import { places } from '@/world/places'
import { goesTheOtherWay } from '@/world/places/backwards'
import { standInCanvas } from './canvas'

beforeEach(standInCanvas)
afterEach(() => vi.restoreAllMocks())

/** Everything mended, and the light has been round. */
const right: Save = {
  ...newGame(1).save,
  day: 41,
  minute: 10 * 60,
  seen: ['the-light'],
  fitted: Object.fromEntries(village.parts.map(({ id, plastic, pieces = 1 }) => [id, { day: 1, plastic, pieces }])),
}
const backwards = (part: string): Save => ({ ...right, fitted: { ...right.fitted, [part]: { ...right.fitted[part]!, mistake: 'backwards' } } })

/** Everything in the village that a gear of yours turns: where it is, what it is called, and how often it moves. */
const TURNING: { part: string, room: RoomId, name: string, every: number }[] = [
  { part: 'dome-wheel', room: 'dome', name: 'wheel', every: 0.2 },
  { part: 'lens-gear', room: 'lens-room', name: 'lens', every: 0.3 },
  { part: 'lens-gear', room: 'lens-room', name: 'lens-lit', every: 0.3 },
  { part: 'lens-gear', room: 'lens-room', name: 'lens-ring', every: 0.3 },
  { part: 'lens-gear', room: 'lens-room', name: 'arms', every: 0.6 },
]
const sprite = (room: RoomId, name: string) => places[room]!.sprites.find(one => one.name === name)!
function watch(room: RoomId, name: string, save: Save, every: number, isCalm = false) {
  return Array.from({ length: 5 }, (_, index) => poseOf(sprite(room, name), { save, now: (index + 0.5) * every, isCalm, lamps: 1, you: { x: 0, y: 0 } }))
}

describe('a thing with its gears the wrong way round', () => {
  it('goes through the same looks as it should, from the last to the first', () => {
    // 1. Set up: the dome’s wheel and all of the light, the right way round and the wrong one
    // 2. Do one thing: watch each of them take a few steps
    const seen = TURNING.map(({ part, room, name, every }) => ({
      name,
      forwards: watch(room, name, right, every).map(pose => pose!.look),
      back: watch(room, name, backwards(part), every).map(pose => pose!.look),
    }))

    // 3. Check: they start alike, they are never still, and what comes second one way comes last the other
    for (const { name, forwards, back } of seen) {
      expect(back[0], name).toBe(forwards[0])
      expect(new Set(back).size, name).toBeGreaterThan(2)
      expect(back, name).not.toEqual(forwards)
    }
    const [wheel] = seen
    expect(wheel!.back.slice(0, 4)).toEqual([wheel!.forwards[0], ...wheel!.forwards.slice(1, 4).toReversed()])
  })

  it('sends everything on the belt back to where it came from', () => {
    // 1. Set up: the first box on the belt, a second apart
    const where = (save: Save, isCalm = false) => [1, 2].map(now => sprite('works', 'load-0').at!({ save, now, isCalm, lamps: 0, you: { x: 0, y: 0 } }).x)

    // 2. Do one thing: see which way it goes
    const [should, does, still] = [where(right), where(backwards('belt-roller')), where(backwards('belt-roller'), true)]

    // 3. Check: left when it is right, right when it is backwards, and nowhere when things should be still
    expect(should[1]).toBeLessThan(should[0]!)
    expect(does[1]).toBeGreaterThan(does[0]!)
    expect(still[1]).toBe(still[0])
  })

  it('is only the one you left like that', () => {
    // 1. Set up: a belt that goes backwards
    const save = backwards('belt-roller')

    // 2. Do one thing: ask about all of them
    const others = village.parts.filter(({ id }) => goesTheOtherWay(id, save)).map(({ id }) => id)

    // 3. Check: the belt, and nothing else
    expect(others).toEqual(['belt-roller'])
  })
})
