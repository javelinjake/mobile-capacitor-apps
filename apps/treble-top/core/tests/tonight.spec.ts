import type { Game } from '../src/run/game'
import { describe, expect, it } from 'vitest'
import { stepUp, throwInto } from '../src/run/game'
import { recordOf } from '../src/run/play-back'
import { checkNight, compareNights, isTonightSomewhere, landlordsOn, newNight, resultOf, seedFor } from '../src/tonight/tonight'
import { sayNight } from '../src/words/words'
import { OFF } from './helpers'

const DATE = '2026-12-24'

function missEverything(game: Game): Game {
  let next = stepUp(game)
  while (next.stage === 'throwing')
    next = throwInto(next, OFF)!.game
  return next
}

describe('tonight’s run', () => {
  it('is the same on every phone, and different every night', () => {
    expect(newNight(DATE)).toEqual(newNight(DATE))
    expect(landlordsOn(DATE)).toEqual(newNight(DATE).run.landlords)
    expect(seedFor(DATE)).not.toBe(seedFor('2026-12-25'))
  })

  it('is played again by the server to see how it went', () => {
    const night = missEverything(newNight(DATE))
    expect(checkNight(DATE, recordOf(night))).toEqual(resultOf(night))
    expect(resultOf(night)).toEqual({ matchesWon: 0, dartsUsed: 9 })
  })

  it('does not count until it is finished', () => {
    const night = throwInto(newNight(DATE), OFF)!.game
    expect(checkNight(DATE, recordOf(night))).toBeNull()
  })

  it('is on for a day either side of the server’s date, because midnight moves', () => {
    expect(['2026-12-23', DATE, '2026-12-25'].every(date => isTonightSomewhere(date, DATE))).toBe(true)
    expect(['2026-12-22', '2026-12-26', '2026-13-01', 'tonight'].some(date => isTonightSomewhere(date, DATE))).toBe(false)
  })

  it('puts more matches first, then fewer darts, then the names in order', () => {
    const night = (name: string, matchesWon: number, dartsUsed: number) => ({ name, matchesWon, dartsUsed })
    const table = [night('Dev', 5, 60), night('Marcus', 9, 78), night('Priya', 9, 71), night('Ann', 5, 60)]
    expect(table.sort(compareNights).map(({ name }) => name)).toEqual(['Priya', 'Marcus', 'Ann', 'Dev'])
  })

  it('says who somebody fell to, or how few darts it took', () => {
    const landlords = ['sheila', 'dot', 'stan'] as const
    expect(sayNight({ matchesWon: 9, dartsUsed: 71 }, landlords)).toBe('71 darts')
    expect(sayNight({ matchesWon: 5, dartsUsed: 50 }, landlords)).toBe('fell to Dim Dot')
    expect(sayNight({ matchesWon: 6, dartsUsed: 60 }, landlords)).toBe('fell at The Crooked Arm')
  })
})
