import type { RoomId, Save, Tile } from '@ld/little-fixing-core'
import type { Place } from '@/world/places/types'
import { isFree, rooms, TILE, village } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { newGame } from '@/game/store'
import { places } from '@/world/places'
import { standInCanvas } from './canvas'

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

describe('what is too solid to be seen through', () => {
  beforeEach(() => standInCanvas())
  afterEach(() => void vi.restoreAllMocks())

  it.each([
    ['tea-room', 'teapot'],
    ['much-rattling', 'lamp-post'],
  ] as const)('never has anybody standing with their face behind it: in the %s, the %s', (room, name) => {
    // 1. Set up: where it is drawn, broken and mended, and the face of somebody on every tile you can stand on
    const thing = find(room, name)
    const boxes = [start, done].map((save) => {
      const now = thing.now!({ save, now: 0, isCalm: true, lamps: 1, you: { x: 0, y: 0 } })!
      const { width, height } = typeof thing.looks === 'function' ? thing.looks(now) : thing.looks[now]!()
      const bottom = thing.feet + (thing.at?.({ save, now: 0, isCalm: true, lamps: 1, you: { x: 0, y: 0 } }).y ?? 0)
      return { left: thing.x, right: thing.x + width, top: bottom - height, bottom }
    })
    const { width: across, height: down } = rooms[room]
    const open = Array.from({ length: across * down }, (_, index) => ({ x: index % across, y: Math.floor(index / across) })).filter(tile => isFree(rooms[room], start, tile, []))
    const isHidden = (tile: Tile) => feetOn(tile) < thing.feet && boxes.some(({ left, right, top, bottom }) => {
      const [face, chin] = [feetOn(tile) - 24, feetOn(tile) - 12]
      return Math.min(right, tile.x * TILE + 13) - Math.max(left, tile.x * TILE + 3) > 5 && Math.min(bottom, chin) - Math.max(top, face) > 4
    })

    // 2. Do one thing: look for a tile where it would cover the face of whoever stood there
    const hidden = open.filter(isHidden)

    // 3. Check: there is none
    expect(open.length).toBeGreaterThan(50)
    expect(hidden).toEqual([])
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
