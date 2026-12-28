import type { RoomId, Save } from '@ld/little-fixing-core'
import { apart, isThere, kerb, rooms, village } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dayWords, picturesOn } from '@/features/notebook/day-words'
import { newGame } from '@/game/store'
import { JAR_LEVELS, levelOf } from '@/world/art/home/workbench'
import { icon, outlinedRows } from '@/world/art/icons'
import { poseOf } from '@/world/cracked'
import { places } from '@/world/places'
import { standInCanvas } from './canvas'

/** What kerb day looks like: at somebody’s door, in the skip, on the bench in your room, and in the calendar. */

beforeEach(standInCanvas)
afterEach(() => void vi.restoreAllMocks())

const IDS = apart.THINGS.map(({ id }) => id)
const { DOORS, SKIP, BENCH } = apart
/** From here on there is a skip as well. */
const SKIP_DAY = 28
const fresh: Save = { ...newGame(1).save, open: village.areas.map(({ id }) => id), seen: ['first-morning'] }
const on = (day: number, changes: Partial<Save['apart']> = {}): Save => ({ ...fresh, day, apart: { ...fresh.apart, ...changes } })
/** The picture of one of these today, by name, or null when there is none. */
function lookOf(room: string, name: string, save: Save, now = 0, isCalm = true): string | null {
  const sprite = places[room as RoomId].sprites.find(one => one.name === name)!
  return poseOf(sprite, { save, now, isCalm, lamps: 0, you: { x: 0, y: 0 } })?.look ?? null
}

describe('kerb day in the village', () => {
  it.each(DOORS.map(door => [door.where, door] as const))('shows a thing with a note on it %s, on the days there is one to pick up there, and on no other', (_, { id, room }) => {
    // 1. Set up: eight weeks of somebody who never picks anything up
    const saves = Array.from({ length: 56 }, (_day, index) => on(index + 1))

    // 2. Do one thing: look at that door every day, and at whether A would do anything there
    const thing = rooms[room as RoomId].things.find(one => one.id === id)!
    const seen = saves.map(save => lookOf(room, id, save) !== null)

    // 3. Check: the picture and the thing itself are always there together, and it is there at least once
    expect(seen).toEqual(saves.map(save => isThere(save, thing)))
    expect(seen).toContain(true)
  })

  it.each([...DOORS, SKIP].map(spot => [spot.id, spot] as const))('has nothing standing in front of it, so that you can see it from across the street: %s', (_, { id, room }) => {
    // 1. Set up: the first day it is there, and the two parts of the picture that have to be seen, the note and the thing under it
    const day = Array.from({ length: 56 }, (_day, index) => index + 1).find(one => lookOf(room, id, on(one)) !== null)!
    const moment = { save: on(day), now: 0, isCalm: true, lamps: 0, you: { x: 0, y: 0 } }
    const { x, feet } = places[room as RoomId].sprites.find(({ name }) => name === id)!
    const parts = id === SKIP.id ? [{ left: x, right: x + 38, top: feet - 34, bottom: feet }] : [{ left: x, right: x + 28, top: feet - 28, bottom: feet - 11 }, { left: x + 7, right: x + 21, top: feet - 14, bottom: feet }]

    // 2. Do one thing: find everything in the picture that is nearer to you than that
    const nearer = places[room as RoomId].sprites.filter(sprite => !sprite.layer && sprite.feet > feet).flatMap((sprite) => {
      const look = poseOf(sprite, moment)?.look
      if (look === undefined)
        return []
      const { width, height } = typeof sprite.looks === 'function' ? sprite.looks(look) : sprite.looks[look]!()
      return [{ name: sprite.name, left: sprite.x, right: sprite.x + width, top: sprite.feet - height, bottom: sprite.feet }]
    })

    // 3. Check: none of that comes over it by more than the odd pixel
    const isOver = (one: typeof parts[number], other: typeof parts[number]) => Math.min(one.right, other.right) - Math.max(one.left, other.left) > 2 && Math.min(one.bottom, other.bottom) - Math.max(one.top, other.top) > 2
    expect(nearer.filter(one => parts.some(part => isOver(one, part))).map(({ name }) => name)).toEqual([])
  })

  it('has a skip by the works from day 28, with this week’s thing on the top until you take it', () => {
    // 1. Set up: the day before, the day itself, and the same day with it gone
    const saves = [on(SKIP_DAY - 1), on(SKIP_DAY), on(SKIP_DAY, { taken: [IDS[0]!], skipDay: SKIP_DAY })]

    // 2. Do one thing: look by the works
    const looks = saves.map(save => lookOf(SKIP.room, SKIP.id, save))

    // 3. Check: nothing, the toaster, and then only the old signs
    expect(looks).toEqual([null, IDS[0], 'empty'])
  })

  it('keeps the note still with steady lights', () => {
    // 1. Set up: the first kerb day, at the door it is at
    const { room, id } = kerb.doorOnDay(3)

    // 2. Do one thing: watch it for four seconds, with things moving and with things calm
    const seconds = [0, 0.8, 1.6, 2.4, 3.2]
    const [moving, calm] = [false, true].map(isCalm => new Set(seconds.map(now => lookOf(room, id, on(3), now, isCalm))).size)

    // 3. Check: the corner lifts, or it does not
    expect([moving, calm]).toEqual([2, 1])
  })
})

