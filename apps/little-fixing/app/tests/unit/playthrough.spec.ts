import type { Hand } from './hand'
import { isNeatJob, rooms, village } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { createSession } from '@/game/session'
import { newGame } from '@/game/store'
import { playToTheEnd } from './robot'

/** Boxes packed neatly in a whole game by somebody who bothers, at the least. There are about 60 boxes in one. */
const PACKS_WELL = 24

describe('the whole game', () => {
  it('can be finished by somebody who only does the next thing they are led to', { timeout: 120_000 }, () => {
    // 1. Set up: the first morning, and somebody who has never played before
    const session = createSession(newGame(4), { village, roll: () => 0.5, onFit: () => {} })

    // 2. Do one thing: play, until the morning after the light comes back
    const { save, mended, leastCash, visited, lately } = playToTheEnd(session)

    // 3. Check: all 60 are in with nothing wrong at the bench, the story has been told, every place has been seen, most boxes were packed neatly, and it took until November
    expect(mended, lately).toBe(60)
    expect(Object.values(save.fitted).filter(({ mistake }) => mistake)).toEqual([])
    expect(save.seen).toEqual(expect.arrayContaining(['the-note', 'meeting-ida', 'coming-down', 'the-light', 'last-tram', 'morning-after']))
    expect(Object.keys(rooms).filter(room => !visited.has(room as never))).toEqual([])
    expect(leastCash).toBeGreaterThanOrEqual(0)
    expect(save.skills.plate).toBeGreaterThanOrEqual(PACKS_WELL)
    expect(save.day).toBeGreaterThanOrEqual(43)
    expect(save.day).toBeLessThanOrEqual(52)
  })

  it.each<[Hand, string]>([
    ['careless', 'takes the bench as it comes, and loses a first layer now and then'],
    ['lazy', 'always takes the quick way out of it'],
  ])('can be finished by somebody %s, who %s', { timeout: 120_000 }, (hand) => {
    // 1. Set up: the first morning, and somebody who is no good at the bench or does not care to be
    const session = createSession(newGame(4), { village, roll: () => 0.5, onFit: () => {} })

    // 2. Do one thing: play, until the morning after the light comes back
    const { save, mended, leastCash, lately } = playToTheEnd(session, { hand })

    // 3. Check: all 60 are in and the story is told, no later in the year than for anybody else. Some of it squeaks, few boxes were packed neatly, and not every hook is brass
    expect(mended, lately).toBe(60)
    expect(save.seen).toEqual(expect.arrayContaining(['the-light', 'morning-after']))
    expect(leastCash).toBeGreaterThanOrEqual(0)
    expect(save.day).toBeGreaterThanOrEqual(43)
    expect(save.day).toBeLessThanOrEqual(52)
    expect(Object.values(save.fitted).some(({ mistake }) => mistake)).toBe(true)
    expect(save.skills.plate).toBeLessThan(PACKS_WELL)
    expect(village.parts.every(({ id }) => isNeatJob(village, save, id))).toBe(false)
  })
})
