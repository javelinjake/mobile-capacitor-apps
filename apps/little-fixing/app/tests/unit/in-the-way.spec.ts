import type { RoomId, Save, Tile } from '@ld/little-fixing-core'
import type { Place } from '@/world/places/types'
import { rooms, TILE, village } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { newGame } from '@/game/store'
import { places } from '@/world/places'

const start = newGame(1).save
const done: Save = { ...start, day: 60, fitted: Object.fromEntries(village.parts.map(({ id, plastic, pieces = 1 }) => [id, { day: 1, plastic, pieces }])) }

const find = (room: RoomId, name: string) => places[room]!.sprites.find(sprite => sprite.name === name)!
const alphaOf = (room: RoomId, name: string, you: Tile, save: Save) => find(room, name).alpha!({ save, now: 0, isCalm: false, lamps: 1, you })
/** The bottom of a tile, which is what somebody standing on it is sorted by. */
const feetOn = ({ y }: Tile) => (y + 1) * TILE

/** Every tile from one column to another, on each of these rows. */
const block = (from: number, to: number, rows: number[]) => rows.flatMap(y => Array.from({ length: to - from + 1 }, (_, index) => ({ x: from + index, y })))

describe('something tall in the middle of a room', () => {
  it.each([
    ['lens-room', 'lens', block(4, 8, [0, 1, 2, 3])],
    ['lens-room', 'lens-lit', block(4, 8, [0, 1, 2, 3])],
    ['dome', 'telescope', block(8, 10, [0, 1, 2, 3])],
    ['cafe', 'tea-table', block(1, 3, [4])],
    ['cafe', 'corner-table', block(10, 12, [6])],
  ] as const)('lets you see yourself through it: in the %s, the %s', (room, name, behind) => {
    // 1. Set up: the tile you come in on, well out of its way
    const inFront = Object.values(rooms[room].entrances)[0]!.at

    // 2. Do one thing: go and stand on every tile behind it, before anything is mended and after
    const seen = [start, done].flatMap(save => behind.map(you => alphaOf(room, name, you, save)))

    // 3. Check: you can be seen from all of them, and it is solid again when you come round to the front
    expect(seen.filter(alpha => alpha > 0.5)).toEqual([])
    expect(alphaOf(room, name, inFront, done)).toBe(1)
  })
})

describe('the ring under the lens', () => {
  it('lies flat, so whoever stands beside it stands in front of it', () => {
    // 1. Set up: where Ida stands to watch you, and the same on the other side
    const { spots } = rooms['lens-room']
    const beside = [spots['by-lens-gear']!.at, { x: 9, y: 6 }]

    // 2. Do one thing: find the ring, and what stands up in the middle of it
    const [ring, lens] = [find('lens-room', 'lens-ring'), find('lens-room', 'lens')]

    // 3. Check: the ring is on the floor and is what you put the pieces in, and the lens is behind both of those people
    expect([ring.layer, ring.part]).toEqual(['floor', 'lens-gear'])
    expect(lens.part).toBeUndefined()
    expect(beside.filter(tile => feetOn(tile) <= lens.feet)).toEqual([])
  })
})

describe('a seat', () => {
  it('is a place somebody can really be, and high enough to be worth having', () => {
    // 1. Set up: every seat in the village, on the first day and with everything mended. A height can go by the save
    const seats = [start, done].flatMap(save => (Object.entries(places) as [RoomId, Place][]).flatMap(([room, place]) =>
      Object.entries(place.seats ?? {}).map(([spot, height]) => ({ room, spot, height: typeof height === 'number' ? height : height(save) }))))

    // 2. Do one thing: look for each of them on the map
    const lost = seats.filter(({ room, spot }) => !rooms[room].spots[spot])

    // 3. Check: all there, with Ines and Mrs Lall in the café among them, and nobody up in the air
    expect(lost).toEqual([])
    expect(seats.filter(({ room }) => room === 'cafe').map(({ spot }) => spot)).toEqual(['writing', 'table', 'writing', 'table'])
    expect(seats.filter(({ height }) => height <= 0 || height >= TILE)).toEqual([])
  })
})
