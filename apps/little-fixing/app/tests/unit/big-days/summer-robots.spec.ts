import type { Hand } from '../hand'
import { bigDays, firstDayOf, village } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { gameWith } from '../page'
import { createRobot } from '../robot'

/** Everything on this side of the tram is mended, because by the summer it is, so there is only the day itself to be going to. */
const mended = Object.fromEntries(village.parts.filter(({ area }) => area !== village.areas.at(-1)!.id).map(({ id, plastic, pieces = 1 }) => [id, { day: 1, plastic, pieces }]))
const open = village.areas.map(({ id }) => id)

describe('the big days of the summer, to somebody who plays by what the bottom line says', () => {
  it.each<[string, Record<Hand, string>]>([
    ['fete', { neat: 'three', careless: 'one', lazy: 'none' }],
    ['regatta', { neat: 'cup', careless: 'placed', lazy: 'chips' }],
    ['marrow-show', { neat: 'said', careless: 'popped', lazy: 'left' }],
  ])('has %s go well for somebody neat, and end kindly for somebody who is not', { timeout: 60_000 }, (id, ends) => {
    // 1. Set up: that morning, for three people with different hands
    const big = bigDays.find(one => one.id === id)!
    const day = firstDayOf(big)
    const robots = (['neat', 'careless', 'lazy'] as const).map((hand) => {
      const session = gameWith({ seed: 4, day, minute: big.opens, open, fitted: mended, hasTicket: true, place: 'garage' })
      return { hand, robot: createRobot(session, { hand }) }
    })

    // 2. Do one thing: each of them has the whole day to themselves
    for (const { robot } of robots) {
      for (let turn = 0; turn < 250 && robot.save().day === day && !robot.save().bigDays[id]; turn++)
        robot.doSomething()
    }

    // 3. Check: they all went, and it went the way they play
    expect(Object.fromEntries(robots.map(({ hand, robot }) => [hand, robot.save().bigDays[id]?.went]))).toEqual(ends)
  })
})
