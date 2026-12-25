import { rooms, village } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { createSession } from '@/game/session'
import { newGame } from '@/game/store'
import { createRobot } from './robot'

describe('the whole game', () => {
  it('can be finished by somebody who only does what the line at the bottom says', { timeout: 120_000 }, () => {
    // 1. Set up: the first morning, and somebody who has never played before
    const session = createSession(newGame(4), { village, roll: () => 0.5, onFit: () => {} })
    const robot = createRobot(session)
    const mended = () => village.parts.filter(({ id, pieces = 1 }) => (robot.save().fitted[id]?.pieces ?? 0) >= pieces).length
    let least = Number.POSITIVE_INFINITY

    // 2. Do one thing: play, until the morning after the light comes back
    for (let turn = 0; turn < 6000 && !robot.save().seen.includes('the-bolt') && robot.save().day < 60; turn++) {
      try {
        robot.doSomething()
      }
      catch (error) {
        throw new Error(`${(error as Error).message}\n${mended()} mended, buying ${robot.wanting().join()}\n${robot.diary.slice(-14).join('\n')}`, { cause: error })
      }
      least = Math.min(least, robot.save().cash)
    }

    // 3. Check: all 60 are in, the story has been told, every place has been seen, and it took about a month
    const { day, seen } = robot.save()
    const lately = `${robot.diary.slice(-12).join('\n')}\nbuying ${robot.wanting().join()}\n`
    expect(mended(), lately).toBe(60)
    expect(seen).toEqual(expect.arrayContaining(['the-note', 'meeting-ida', 'coming-down', 'the-light', 'last-tram', 'morning-after']))
    expect(Object.keys(rooms).filter(room => !robot.visited.has(room as never))).toEqual([])
    expect(least).toBeGreaterThanOrEqual(0)
    expect(day).toBeGreaterThan(18)
    expect(day).toBeLessThan(45)
  })
})
