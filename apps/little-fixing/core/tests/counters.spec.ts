import type { RoomId, Tile, Who } from '../src/index'
import { describe, expect, it } from 'vitest'
import { targetFrom, walkTo } from '../src/places/looking'
import { rooms } from '../src/places/rooms'
import { trail } from '../src/places/route'
import { labelFor, press } from '../src/play/press'
import { village } from '../src/rules/village'
import { fitted, saveWith } from './save-with'

/** Everybody who stands behind a counter, by where, the tile you stand on to talk to them over it, and one you come from. */
const SERVED: [RoomId, string, Who, Tile, Tile][] = [
  ['post-office', 'counter', 'Pat', { x: 5, y: 4 }, { x: 5, y: 8 }],
  ['cafe', 'counter', 'Sunita', { x: 8, y: 4 }, { x: 6, y: 8 }],
  ['shop', 'till', 'Bex', { x: 12, y: 5 }, { x: 10, y: 6 }],
  ['chandlery', 'counter', 'Dov', { x: 7, y: 4 }, { x: 5, y: 8 }],
  ['pier', 'candyfloss', 'Kit', { x: 35, y: 13 }, { x: 36, y: 14 }],
]
const save = saveWith({ day: 30, minute: 600, open: village.areas.map(({ id }) => id), fitted: fitted(...village.parts.map(({ id }) => id)), hasTicket: true })
const behind = (room: RoomId, spot: string, who: Who) => [{ who, at: rooms[room].spots[spot]!.at }]
const pat = behind('post-office', 'counter', 'Pat')
const counter = rooms['post-office'].things.find(({ id }) => id === 'counter')!

describe('talking over a counter', () => {
  it.each(SERVED)('is where a tap on them takes you: %s, %s, %s', (room, spot, who, front, from) => {
    // 1. Set up: in front of it, a few steps back, with them behind their counter
    const people = behind(room, spot, who)

    // 2. Do one thing: tap them
    const { path, turn, then } = walkTo(rooms[room], save, from, people[0]!.at, people)

    // 3. Check: to the front of it and no further, facing them, and A is for them, whatever is on the counter
    expect(path.at(-1)).toEqual(front)
    expect([turn, then]).toEqual(['up', 'press'])
    expect(targetFrom(rooms[room], save, front, 'up', people, who)).toEqual({ who })
  })

  it('is where the footprints go too', () => {
    // 1. Set up: the second morning, just inside the post office
    const morning = saveWith({ day: 2, minute: 600, open: ['home', 'street'], fitted: fitted('gate-handle') })

    // 2. Do one thing: ask the way to Pat
    const path = trail(village, morning, { room: 'post-office', at: { x: 5, y: 8 } }, { who: 'Pat' }, pat)

    // 3. Check: up to the front of the counter, and not round the back
    expect(path.at(-1)).toEqual({ x: 5, y: 4 })
  })

  it('is what A does straight across from them, unless you can buy something there or have something to mend', () => {
    // 1. Set up: across from Sunita, from Bex at the till and from Pat, and in front of a tap nobody has mended, with Sunita behind it
    const tap = saveWith({ ...save, fitted: {}, asked: ['steam-tap-knob'] })
    const people = [{ who: 'Sunita' as const, at: { x: 7, y: 1 } }]

    // 2. Do one thing: see what A is for, with nobody tapped
    const targets = [
      targetFrom(rooms.cafe, save, { x: 8, y: 4 }, 'up', behind('cafe', 'counter', 'Sunita')),
      targetFrom(rooms.shop, save, { x: 12, y: 5 }, 'up', behind('shop', 'till', 'Bex')),
      targetFrom(rooms['post-office'], save, { x: 5, y: 4 }, 'up', pat),
      targetFrom(rooms.cafe, tap, { x: 7, y: 4 }, 'up', people),
    ]

    // 3. Check: the two people, then Pat’s counter, and then the tap
    expect(targets.slice(0, 2)).toEqual([{ who: 'Sunita' }, { who: 'Bex' }])
    expect(targets[2]).toEqual({ thing: counter })
    expect(targets[3]).toEqual({ thing: expect.objectContaining({ id: 'steam-tap-knob' }) })
  })

  it('is not done along one, from the end', () => {
    // 1. Set up: at the left end of Pat’s counter, with Pat round at the other end of it
    const people = [{ who: 'Pat' as const, at: { x: 9, y: 2 } }]

    // 2. Do one thing: face along it
    const target = targetFrom(rooms['post-office'], save, { x: 2, y: 3 }, 'right', people, 'Pat')

    // 3. Check: only the counter
    expect(target).toEqual({ thing: counter })
  })
})

describe('a counter you can buy things at', () => {
  it('gives you the choice while whoever keeps it is in, and goes straight to the shop when they are out', () => {
    // 1. Set up: at Pat’s counter, with Pat in and with Pat out
    const target = { thing: counter }

    // 2. Do one thing: read what A will do, and press it
    const [isIn, isOut] = [pat, []].map(people => [labelFor(village, save, target, people), press(village, save, target, 0, people).then])

    // 3. Check: a word or the shop, and only the shop
    expect(isIn).toEqual(['Talk to Pat, or buy', { kind: 'served', seller: 'Pat' }])
    expect(isOut).toEqual(['See what’s for sale', { kind: 'counter', seller: 'Pat' }])
  })

  it('still takes your parcels before anything else', () => {
    // 1. Set up: a parcel in your bag, and Pat in
    const carrying = saveWith({ ...save, canCarry: 4, carrying: [{ part: 'plant-labels', plastic: 'PETG', for: 'shop' } as never] })

    // 2. Do one thing: read what A will do
    const label = labelFor(village, carrying, { thing: counter }, pat)

    // 3. Check: post them
    expect(label).toBe('Post the parcels')
  })
})
