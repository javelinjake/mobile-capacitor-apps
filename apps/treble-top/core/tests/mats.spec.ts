import type { Point } from '../src/board/types'
import type { MatId } from '../src/mats/types'
import { describe, expect, it } from 'vitest'
import { spotOn } from '../src/board/board'
import { copiedBy, MATS, matsOfKind } from '../src/mats/mats'
import { newMatch } from '../src/run/match'
import { afterWinning, choicesFor, hasALifeLeft } from '../src/run/run'
import { whereItLands } from '../src/run/throw-dart'
import { BULL, D20, OFF, runWith, S20, T20, throwAt } from './helpers'

const AIM = { x: 0, y: -103 }
const HARD_AND_RIGHT = { speed: 2, angle: 0.2, bend: 0 }
const steady = () => 0.5
const S = (number: number) => spotOn(number, 130)
const T = (number: number) => spotOn(number, 103)
const D = (number: number) => spotOn(number, 166)
const scores = (mats: MatId[], spots: Point[]) => throwAt(runWith(...mats), spots).points
function lands(mats: MatId[], random = steady, thrown: Point[] = []) {
  const run = runWith(...mats)
  return whereItLands(run, throwAt(run, thrown).match, AIM, HARD_AND_RIGHT, random)
}

/** One for every mat, saying the same as its card. */
const DOES_WHAT_IT_SAYS: Record<MatId, () => void> = {
  fat: () => {
    expect(scores(['fat'], [20, 1, 5].flatMap(number => [spotOn(number, 92), spotOn(number, 114)]))).toEqual([60, 60, 3, 3, 15, 15])
    expect(scores(['fat'], [spotOn(20, 90.9), spotOn(18, 98)])).toEqual([20, 18])
  },
  doubles: () => expect(scores(['doubles'], [spotOn(20, 154), spotOn(20, 153.9)])).toEqual([40, 20]),
  bull: () => expect(scores(['bull'], [{ x: 0, y: 12.7 }, { x: 0, y: 31.8 }, { x: 0, y: 31.9 }])).toEqual([50, 25, 3]),
  seven: () => expect(scores(['seven'], [S(7), T(7), S(17)])).toEqual([27, 81, 17]),
  swap: () => expect(scores(['swap'], [S(1), D(5), S(18)])).toEqual([20, 40, 18]),
  rim: () => expect(scores(['rim'], [spotOn(20, 189), spotOn(20, 191)])).toEqual([40, 0]),
  low: () => expect(scores(['low'], [S(9), T(1), S(10)])).toEqual([27, 9, 10]),
  red: () => expect(scores(['red'], [T20, D(18), T(1), S20, BULL])).toEqual([75, 51, 3, 20, 65]),
  spare: () => expect(newMatch(runWith('spare')).dartsLeft).toBe(10),
  heavy: () => {
    const lucky = () => 0.9
    const wander = (mats: MatId[]) => lands(mats, lucky).x - lands(mats).x
    expect(wander(['heavy'])).toBeCloseTo(wander([]) / 2, 1)
  },
  magnet: () => {
    const last = { x: 50, y: 0 }
    const without = lands([], steady, [last])
    const pulled = lands(['magnet'], steady, [last])
    expect(pulled.x).toBeCloseTo(without.x + (last.x - without.x) * 0.3, 1)
    expect(pulled.y).toBeCloseTo(without.y + (last.y - without.y) * 0.3, 1)
    expect(lands(['magnet'])).toEqual(lands([]))
  },
  straight: () => {
    expect(lands(['straight']).x).toBeCloseTo(lands([]).x / 2, 1)
    expect(lands(['straight']).y).toBe(lands([]).y)
  },
  slow: () => {
    expect(lands(['slow']).y - AIM.y).toBeCloseTo((lands([]).y - AIM.y) * 0.67, 1)
    expect(lands(['slow']).x).toBe(lands([]).x)
  },
  golden: () => expect(scores(['golden'], [S20, S20])).toEqual([60, 20]),
  last: () => expect(scores(['last'], Array.from({ length: 9 }, () => S(1)))).toEqual([1, 1, 1, 1, 1, 1, 1, 1, 3]),
  twin: () => expect(scores(['twin'], Array.from({ length: 8 }, () => S(2)))).toEqual([2, 2, 2, 4, 2, 2, 2, 4]),
  boomerang: () => {
    const { match } = throwAt(runWith('boomerang'), [OFF, OFF, OFF])
    expect(match.dartsLeft).toBe(8)
  },
  free: () => expect(throwAt(runWith('free'), [S20, S20]).match.dartsLeft).toBe(8),
  odd: () => expect(scores(['odd'], [S(19), S20, { x: 0, y: 12 }])).toEqual([31, 20, 25]),
  even: () => expect(scores(['even'], [S20, S(19), OFF])).toEqual([28, 19, 0]),
  hat: () => expect(scores(['hat'], [S20, D20, S20, S(1), S20])).toEqual([20, 40, 80, 1, 20]),
  clock: () => expect(scores(['clock'], [S20, S20, S(1)])).toEqual([28, 20, 9]),
  again: () => expect(scores(['again'], [S20, S20, S(1), S20])).toEqual([20, 34, 1, 20]),
  trouble: () => expect(scores(['trouble'], [T20, D20])).toEqual([80, 40]),
  bubble: () => expect(scores(['bubble'], [D20, T20])).toEqual([80, 60]),
  market: () => expect(scores(['market'], [S20, BULL, S(1), { x: 0, y: 12 }, S(1)])).toEqual([20, 50, 13, 37, 25]),
  ton: () => {
    expect(throwAt(runWith('ton'), [S20, D20, D20]).match.score).toBe(140)
    expect(throwAt(runWith('ton'), [S20, D20, spotOn(13, 103)]).match.score).toBe(99)
  },
  change: () => expect(scores(['change'], [S20, D20, { x: 0, y: 12 }, OFF])).toEqual([26, 40, 31, 0]),
  warm: () => expect(scores(['warm'], [S(1), S(1), OFF, S(1)])).toEqual([1, 3, 0, 7]),
  finish: () => expect(scores(['finish'], [T20, D(15), S(1)])).toEqual([60, 30, 2]),
  pair: () => expect(scores(['pair'], [S20, { x: 5, y: -125 }, S(3)])).toEqual([20, 40, 3]),
  shanghai: () => {
    expect(throwAt(runWith('shanghai'), [S(1), D(1)]).match.over).toBeNull()
    expect(throwAt(runWith('shanghai'), [S(1), D(1), T(1)]).match.over).toBe('won')
  },
  wind: () => {
    const { match } = throwAt(runWith('wind'), [S20, S(1), S(1)])
    expect([match.score, match.dartsLeft, match.thrownAgain]).toEqual([0, 9, 1])
    const again = throwAt(runWith('wind'), [S20, S(1), S(1)], match).match
    expect([again.score, again.dartsLeft]).toEqual([22, 6])
    expect(throwAt(runWith('wind'), [S20, S20, OFF]).match.score).toBe(40)
  },
  house: () => expect(newMatch(runWith('house')).target).toBe(140),
  slate: () => {
    const run = runWith('slate')
    const { match } = throwAt(run, [T20, T20, T20])
    const next = afterWinning(run, match)
    expect([match.score, next.slate, newMatch(next).score]).toEqual([180, 30, 30])
    expect(afterWinning(run, { ...match, score: 500 }).slate).toBe(60)
  },
  dog: () => expect(scores(['dog'], [OFF, S20])).toEqual([25, 20]),
  regular: () => expect(choicesFor(runWith('regular'))).toBe(4),
  lock: () => {
    const run = runWith('lock')
    expect(hasALifeLeft(run)).toBe(true)
    expect(hasALifeLeft({ ...run, livesUsed: 1 })).toBe(false)
  },
  copy: () => expect(scores(['odd', 'copy'], [S(19)])).toEqual([43]),
  chalk: () => expect(scores(['chalk'], [S(1), S20, OFF])).toEqual([10, 20, 0]),
}

