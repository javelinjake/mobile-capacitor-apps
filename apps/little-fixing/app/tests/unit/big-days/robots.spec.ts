import type { Hand } from '../hand'
import { bigDays, setUps, village } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { createSession } from '@/game/session'
import { newGame } from '@/game/store'
import { BIG_DAY_HANDS } from '../big-day-hands'
import { createRobot } from '../robot'

describe('the big days, to somebody who plays by what the bottom line says', () => {
  it.each<[Hand, string, string]>([
    ['neat', 'all', 'gravy'],
    ['careless', 'half', 'spilt'],
    ['lazy', 'few', 'left'],
  ])('are gone to by somebody %s, who has Mending Morning go "%s" and the Long Table go "%s"', { timeout: 60_000 }, (hand, mending, table) => {
    // 1. Set up: the first morning, and somebody with a hand like that
    const session = createSession(newGame(4), { village, roll: () => 0.5, onFit: () => {} })
    const robot = createRobot(session, { hand })

    // 2. Do one thing: play as far as the third week
    for (let turn = 0; turn < 600 && robot.save().day < 15; turn++)
      robot.doSomething()

    // 3. Check: both were played, that well, and the repairs did not wait for them
    const { bigDays: been, day, fitted } = robot.save()
    expect(day, robot.diary.slice(-8).join('\n')).toBeGreaterThan(14)
    expect([been['mending-morning']?.went, been['long-table']?.went]).toEqual([mending, table])
    expect(Object.keys(fitted).length).toBeGreaterThan(10)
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
