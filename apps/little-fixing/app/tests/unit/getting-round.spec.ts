import type { RoomId, Save } from '@ld/little-fixing-core'
import type { Moment } from '@/world/places/types'
import { isThere, press, rooms, village } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { newGame } from '@/game/store'
import { places } from '@/world/places'
import { standInCanvas } from './canvas'

const start = newGame(1).save
const TODAY = 60
/** Half past one on a day with everything mended long ago but `part`, which is not in yet, or went in so many mornings ago. */
function mendedAgo(part: string, mornings: number | null): Save {
  const fitted = Object.fromEntries(village.parts.map(({ id, plastic, pieces = 1 }) => [id, { day: 1, plastic, pieces }]))
  const { [part]: gone, ...rest } = fitted
  const back = mornings === null ? {} : { [part]: { ...gone!, day: TODAY - mornings } }
  return { ...start, day: TODAY, minute: 810, hasTicket: true, place: 'works-3', asked: village.parts.map(({ id }) => id), seen: ['meeting-ida'], fitted: { ...rest, ...back } }
}
const at = (save: Save): Moment => ({ save, now: 0, isCalm: true, lamps: 1, you: { x: 0, y: 0 } })
const spriteOf = (room: RoomId, name: string) => places[room]!.sprites.find(sprite => sprite.name === name)!
const lookOf = (room: RoomId, name: string, save: Save) => spriteOf(room, name).now!(at(save))
const wordsOf = (room: RoomId, id: string, save: Save) => press(village, save, { thing: rooms[room].things.find(thing => thing.id === id)! }, 0.5).says.map(({ words }) => words).join(' ')

beforeEach(() => standInCanvas())
afterEach(() => vi.restoreAllMocks())

/** The room, the picture, the thing whose words go with it, and the part. */
const together: [RoomId, string, string, string][] = [
  ['bathroom', 'laundry', 'laundry', 'shower-bracket'],
  ['flats', 'devs-bed', 'devs-bed', 'washing-machine-foot'],
  ['flats', 'wrens-bed', 'wrens-bed', 'star-map-pins'],
  ['cafe', 'tea-table', 'tea-table', 'music-box-key'],
  ['cafe', 'corner-table', 'corner-table', 'suitcase-wheel'],
  ['cottage', 'jigsaw', 'jigsaw', 'tram-lever'],
  ['post-office', 'pile', 'pile', 'parcel-scale-feet'],
  ['post-office', 'postcards', 'postcards', 'lens-gear'],
  ['street', 'telescope', 'telescope', 'lens-gear'],
  ['harbour', 'notice', 'notice', 'lens-gear'],
  ['allotments', 'footprints', 'onions', 'seed-drill-wheel'],
  ['station', 'truck', 'truck', 'works-door-crank'],
  ['observatory', 'seat-back', 'seat', 'walking-stick-foot'],
  ['observatory', 'plate', 'plate', 'lens-gear'],
  ['dome', 'cups', 'cups', 'star-map-pins'],
  ['lighthouse', 'table', 'table', 'lens-gear'],
  ['works', 'drawing-board', 'drawing-board', 'pattern-drawer-pulls'],
  ['works', 'coat-hooks', 'coat-hooks', 'canteen-urn-tap'],
  ['works', 'table-0', 'mug-rings', 'canteen-urn-tap'],
  ['works', 'table-1', 'dominoes', 'canteen-urn-tap'],
  ['works', 'bicycle', 'old-gear', 'belt-roller'],
  ['works', 'truck', 'truck', 'belt-roller'],
]

