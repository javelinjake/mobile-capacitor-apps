import { rooms, village } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { createSession } from '@/game/session'
import { newGame } from '@/game/store'
import { playToTheEnd } from './robot'

describe('the whole game', () => {
  it('can be finished by somebody who only does the next thing they are led to', { timeout: 120_000 }, () => {
    // 1. Set up: the first morning, and somebody who has never played before
    const session = createSession(newGame(4), { village, roll: () => 0.5, onFit: () => {} })

    // 2. Do one thing: play, until the morning after the light comes back
    const { save, mended, leastCash, visited, lately } = playToTheEnd(session)

    // 3. Check: all 60 are in, the story has been told, every place has been seen, and it took until November
    expect(mended, lately).toBe(60)
    expect(save.seen).toEqual(expect.arrayContaining(['the-note', 'meeting-ida', 'coming-down', 'the-light', 'last-tram', 'morning-after']))
    expect(Object.keys(rooms).filter(room => !visited.has(room as never))).toEqual([])
    expect(leastCash).toBeGreaterThanOrEqual(0)
    expect(save.day).toBeGreaterThanOrEqual(43)
    expect(save.day).toBeLessThanOrEqual(52)
  })
})
