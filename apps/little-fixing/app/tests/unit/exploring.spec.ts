import { houseSteps, partsOf, rooms, tallyOf, village, villages } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { createSession } from '@/game/session'
import { newGame } from '@/game/store'
import { playToTheEnd } from './to-the-end'

describe('the whole game, out of order', () => {
  it('can be finished by somebody who looks into everything before anybody asks, down the line as well, and no sooner than November', { timeout: 180_000 }, () => {
    // 1. Set up: the first morning, and somebody who goes up to anything broken as soon as they can get to it, on the railcar if need be, and never misses a kerb day
    const session = createSession(newGame(9), { village, roll: () => 0.5, onFit: () => {} })

    // 2. Do one thing: play, until the morning after the light comes back
    const { save, mended, mendedAway, leastCash, mostJobs, visited, played, lately } = playToTheEnd(session, { looksIntoThings: true, goesDownTheLine: true, takesThingsApart: true })

    // 3. Check: all 60, all twelve at home and everything down the line, with what each gives, every place but the beach, which nobody sends you to, and the whole story, with a full notebook on the way a go on both games, nearly everything off the kerb in bits, and November before the light comes back
    expect(mended, lately).toBe(60)
    expect(mendedAway, lately).toBe(villages.flatMap(partsOf).length)
    expect(tallyOf(village, save, 'home')).toEqual({ done: 12, of: 12 })
    expect(save.rewards).toEqual(expect.arrayContaining([...villages.map(({ gives }) => gives.reward), ...houseSteps.map(({ reward }) => reward)]))
    expect(save.seen).toEqual(expect.arrayContaining(['the-note', 'meeting-ida', 'coming-down', 'the-light', 'last-tram', 'morning-after', ...villages.map(({ id }) => `${id}-mended`)]))
    expect(Object.keys(rooms).filter(room => !visited.has(room as never))).toEqual(['tideline', 'sandbank'])
    expect(Math.min(...Object.values(played))).toBeGreaterThan(0)
    expect(leastCash).toBeGreaterThanOrEqual(0)
    expect(mostJobs).toBeGreaterThanOrEqual(10)
    expect(save.designs.length).toBeGreaterThanOrEqual(10)
    expect(save.day).toBeGreaterThanOrEqual(43)
    expect(save.day).toBeLessThanOrEqual(52)
  })
  it('can be finished by somebody who gives everybody presents and sees to every card on the notice board, no later than anybody else', { timeout: 180_000 }, () => {
    // 1. Set up: the first morning, and somebody who never misses a kerb day, which is where most of the drawings are
    const session = createSession(newGame(9), { village, roll: () => 0.5, onFit: () => {} })

    // 2. Do one thing: play, until the morning after the light comes back
    const { save, mended, leastCash, lately } = playToTheEnd(session, { takesThingsApart: true, givesThings: true })

    // 3. Check: all 60, the light in November, at least three people with what they would love, though it never sends for a finish to make the rest in, and plenty of cards seen to
    expect(mended, lately).toBe(60)
    expect(save.seen).toEqual(expect.arrayContaining(['the-light', 'morning-after']))
    expect(leastCash).toBeGreaterThanOrEqual(0)
    expect(Object.keys(save.presents).length).toBeGreaterThanOrEqual(3)
    expect(save.cardsDone).toBeGreaterThanOrEqual(10)
    expect(save.day).toBeGreaterThanOrEqual(43)
    expect(save.day).toBeLessThanOrEqual(52)
  })
})
