import { describe, expect, it } from 'vitest'
import { countFitted } from '../src/rules/items'
import { isNeatJob } from '../src/rules/neat'
import { village } from '../src/rules/village'
import { ALWAYS_WRONG, CARELESS, KINDS, LAZY, playThrough, roughWalks } from '../src/simulate'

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

  it('can be finished by anybody at the bench: neat, careless, or always after the quick way out', () => {
    // 1. Set up: three players who pick the right plastic, and are nothing alike after that
    const kinds = [KINDS[0]!, CARELESS, LAZY]

    // 2. Do one thing: play each to the end
    const [neat, careless, lazy] = kinds.map(kind => playThrough(village, walk, kind, 1, LAST_DAY).save)

    // 3. Check: 60 of 60 for all three. The first has a pegboard full of brass, and the others have a few things that squeak
    expect([neat, careless, lazy].map(save => countFitted(village, save!))).toEqual([60, 60, 60])
    const brass = [neat, careless, lazy].map(save => village.parts.filter(({ id }) => isNeatJob(village, save!, id)).length)
    expect(brass[0]).toBe(60)
    expect(brass.slice(1).every(count => count < 55)).toBe(true)
    const wrong = [neat, careless, lazy].map(save => Object.values(save!.fitted).filter(({ mistake }) => mistake).length)
    expect([wrong[0], wrong[1]! > 0, wrong[2]! > 0]).toEqual([0, true, true])
  })

  it('takes the quick way out no more than six days longer', () => {
    // 1. Set up: somebody neat, and somebody who never is, in the same three villages
    const seeds = [1, 2, 3]

    // 2. Do one thing: play each to the end
    const days = [KINDS[0]!, LAZY].map(kind => seeds.map(seed => playThrough(village, walk, kind, seed, LAST_DAY).save.day))

    // 3. Check: the days between them, village by village
    expect(seeds.every((_, index) => days[1]![index]! - days[0]![index]! <= 6)).toBe(true)
  })
})