describe('the bench in your room', () => {
  it('is not there until you have brought something home, and shows what is waiting and how far you have got', () => {
    // 1. Set up: nothing yet, the toaster on its way, on the bench, begun, and done
    const [toaster] = IDS as [string]
    const saves = [on(3), on(3, { taken: [toaster], underArm: [toaster] }), on(4, { taken: [toaster] }), on(4, { taken: [toaster], off: ['sticker'] }), on(4, { taken: [toaster], done: [toaster], jar: 3 })]

    // 2. Do one thing: look at the bench
    const looks = saves.map(save => lookOf(BENCH.room, BENCH.id, save))

    // 3. Check: nothing, an empty bench, the toaster, the toaster with bits beside it, and three screws in the jar. The puzzle tin isn’t there before the light
    expect(looks).toEqual([null, '/0/0/0', 'toaster/0/0/0', 'toaster/1/0/0', `/0/${levelOf(3)}/0`])
  })

  it('has a jar that shows the very first screw, and is full when all twelve are done', () => {
    // 1. Set up: every number there could be in it
    const counts = Array.from({ length: 37 }, (_, count) => count)

    // 2. Do one thing: see how high up the jar each one comes
    const levels = counts.map(levelOf)

    // 3. Check: empty is empty, one shows, it never goes down, and thirty-six is the top
    expect([levels[0], levels[1], levels.at(-1)]).toEqual([0, 1, JAR_LEVELS])
    expect(levels).toEqual(levels.toSorted((one, other) => one - other))
  })

  it('has a small picture of each of the twelve, and every one of them is a different shape', () => {
    // 1. Set up: the shape of each, with no colour in it
    const shapes = IDS.map(id => outlinedRows(`apart-${id}`).join('').replace(/[^.]/g, 'K'))

    // 2. Do one thing: throw away repeats
    const different = new Set(shapes)

    // 3. Check: twelve
    expect(different.size).toBe(12)
    expect(icon(`apart-${IDS[0]}`).width).toBeGreaterThan(0)
  })
})

describe('kerb day in the calendar', () => {
  it('is on the first Wednesday from the very first morning, with a picture and what it is', () => {
    // 1. Set up: the first morning of the game
    const save = newGame(1).save

    // 2. Do one thing: read Wednesday
    const { title, lines } = dayWords(save, 3)

    // 3. Check: it is there, in words and in the row
    expect([title, lines[0]]).toEqual(['Wednesday', 'Kerb day. People leave what’s broken outside, for anybody who wants it.'])
    expect(picturesOn(save, 3)).toEqual(['kerb-day'])
  })

  it('remembers that you brought something home, and is on no Wednesday after the last of the twelve', () => {
    // 1. Set up: a Thursday, with the toaster taken yesterday; and a Monday with all twelve taken
    const yesterday = on(4, { taken: [IDS[0]!], kerbDay: 3 })
    const over = on(50, { taken: IDS, done: IDS })

    // 2. Do one thing: read yesterday, and look at the next two Wednesdays
    const { lines } = dayWords(yesterday, 3)
    const pictures = [52, 59].flatMap(day => picturesOn(over, day))

    // 3. Check: what you did, and nothing to come
    expect(lines).toEqual(['Kerb day. You brought something home.'])
    expect(pictures).not.toContain('kerb-day')
  })
})
