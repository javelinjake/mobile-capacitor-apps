import { describe, expect, it } from 'vitest'
import { countFitted } from '../src/rules/items'
import { village } from '../src/rules/village'
import { ALWAYS_WRONG, KINDS, playThrough, roughWalks } from '../src/simulate'

const walk = roughWalks(village)
const LAST_DAY = 60

describe('the whole village', () => {
  it('can be finished by somebody who always picks the right plastic', () => {
    // 1. Set up: somebody who does everything, in three villages
    const seeds = [1, 2, 3]

    // 2. Do one thing: play each to the end
    const games = seeds.map(seed => playThrough(village, walk, KINDS[0]!, seed, LAST_DAY))

    // 3. Check: 60 of 60, and nothing they made ever cracks
    expect(games.map(({ save }) => countFitted(village, save))).toEqual([60, 60, 60])
    expect(games.every(({ finished, save }) => finished && save.cracks.length === 0)).toBe(true)
  })

  it('can be finished by somebody who always picks the wrong one', () => {
    // 1. Set up: the same player, who never once picks the right plastic
    const seeds = [1, 2, 3]

    // 2. Do one thing: play each to the end
    const games = seeds.map(seed => playThrough(village, walk, ALWAYS_WRONG, seed, LAST_DAY))

    // 3. Check: 60 of 60 just the same, and not one of them in the right plastic
    expect(games.map(({ save }) => countFitted(village, save))).toEqual([60, 60, 60])
    expect(games.flatMap(({ save }) => village.parts.filter(({ id, plastic }) => save.fitted[id]!.plastic === plastic))).toEqual([])
  })
})
