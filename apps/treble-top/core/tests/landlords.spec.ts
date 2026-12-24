import { describe, expect, it } from 'vitest'
import { spotOn } from '../src/board/board'
import { newMatch } from '../src/run/match'
import { scoreDart } from '../src/run/score-dart'
import { whereItLands } from '../src/run/throw-dart'
import { BULL, OFF, runAgainst, S20, T20, throwAt } from './helpers'

const T19 = spotOn(19, 103)

describe('big Sheila', () => {
  it('scores nothing for the middle of the board', () => {
    expect(throwAt(runAgainst('sheila'), [BULL, spotOn(20, 54.9), spotOn(20, 55.1)]).points).toEqual([0, 0, 20])
  })
})

describe('the Twins', () => {
  it('count a number once in a turn, and again in the next', () => {
    expect(throwAt(runAgainst('twins'), [T20, S20, T19, T20]).points).toEqual([60, 0, 57, 60])
  })
})

describe('spinning Norm', () => {
  it('moves every number one place clockwise after a dart', () => {
    // 1. Set up: a match against Norm, board not turned yet
    const run = runAgainst('norm')
    const match = newMatch(run)

    // 2. Do one thing: throw at the top of the board, twice
    const first = scoreDart(run, match, { x: 0, y: -130 })
    const second = scoreDart(run, first.match, { x: 0, y: -130 })

    // 3. Check: the same spot was 20, and now it's 5
    expect(first.hit.number).toBe(20)
    expect(second.hit.number).toBe(5)
  })
})

describe('dim Dot', () => {
  it('makes a dart wander nearly half as much again', () => {
    const lucky = () => 0.9
    const wander = (run: ReturnType<typeof runAgainst>) => whereItLands(run, newMatch(run), { x: 0, y: 0 }, { speed: 1.55, angle: 0, bend: 0 }, lucky).x
    expect(wander(runAgainst('dot'))).toBeCloseTo(wander(runAgainst('sheila')) * 1.45, 1)
  })
})

describe('old Stan', () => {
  it('allows two darts a turn, so six in the match', () => {
    const { match } = throwAt(runAgainst('stan'), [S20, S20, S20])
    expect([match.dartsLeft, match.inThisTurn]).toEqual([3, 1])
  })
})

describe('treble Trev', () => {
  it('scores nothing for a single', () => {
    expect(throwAt(runAgainst('trev'), [S20, T20, spotOn(20, 166), { x: 0, y: 12 }, BULL]).points).toEqual([0, 60, 40, 0, 50])
  })
})

describe('the targets', () => {
  it.each([
    ['sheila', 235],
    ['twins', 190],
    ['norm', 400],
    ['dot', 355],
    ['stan', 505],
    ['trev', 370],
  ] as const)('against %s it is %i', (landlord, target) => {
    expect(newMatch(runAgainst(landlord)).target).toBe(target)
  })

  it('are 150, 190, 290, 355, 510 and 620 in the other matches', () => {
    const run = runAgainst('sheila')
    expect([0, 1, 3, 4, 6, 7].map(match => newMatch({ ...run, match }).target)).toEqual([150, 190, 290, 355, 510, 620])
  })

  it('are missed by somebody who misses', () => {
    expect(throwAt(runAgainst('stan'), Array.from({ length: 6 }, () => OFF)).match.over).toBe('lost')
  })
})
