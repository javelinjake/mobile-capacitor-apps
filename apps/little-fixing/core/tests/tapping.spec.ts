import type { Tile } from '../src/rules/walk'
import { describe, expect, it } from 'vitest'
import { bedroom, garden } from '../src/places/home'
import { isFree, isOpenGround, stepAside, targetOn, walkTo } from '../src/places/looking'
import { whereIs } from '../src/places/people'
import { rooms } from '../src/places/rooms'
import { village } from '../src/rules/village'
import { findPath, waysFrom } from '../src/rules/walk'
import { everywhere, fitted, saveWith } from './save-with'

const start = bedroom.entrances.start!.at
const bex = [{ who: 'Bex', at: bedroom.spots.bex!.at }] as const
const frontDoor: Tile = { x: 13, y: 7 }
const gate: Tile = { x: 13, y: 11 }
const lane: Tile = { x: 13, y: 12 }
const open = saveWith({ open: ['home', 'street'], fitted: fitted('gate-handle') })

describe('a tap', () => {
  it('walks up to a shut gate, turns to it and stops', () => {
    // 1. Set up: standing at the front door with the gate shut
    const save = saveWith()

    // 2. Do one thing: tap the gate, then tap the lane behind it
    const atGate = walkTo(garden, save, frontDoor, gate, [])
    const pastGate = walkTo(garden, save, frontDoor, lane, [])

    // 3. Check: both end on the tile inside the gate, and the first one presses A
    expect(atGate.path.at(-1)).toEqual({ x: 13, y: 10 })
    expect([atGate.turn, atGate.then]).toEqual(['down', 'press'])
    expect(pastGate.path.at(-1)).toEqual({ x: 13, y: 10 })
  })

  it('walks through the gate once it is open', () => {
    // 1. Set up: the same spot, with the gate open
    const save = open

    // 2. Do one thing: tap the lane
    const walk = walkTo(garden, save, frontDoor, lane, [])

    // 3. Check: it goes straight through
    expect(walk.path).toContainEqual(gate)
    expect(walk.path.at(-1)).toEqual(lane)
  })

  it('walks up to an open gate too, when its handle has cracked and Bex wants another', () => {
    // 1. Set up: the gate is open, and she has asked for a second handle
    const save = { ...open, asked: ['gate-handle'] }

    // 2. Do one thing: tap the gate from inside, and from the lane
    const walks = [frontDoor, lane].map(from => walkTo(garden, save, from, gate, []))

    // 3. Check: both times you stop beside it, facing it, and A is pressed
    expect(walks.map(walk => [walk.path.at(-1) ?? lane, walk.turn, walk.then])).toEqual([
      [{ x: 13, y: 10 }, 'down', 'press'],
      [lane, 'up', 'press'],
    ])
  })

  it('goes in at the old station while the clock over the door wants a new hand, until you have the hand with you', () => {
    // 1. Set up: by the door in the allotments, with the hand drooping and asked for again, and then with the new one in your hands
    const { allotments } = rooms
    const by = { x: 19, y: 6 }
    const drooping = saveWith({ day: 25, open: everywhere, fitted: { ...fitted('station-clock-hand'), 'station-clock-hand': { day: 23, plastic: 'PLA', pieces: 1 } }, asked: ['station-clock-hand'], measured: ['station-clock-hand'] })
    const carrying = { ...drooping, carrying: [{ part: 'station-clock-hand', plastic: 'ASA' as const }] }
    const doorway: Tile[] = [{ x: 19, y: 4 }, { x: 20, y: 4 }, { x: 20, y: 2 }]

    // 2. Do one thing: tap the doorway, and the clock beside and above it
    const [empty, withIt] = [drooping, carrying].map(save => doorway.map(tile => walkTo(allotments, save, by, tile, []).then))
    const clock = [{ x: 18, y: 4 }, { x: 19, y: 0 }].map(tile => walkTo(allotments, drooping, by, tile, []).then)

    // 3. Check: through the door with empty hands, to the clock with the hand, and the clock itself is always the clock
    expect(empty).toEqual(['step', 'step', 'step'])
    expect(withIt).toEqual(['press', 'press', 'press'])
    expect(clock).toEqual(['press', 'press'])
  })

  it('uses the printer when you tap the top of it, up on the wall', () => {
    // 1. Set up: in the middle of your room
    const save = saveWith()

    // 2. Do one thing: tap the tile above the printer’s own
    const walk = walkTo(bedroom, save, start, { x: 7, y: -1 }, bex)

    // 3. Check: you stand in front of it, facing it, and A is pressed
    expect(walk.path.at(-1)).toEqual({ x: 7, y: 1 })
    expect([walk.turn, walk.then]).toEqual(['up', 'press'])
  })

  it('turns to a person and talks, from whichever side is nearest', () => {
    // 1. Set up: you in your room, level with Bex and two tiles to her left
    const save = saveWith()
    const from = { x: 5, y: 4 }

    // 2. Do one thing: tap her head, which is on the tile above her feet
    const walk = walkTo(bedroom, save, from, { x: 7, y: 3 }, bex)

    // 3. Check: you stop beside her, facing her, and A is pressed
    expect(walk.path.at(-1)).toEqual({ x: 6, y: 4 })
    expect([walk.turn, walk.then]).toEqual(['right', 'press'])
  })

  it('goes down stairs you tap', () => {
    // 1. Set up: in your room
    const save = saveWith()

    // 2. Do one thing: tap the stairs
    const walk = walkTo(bedroom, save, start, { x: 5, y: 10 }, bex)

    // 3. Check: up to them, then one step more
    expect(walk.path.at(-1)).toEqual({ x: 5, y: 9 })
    expect([walk.turn, walk.then]).toEqual(['down', 'step'])
  })

  it('walks to the bed from across the room, which has its back to the wall', () => {
    // 1. Set up: at the printer. The bed is against the left edge of the map.
    const from = { x: 7, y: 1 }

    // 2. Do one thing: tap the bed
    const walk = walkTo(bedroom, saveWith(), from, { x: 1, y: 3 }, [])

    // 3. Check: you end beside it, facing it, and never leave the room on the way
    expect(walk.path.at(-1)!.x).toBe(2)
    expect(walk.path.every(({ x }) => x >= 0 && x < bedroom.width)).toBe(true)
    expect([walk.turn, walk.then]).toEqual(['left', 'press'])
  })
})

