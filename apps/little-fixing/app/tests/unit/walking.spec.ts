import type { Direction, Tile } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { createThumbs } from '@/game/thumbs'
import { createWalker } from '@/game/walker'

/** On foot. The bike has a test of its own. */
const SPEED = 5.4

/** Someone on open ground, or with walls where a test puts them. */
function walkerOn({ walls = [], heard = [] }: { walls?: Tile[], heard?: string[] } = {}) {
  return createWalker({ at: { x: 0, y: 0 }, facing: 'down' }, {
    isFree: tile => !walls.some(wall => wall.x === tile.x && wall.y === tile.y),
    goThrough: () => false,
    isWayBack: () => false,
    setOff: () => {},
    arrived: () => heard.push('arrived'),
    press: () => heard.push('pressed A'),
    goRound: () => null,
  })
}

describe('holding a direction', () => {
  it('follows the newest thumb, and falls back to the one still down', () => {
    // 1. Set up: an arrow is held, then a key as well
    const thumbs = createThumbs()
    thumbs.hold('pad', 'left')
    thumbs.hold('key', 'up')
    const both = thumbs.next()

    // 2. Do one thing: let go of the key
    thumbs.hold('key', null)

    // 3. Check: up while both were down, then left again
    expect([both, thumbs.next()]).toEqual(['up', 'left'])
  })

  it('counts a press too quick to see as one tile', () => {
    // 1. Set up: down and up again between two frames
    const thumbs = createThumbs()
    thumbs.hold('pad', 'right')
    thumbs.hold('pad', null)

    // 2. Do one thing: ask twice which way to walk
    const asked = [thumbs.next(), thumbs.next()]

    // 3. Check: once, and not again
    expect(asked).toEqual(['right', null])
  })

  it('lets go of everything at once', () => {
    // 1. Set up: a pad and a key both held
    const thumbs = createThumbs()
    thumbs.hold('pad', 'right')
    thumbs.hold('key', 'up')

    // 2. Do one thing: let go, as turning the phone does
    thumbs.letGo()

    // 3. Check: standing still
    expect(thumbs.next()).toBeNull()
  })
})

describe('walking', () => {
  it('goes at the same speed on a slow phone and a fast one', () => {
    // 1. Set up: the same ten seconds, cut into 60 frames a second and into 24
    const fast = walkerOn()
    const slow = walkerOn()

    // 2. Do one thing: hold right for all of it
    for (let frame = 0; frame < 600; frame++)
      fast.advance(1 / 60, SPEED, () => 'right')
    for (let frame = 0; frame < 240; frame++)
      slow.advance(1 / 24, SPEED, () => 'right')

    // 3. Check: both are 54 tiles along, which is 5.4 a second
    expect(fast.between.x).toBeCloseTo(54, 6)
    expect(slow.between.x).toBeCloseTo(54, 6)
  })

  it('always finishes the tile it is on', () => {
    // 1. Set up: part of the way to the next tile
    const walker = walkerOn()
    let held: Direction | null = 'right'
    walker.advance(0.05, SPEED, () => held)
    const partWay = walker.between.x

    // 2. Do one thing: let go
    held = null
    walker.advance(1, SPEED, () => held)

    // 3. Check: it stopped on the tile, not between two
    expect(partWay).toBeGreaterThan(0)
    expect(partWay).toBeLessThan(1)
    expect(walker.between).toEqual({ x: 1, y: 0 })
  })

  it('turns to face a wall without walking into it', () => {
    // 1. Set up: a wall to the left
    const heard: string[] = []
    const walker = walkerOn({ walls: [{ x: -1, y: 0 }], heard })

    // 2. Do one thing: hold left for a second
    for (let frame = 0; frame < 60; frame++)
      walker.advance(1 / 60, SPEED, () => 'left')

    // 3. Check: facing it, not moved, and the game was told once
    expect([walker.facing, walker.between, heard]).toEqual(['left', { x: 0, y: 0 }, ['arrived']])
  })

  it('walks to a tap, turns to it, and presses A once', () => {
    // 1. Set up: a way of two tiles, ending with a turn up and a press
    const heard: string[] = []
    const walker = walkerOn({ heard })
    walker.follow({ path: [{ x: 1, y: 0 }, { x: 2, y: 0 }], turn: 'up', then: 'press' })

    // 2. Do one thing: wait two seconds
    for (let frame = 0; frame < 120; frame++)
      walker.advance(1 / 60, SPEED, () => null)

    // 3. Check: there, facing up, and A was pressed one time
    expect([walker.at, walker.facing]).toEqual([{ x: 2, y: 0 }, 'up'])
    expect(heard.filter(word => word === 'pressed A')).toHaveLength(1)
  })

  it('gives up a tapped walk as soon as a thumb steers', () => {
    // 1. Set up: on the way right
    const walker = walkerOn()
    walker.follow({ path: [{ x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }], turn: null, then: null })
    walker.advance(0.1, SPEED, () => null)

    // 2. Do one thing: steer down for one tile, then let go and wait
    walker.advance(0.2, SPEED, () => 'down')
    walker.advance(1, SPEED, () => null)

    // 3. Check: it went down, and never carried on right
    expect(walker.at).toEqual({ x: 1, y: 1 })
    expect(walker.isFollowing).toBe(false)
  })
})
