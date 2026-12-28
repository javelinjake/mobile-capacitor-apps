import type { Path } from '@/world/stroll'
import { describe, expect, it } from 'vitest'
import { alongPath, longAs } from '@/world/stroll'

/** Ten along, and then ten down. */
const CORNER: Path = [[0, 0], [10, 0], [10, 10]]

describe('walking along a way across a map', () => {
  it('goes round the corners, and faces the way it is going', () => {
    // 1. Set up: a way with one corner in it

    // 2. Do one thing: go some of the way, and more of it
    const [early, late] = [alongPath(CORNER, 4), alongPath(CORNER, 13)]

    // 3. Check: along the first side facing right, and then down the second facing down
    expect(longAs(CORNER)).toBe(20)
    expect(early).toEqual({ x: 4, y: 0, heading: 'right' })
    expect(late).toEqual({ x: 10, y: 3, heading: 'down' })
  })

  it('waits its turn before the start, and stops at the end', () => {
    // 1. Set up: the same way

    // 2. Do one thing: ask for somebody still coming, and for somebody who got there long ago
    const [coming, there] = [alongPath(CORNER, -6), alongPath(CORNER, 99)]

    // 3. Check: one is back the way they came from, and the other is standing at the end
    expect(coming).toEqual({ x: -6, y: 0, heading: 'right' })
    expect(there).toEqual({ x: 10, y: 10, heading: 'down' })
  })
})
