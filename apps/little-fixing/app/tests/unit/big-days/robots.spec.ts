import type { Hand } from '../hand'
import { bigDays, scenes, setUps, village } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { createSession } from '@/game/session'
import { newGame } from '@/game/store'
import { BIG_DAY_HANDS } from '../big-day-hands'
import { createRobot } from '../robot'

/** Mending Morning and the Long Table are in the whole games that `playthrough.spec.ts` plays. */
describe('the big days, to somebody who plays by what the bottom line says', () => {
  it.each<[string, number, Record<Hand, string>]>([
    ['waking-the-trees', 62, { neat: 'all', careless: 'most', lazy: 'none' }],
    ['pancake-race', 65, { neat: 'second', careless: 'third', lazy: 'last' }],
    ['clocks-forward', 77, { neat: 'nine', careless: 'most', lazy: 'few' }],
    ['egg-hunt', 83, { neat: 'everybody', careless: 'two', lazy: 'one' }],
  ])('is gone to in the spring as well: %s, well and badly', { timeout: 60_000 }, (id, day, wanted) => {
    // 1. Set up: a village with everything mended, just as it opens, and three people with different hands
    const everywhere = village.areas.map(area => area.id)
    const mended = Object.fromEntries(village.parts.map(({ id: part, plastic, pieces = 1 }) => [part, { day: 1, plastic, pieces }]))
    const robots = (['neat', 'careless', 'lazy'] as const).map((hand) => {
      const game = newGame(4)
      const session = createSession({ ...game, save: { ...game.save, day, minute: bigDays.find(big => big.id === id)!.opens, open: everywhere, hasTicket: true, fitted: mended, seen: scenes.map(scene => scene.id) } }, { village, roll: () => 0.5, onFit: () => {} })
      return { hand, robot: createRobot(session, { hand }) }
    })

    // 2. Do one thing: let each of them do whatever the bottom line says, until the next morning
    for (const { robot } of robots) {
      for (let turn = 0; turn < 200 && robot.save().day === day; turn++)
        robot.doSomething()
    }

    // 3. Check: it went as well as each of them is
    expect(Object.fromEntries(robots.map(({ hand, robot }) => [hand, robot.save().bigDays[id]?.went]))).toEqual(wanted)
  })

  it('has somebody to play every one of them that there is', () => {
    // 1. Set up: every big day with something to it, in the order of the calendar
    const built = bigDays.filter(({ id }) => setUps[id] && !setUps[id].hasNoPage).map(({ id }) => id)

    // 2. Do one thing: see which of them the robot has no idea how to play
    const missing = built.filter(id => !BIG_DAY_HANDS[id])

    // 3. Check: none
    expect(missing).toEqual([])
  })
})
