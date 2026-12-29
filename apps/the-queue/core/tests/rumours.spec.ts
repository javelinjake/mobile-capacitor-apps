import { describe, expect, it } from 'vitest'
import { PLACES, rumourHere, spread, wayThere, worth } from '../src'
import { queueAt } from './queue-at'

describe('a rumour', () => {
  it('is worth 1.2 on arriving and 1.5 by four fifths of the way', () => {
    // 1. Set up: just arrived, and most of the way to the next place
    const arrived = queueAt({ place: 2, people: 600 })
    const nearly = queueAt({ place: 2, people: 600 * (9000 / 600) ** 0.8 })
    // 2. Check: the least and the most it can be
    expect(worth(arrived)).toBeCloseTo(1.2)
    expect(worth(nearly)).toBeCloseTo(1.5)
    // 3. Check: it doesn't go any higher
    expect(worth(queueAt({ place: 2, people: 8_999 }))).toBe(1.5)
    expect(wayThere(arrived)).toBe(0)
  })

  it.each([1, 2, 3, 4, 5])('at place %i never drops you to an earlier place', (place) => {
    // 1. Set up: some way past where the place starts
    const q = queueAt({ place, people: PLACES[place]!.people * 2, arrivals: 10 })
    // 2. Do one thing: spread it
    const after = spread(q)
    // 3. Check: the same place, at its starting length, and people arrive faster for good
    expect(after.place).toBe(place)
    expect(after.people).toBe(PLACES[place]!.people)
    expect(after.arrivals).toBeCloseTo(10 * worth(q))
  })

  it('can’t be spread twice', () => {
    // 1. Set up: cheese, already spread
    const q = spread(queueAt({ place: 2, people: 5000 }))
    // 2. Do one thing: try again
    // 3. Check: nothing happens, and it isn't offered
    expect(spread(q)).toBe(q)
    expect(rumourHere(q)).toBeNull()
  })

  it('is gone once the queue has moved on', () => {
    // 1. Set up: on the bypass, with cheese never spread
    const q = queueAt({ place: 3, people: 9_000 })
    // 2. Do one thing: spread what there is
    // 3. Check: it's the bypass rumour, not the one they left behind
    expect(spread(q).rumours).toEqual(['free'])
  })

  it('isn’t there at the door, or all the way round', () => {
    expect(rumourHere(queueAt({ place: 0 }))).toBeNull()
    expect(rumourHere(queueAt({ place: 6, people: 70_000_000 }))).toBeNull()
  })
})
