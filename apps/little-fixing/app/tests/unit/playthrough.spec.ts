import type { Hand } from './hand'
import { haltFor, isNeatJob, RAILCAR_HOME, rooms, village } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { createSession } from '@/game/session'
import { newGame } from '@/game/store'
import { playToTheEnd } from './to-the-end'

/** Boxes packed neatly in a whole game, at the least, by somebody who bothers. It is 80 or so, which is nearly all there are. */
const PACKS_WELL = 60
/**
 * And how many of those somebody who does not bother may have. By luck they pack some of them neatly: from a fifth to two
 * fifths, and it moves with every change to the game, because each box they get is then a different one. So the line is a
 * share of what somebody careful packs in the same game, and not a number: past half, packing well would hardly matter.
 */
const PACKS_BADLY = 1 / 2

const firstMorning = () => createSession(newGame(4), { village, roll: () => 0.5, onFit: () => {} })

/** Somebody who only does the next thing they are led to, and does it well. Played once, for all of these. */
let careful: ReturnType<typeof playToTheEnd> | undefined
const playedWell = () => careful ??= playToTheEnd(firstMorning())

describe('the whole game', () => {
  it('can be finished by somebody who only does the next thing they are led to, and never goes down the line', { timeout: 180_000 }, () => {
    // 1. Set up: the first morning, and somebody who has never played before
    // 2. Do one thing: play, until the morning after the light comes back
    const { save, mended, mendedAway, leastCash, inTwoWeeks, visited, played, lately } = playedWell()

    // 3. Check: all 60 are in with nothing wrong at the bench, the story has been told, every place at home has been seen but the beach, which nobody sends you to, both games on the pier have been played, most boxes were packed neatly, and it took until November
    expect(mended, lately).toBe(60)
    expect(Object.values(save.fitted).filter(({ mistake }) => mistake)).toEqual([])
    expect(mendedAway).toBe(0)
    expect(save.seen).toEqual(expect.arrayContaining(['the-note', 'meeting-ida', 'coming-down', 'the-light', 'last-tram', 'morning-after']))
    const atHome = Object.values(rooms).filter(({ id }) => haltFor(id) === RAILCAR_HOME && id !== 'railcar')
    expect(atHome.filter(({ id }) => !visited.has(id)).map(({ id }) => id)).toEqual(['tideline', 'sandbank'])
    expect(Math.min(...Object.values(played))).toBeGreaterThan(0)
    expect(leastCash).toBeGreaterThanOrEqual(0)
    expect(save.skills.plate).toBeGreaterThanOrEqual(PACKS_WELL)
    expect(save.day).toBeGreaterThanOrEqual(43)
    expect(save.day).toBeLessThanOrEqual(52)
    // The first two big days were both played, and went well, and the repairs did not wait for them
    expect([save.bigDays['mending-morning']?.went, save.bigDays['long-table']?.went]).toEqual(['all', 'gravy'])
    expect(inTwoWeeks).toBeGreaterThan(10)
  })

  it.each<[Hand, string, string, string]>([
    ['careless', 'takes the bench as it comes, and loses a first layer now and then', 'half', 'spilt'],
    ['lazy', 'always takes the quick way out of it', 'few', 'left'],
  ])('can be finished by somebody %s, who %s, and has Mending Morning go “%s” and the Long Table go “%s”', { timeout: 180_000 }, (hand, _, mending, table) => {
    // 1. Set up: the first morning, and somebody who is no good at the bench or does not care to be
    const session = firstMorning()

    // 2. Do one thing: play, until the morning after the light comes back
    const { save, mended, leastCash, inTwoWeeks, lately } = playToTheEnd(session, { hand })

    // 3. Check: all 60 are in and the story is told, no later in the year than for anybody else. Some of it squeaks, fewer than half as many boxes were packed neatly as by somebody careful, and not every hook is brass
    expect(mended, lately).toBe(60)
    expect(save.seen).toEqual(expect.arrayContaining(['the-light', 'morning-after']))
    expect(leastCash).toBeGreaterThanOrEqual(0)
    expect(save.day).toBeGreaterThanOrEqual(43)
    expect(save.day).toBeLessThanOrEqual(52)
    expect(Object.values(save.fitted).some(({ mistake }) => mistake)).toBe(true)
    expect(save.skills.plate).toBeLessThan(playedWell().save.skills.plate! * PACKS_BADLY)
    expect(village.parts.every(({ id }) => isNeatJob(village, save, id))).toBe(false)
    // Both of the first two big days were played, as well as that, and the repairs did not wait for them
    expect([save.bigDays['mending-morning']?.went, save.bigDays['long-table']?.went]).toEqual([mending, table])
    expect(inTwoWeeks).toBeGreaterThan(10)
  })
})
