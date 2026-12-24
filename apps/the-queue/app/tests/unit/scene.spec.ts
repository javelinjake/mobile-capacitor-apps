import { MOST_DRAWN, PLACES } from '@ld/the-queue-core'
import { describe, expect, it } from 'vitest'
import { sizeFor, widthInEms } from '@/features/queue/fit-numbers'
import { layoutFor, peopleDrawn, SCENE, shufflesSoFar } from '@/features/queue/scene/layout'

const everyLayout = PLACES.flatMap((_, place) => [1, 2, 3, 4, 5, 6].flatMap(rows => [false, true].map(bigger => ({ place, rows, bigger, people: 39 }))))

describe('the picture', () => {
  it('never has more than 200 people in it', () => {
    // 1. Set up: every place, with every number of rows, at both sizes
    // 2. Do one thing: count everybody
    const most = Math.max(...everyLayout.map(layout => peopleDrawn(layoutFor(layout))))
    // 3. Check
    expect(most).toBeLessThanOrEqual(MOST_DRAWN)
    expect(most).toBeGreaterThan(80)
  })

  it('draws everybody outside the door, one by one', () => {
    // 1. Set up: from the three who were first to one short of the corner
    const people = Array.from({ length: 37 }, (_, index) => index + 3)
    // 2. Do one thing: draw them
    const drawn = people.map(each => peopleDrawn(layoutFor({ place: 0, people: each, rows: 1, bigger: false })))
    // 3. Check: the picture agrees with the number at the top
    expect(drawn).toEqual(people)
  })

  it('has the nearest row last and biggest, inside the picture', () => {
    for (const { rows } of everyLayout.map(layoutFor)) {
      const scales = rows.map(row => row.scale)
      expect(scales).toEqual([...scales].sort((a, b) => a - b))
      for (const row of rows) {
        expect(row.y).toBeGreaterThan(0)
        expect(row.y).toBeLessThanOrEqual(SCENE.height - 10)
      }
    }
  })

  it('draws fewer, larger people with Bigger people on', () => {
    // 1. Set up: a long queue on the bypass
    const usual = layoutFor({ place: 3, people: 0, rows: 5, bigger: false })
    // 2. Do one thing: switch Bigger people on
    const bigger = layoutFor({ place: 3, people: 0, rows: 5, bigger: true })
    // 3. Check
    expect(peopleDrawn(bigger)).toBeLessThan(peopleDrawn(usual))
    expect(bigger.rows.at(-1)!.scale).toBeCloseTo(usual.rows.at(-1)!.scale * 1.5)
  })

  it('shuffles up one for each new person drawn, and never back', () => {
    // 1. Set up: a queue growing along the bypass, with 100 people drawn
    const people = Array.from({ length: 50 }, (_, index) => 9_000 + index * 3_000)
    // 2. Do one thing: count the shuffles at each size
    const shuffles = people.map(each => shufflesSoFar({ place: 3, people: each }, 100))
    // 3. Check
    expect(shuffles[0]).toBe(0)
    expect(shuffles).toEqual([...shuffles].sort((a, b) => a - b))
  })
})

describe('the numbers at the top', () => {
  it('step down a size when the three don’t fit', () => {
    // 1. Set up: small numbers, and the longest there are
    const small = ['11', '1 / 8 s', '£4.40']
    const long = ['999,999', '999 / s', '£999,999']
    // 2. Do one thing: find a size for each
    const sizes = [sizeFor(small), sizeFor(long)]
    // 3. Check: the long ones are smaller, still 15 pixels or more, and fit in 264
    expect(sizes[0]).toBe(1.5625)
    expect(sizes[1]).toBeLessThan(1.5625)
    expect(sizes[1]).toBeGreaterThanOrEqual(0.9375)
    expect(long.reduce((sum, number) => sum + widthInEms(number), 0) * sizes[1]! * 16).toBeLessThanOrEqual(264)
  })
})