describe('a picture and its words', () => {
  it.each(together)('change together in the %s: the %s with the %s, the morning after the %s', (room, picture, thing, part) => {
    // 1. Set up: before the part is in, the day it goes in, and the next morning
    const days = [null, 0, 1].map(mornings => mendedAgo(part, mornings))

    // 2. Do one thing: look at the picture and read the words each time
    const [before, sameDay, morning] = days.map(save => ({ look: lookOf(room, picture, save), words: wordsOf(room, thing, save) }))

    // 3. Check: neither has moved on the day, and both have by the morning
    expect(sameDay).toEqual(before)
    expect(morning!.look).not.toBe(before!.look)
    expect(morning!.words).not.toBe(before!.words)
  })
})

describe('the canteen', () => {
  it('has nobody at its tables until the day of the first sitting', () => {
    // 1. Set up: half past one, the day the tap goes in and the day after
    const days = [0, 1].map(mornings => mendedAgo('canteen-urn-tap', mornings))

    // 2. Do one thing: count who is sitting down
    const sitting = days.map(save => places.works!.sprites.filter(({ name, now }) => name.startsWith('sitter-') && now!(at(save)) !== null).length)

    // 3. Check: nobody, and then the eleven Sunita counts
    expect(sitting).toEqual([0, 11])
  })
})

describe('the lighthouse, seen from the hill', () => {
  it('has no beam until the last of the eight pieces is in', () => {
    // 1. Set up: seven pieces up there, and all eight
    const lit = mendedAgo('lens-gear', 0)
    const seven = { ...lit, fitted: { ...lit.fitted, 'lens-gear': { ...lit.fitted['lens-gear']!, pieces: 7 } } }

    // 2. Do one thing: look for the beam
    const beams = [seven, lit].map(save => lookOf('observatory', 'far-beam', save) !== null)

    // 3. Check: dark, and then lit that very night
    expect(beams).toEqual([false, true])
  })
})

describe('the lens, while Len says to give it a minute', () => {
  it('has all eight pieces under it, and is dark and still until the light has been round', () => {
    // 1. Set up: the last piece just in, and the same night once it has all been seen
    const waiting = mendedAgo('lens-gear', 0)
    const over = { ...waiting, seen: [...waiting.seen, 'the-light'] }
    const names = ['lens-ring', 'lens-lit', 'ships', 'arms', 'post-lamp']
    const shining = (save: Save) => places['lens-room']!.glows.map(({ when }) => !when || when(save))

    // 2. Do one thing: look at the ring, the lens, the boats out at sea and the lamp somebody brought, a second on
    const [before, after] = [waiting, over].map(save => names.map(name => spriteOf('lens-room', name).now!({ ...at(save), now: 1, isCalm: false })))

    // 3. Check: a whole ring that has not moved, by the light of the lamp. Then it turns and shines, and the lamp has gone
    expect(before).toEqual(['8/0', null, null, null, 'plain'])
    expect(after!.map(look => look !== null)).toEqual([true, true, true, true, false])
    expect(after![0]).toMatch(/^8\/[1-7]$/)
    expect([waiting, over].map(shining)).toEqual([[false, true], [true, false]])
  })
})

describe('the chalks in the second bay', () => {
  it('stand on the tile you press, for as long as the gear is on the floor', () => {
    // 1. Set up: before Ida asks for the gear, and after, with one bay and with two
    const early = { ...mendedAgo('lens-gear', null), asked: [] }
    const saves = [early, { ...early, asked: ['lens-gear'] }, { ...early, asked: ['lens-gear'], place: 'works-1' as const }]
    const thing = rooms.works.things.find(({ id }) => id === 'chalks')!
    const [tile] = thing.at

    // 2. Do one thing: look for the tin, the gear and the thing you press
    const found = saves.map(save => [lookOf('works', 'chalks', save) !== null, lookOf('works', 'chalk-gear', save) !== null, isThere(save, thing)])

    // 3. Check: all three or none, and the tin is drawn on its own tile
    const { x, feet } = spriteOf('works', 'chalks')
    expect(found).toEqual([[false, false, false], [true, true, true], [false, false, false]])
    expect({ x: Math.floor(x / 16), y: Math.floor(feet / 16) }).toEqual(tile)
  })
})
