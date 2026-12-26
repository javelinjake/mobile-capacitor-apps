import type { Laid } from '../src/bench/grid'
import type { Block } from '../src/rules/types'
import type { Direction } from '../src/rules/walk'
import { describe, expect, it } from 'vitest'
import { landing, stepped, turnedTo } from '../src/bench'

/** A cube in the back left corner of a plate five across. */
const cube: Laid = { x: 0, y: 0, block: [2, 2, 2] }

describe('a block in your hand', () => {
  it('comes down on the nearest squares that have room for it, and never on top of anything', () => {
    // 1. Set up: a two by two held square over the cube, and then a little nearer the middle of the plate
    const places = [{ x: 0.2, y: 0.1 }, { x: 1.4, y: 0.6 }]

    // 2. Do one thing: ask where each would come down
    const lands = places.map(over => landing(5, [cube], [2, 2, 1], over))

    // 3. Check: there is nowhere near enough the first time, and beside the cube the second
    expect(lands).toEqual([null, { x: 2, y: 1 }])
  })

  it('is as good as inside when it is held a little over the edge, and is off the plate when it is held further', () => {
    // 1. Set up: one over the right hand edge, one with its middle just past it, and one well away
    const places = [{ x: 3.6, y: 2 }, { x: 4.4, y: 2 }, { x: 6, y: 2 }]

    // 2. Do one thing: ask where each would come down
    const lands = places.map(over => landing(5, [], [2, 2, 1], over))

    // 3. Check: the last squares there are, twice, and then nowhere
    expect(lands).toEqual([{ x: 3, y: 2 }, { x: 3, y: 2 }, null])
  })

  it('does not change its mind while a finger rests between two squares', () => {
    // 1. Set up: a finger trembling either side of half way between two squares, and then moving on
    const trembling = [1.45, 1.55, 1.48, 1.56, 1.8]

    // 2. Do one thing: ask each time, saying what it was before
    const lands = trembling.reduce<{ x: number, y: number }[]>((before, x) => [...before, landing(5, [], [1, 1, 1], { x, y: 0 }, before.at(-1) ?? null)!], [])

    // 3. Check: the same square until it has clearly gone, and then the next
    expect(lands.map(({ x }) => x)).toEqual([1, 1, 1, 1, 2])
  })

  it('stays on the plate when it is turned at the front of it', () => {
    // 1. Set up: a long one lying along the front, and another along the right hand side
    const places = [{ x: 0, y: 4, now: [1, 4, 1] as Block }, { x: 4, y: 1, now: [4, 1, 1] as Block }]

    // 2. Do one thing: turn each of them the other way, which would hang off the edge
    const lands = places.map(({ x, y, now }) => turnedTo(5, [], now, { x, y }))

    // 3. Check: both are brought in as far as they need to be, and no further
    expect(lands).toEqual([{ x: 0, y: 1 }, { x: 1, y: 1 }])
  })

  it('goes a square at a time with the arrows, and over the top of whatever is in the way', () => {
    // 1. Set up: one square on its own at the left, with the cube between it and the back
    const laid: Laid = { x: 0, y: 3, block: [1, 1, 1] }
    const others: Laid[] = [{ ...cube, y: 1 }]

    // 2. Do one thing: press each arrow once
    const goes = (['right', 'up', 'down', 'left'] as Direction[]).map(way => stepped(5, others, laid, way))

    // 3. Check: one along, over the cube to the back, one nearer, and nowhere to the left of the edge
    expect(goes).toEqual([{ x: 1, y: 3 }, { x: 0, y: 0 }, { x: 0, y: 4 }, null])
  })

  it('can get to every place there is with only the arrows', () => {
    // 1. Set up: a plate with two things in awkward places, and a block two across at the back left
    const others: Laid[] = [{ x: 2, y: 0, block: [1, 3, 1] }, { x: 0, y: 3, block: [2, 1, 1] }]
    const start = { x: 0, y: 0 }

    // 2. Do one thing: go everywhere the arrows go from there
    const seen = new Map([['0,0', start]])
    for (const at of seen.values()) {
      for (const way of ['up', 'down', 'left', 'right'] as Direction[]) {
        const next = stepped(5, others, { ...at, block: [2, 1, 1] }, way)
        if (next)
          seen.set(`${next.x},${next.y}`, next)
      }
    }

    // 3. Check: both corners on the far side, and the two rows at the front
    expect([...seen.keys()]).toEqual(expect.arrayContaining(['3,0', '3,2', '2,3', '3,4', '0,4', '0,2']))
  })
})