describe('open ground', () => {
  it('is anywhere with nobody there, nothing to use and no door', () => {
    // 1. Set up: your room with Bex in it, and the garden with the gate shut and open
    const inside = (tile: Tile) => isOpenGround(bedroom, saveWith(), tile, bex)
    const outside = (save: typeof open) => isOpenGround(garden, save, gate, [])
    const [{ at }] = bex

    // 2. Do one thing: ask about the floor and a wall, Bex and her head, the printer and the top of it, the stairs, and the gate
    const floor = [{ x: 9, y: 8 }, { x: 0, y: -3 }].map(inside)
    const something = [at, { ...at, y: at.y - 1 }, { x: 7, y: 0 }, { x: 7, y: -1 }, { x: 5, y: 10 }].map(inside)

    // 3. Check: the floor and the wall are, nothing else is, and the gate is once it is mended
    expect(floor).toEqual([true, true])
    expect(something).toEqual([false, false, false, false, false])
    expect([saveWith(), open].map(outside)).toEqual([false, true])
  })
})

describe('the way there', () => {
  it('has no way to a tile off the edge, however free the end of the row above is', () => {
    // 1. Set up: an open field, five by five
    const ways = waysFrom({ width: 5, height: 5 }, () => true, { x: 2, y: 2 })

    // 2. Do one thing: ask for a tile just off each side
    const off = [{ x: -1, y: 2 }, { x: 5, y: 2 }, { x: 2, y: -1 }, { x: 2, y: 5 }].map(ways.to)

    // 3. Check: none
    expect(off).toEqual([null, null, null, null])
  })

  it('out of the garden is through the gate, and only once it is mended', () => {
    // 1. Set up: the front door, and the far end of the lane
    const end = { x: 25, y: 13 }

    // 2. Do one thing: look for a way with the gate shut, and with it open
    const [shut, through] = [saveWith(), open].map(save => findPath(garden, tile => isFree(garden, save, tile, []), frontDoor, end))

    // 3. Check: none, and then straight through it
    expect(shut).toBeNull()
    expect(through).toContainEqual(gate)
  })
})

describe('somebody in the room', () => {
  it('is in your way where they stand, and nowhere else', () => {
    // 1. Set up: Bex’s tile
    const { at } = bex[0]

    // 2. Do one thing: try it while she is there, and while she is out
    const free = [bex, []].map(people => isFree(bedroom, saveWith(), at, people))
    const found = [bex, []].map(people => targetOn(bedroom, saveWith(), at, people))

    // 3. Check: a person, and then bare floor
    expect(free).toEqual([false, true])
    expect(found).toEqual([{ who: 'Bex' }, null])
  })

  it('comes to watch while you carry what they asked for', () => {
    // 1. Set up: empty hands, and then the handle in them
    const empty = saveWith({ asked: ['gate-handle'], seen: ['first-morning'] })
    const carrying = { ...empty, carrying: [{ part: 'gate-handle', plastic: 'ASA' as const }] }

    // 2. Do one thing: ask where Bex is
    const where = [empty, carrying].map(save => whereIs(village, save, 'Bex')?.room)

    // 3. Check: your bedroom, and then the garden
    expect(where).toEqual(['bedroom', 'garden'])
  })
})

describe('something that appears where you are standing', () => {
  // The soup stall goes up at four on a Friday.
  const soup = { x: 31, y: 21 }
  const friday = (minute: number) => saveWith({ day: 19, minute, open: everywhere, fitted: fitted('gate-handle', 'lantern-clips') })

  it('moves you to the nearest place with a way out', () => {
    // 1. Set up: the quay on a Friday with the market up, and the ways out of it
    const save = friday(16 * 60)
    const { harbour } = rooms

    // 2. Do one thing: ask where to stand instead
    const clear = stepAside(harbour, save, soup, [])!

    // 3. Check: a couple of steps away, free, and joined to the street
    expect(Math.abs(clear.x - soup.x) + Math.abs(clear.y - soup.y)).toBeLessThanOrEqual(3)
    expect(isFree(harbour, save, clear, [])).toBe(true)
    expect(waysFrom(harbour, tile => isFree(harbour, save, tile, []), clear).to(harbour.entrances['from-street']!.at)).not.toBeNull()
  })

  it('leaves you alone until there is something there', () => {
    // 1. Set up: the same tile five minutes before
    const save = friday(16 * 60 - 5)

    // 2. Do one thing: ask the same
    const clear = stepAside(rooms.harbour, save, soup, [])

    // 3. Check: stay where you are
    expect(clear).toBeNull()
  })
})