describe('the beer mats', () => {
  it('are 40: 8 for the board, 10 for darts, 13 for scoring and 9 for luck, and half of them are free', () => {
    expect((['board', 'dart', 'score', 'luck'] as const).map(kind => matsOfKind(kind).length)).toEqual([8, 10, 13, 9])
    expect(MATS.filter(mat => mat.free)).toHaveLength(20)
  })

  it.each(MATS.map(({ id, name, text }) => ({ id, name, text })))('$name: $text', ({ id }) => {
    DOES_WHAT_IT_SAYS[id]()
  })

  it('give the same answer whichever was picked first', () => {
    expect(scores(['odd', 'low'], [S(7), T(9), S(19)])).toEqual(scores(['low', 'odd'], [S(7), T(9), S(19)]))
    // Added first, then multiplied.
    expect(scores(['odd', 'low'], [S(7)])).toEqual([(7 + 12) * 3])
  })

  it('add their points before Golden dart triples them, and round up last', () => {
    expect(scores(['chalk', 'golden', 'even', 'clock'], [S20])).toEqual([100])
  })
})

describe('copycat', () => {
  it('does nothing when there is nothing to copy', () => {
    expect(scores(['copy'], [S20, T20])).toEqual([20, 60])
    expect(copiedBy(['copy'], 0)).toBeNull()
  })

  it('makes a fat treble fatter, and a double bubble worth more', () => {
    expect(scores(['fat', 'copy'], [spotOn(20, 84), spotOn(20, 82)])).toEqual([60, 20])
    expect(scores(['bubble', 'copy'], [D20])).toEqual([120])
  })

  it('looks past a mat that a second one of would do nothing', () => {
    expect(copiedBy(['even', 'chalk', 'shanghai', 'swap', 'copy'], 4)?.id).toBe('even')
  })

  it('copies only what was picked before it', () => {
    expect(scores(['copy', 'even'], [S20])).toEqual([28])
  })

  it('gives Boomerang two more misses, Lock-in another go and Second wind another turn', () => {
    expect(throwAt(runWith('boomerang', 'copy'), [OFF, OFF, OFF, OFF, OFF]).match.dartsLeft).toBe(8)
    expect(hasALifeLeft({ ...runWith('lock', 'copy'), livesUsed: 1 })).toBe(true)
    const poor = [S(1), S(1), S(1)]
    expect(throwAt(runWith('wind', 'copy'), [...poor, ...poor, ...poor]).match.dartsLeft).toBe(6)
  })
})

describe('a dart that comes back', () => {
  it('only comes back once, even when it is free and it misses', () => {
    const { match } = throwAt(runWith('free', 'boomerang'), [OFF])
    expect([match.dartsLeft, match.cameBack]).toEqual([9, 0])
  })

  it('stops coming back after two, so a match cannot last for ever', () => {
    let { match } = throwAt(runWith('boomerang'), [])
    let thrown = 0
    while (!match.over) {
      match = throwAt(runWith('boomerang'), [OFF], match).match
      thrown++
    }
    expect([thrown, match.over]).toEqual([11, 'lost'])
  })
})
