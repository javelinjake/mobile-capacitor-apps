import type { MatId } from '../src/mats/types'
import type { Game } from '../src/run/game'
import { describe, expect, it } from 'vitest'
import { matById, MATS } from '../src/mats/mats'
import { isAtTheDoor, isOver, landlordsBeaten, matchesWon, newGame, openTheDoor, pickMat, stepUp, throwInto } from '../src/run/game'
import { landlordOf } from '../src/run/match'
import { playBack, recordOf } from '../src/run/play-back'
import { newRun, offerFor } from '../src/run/run'
import { BULL, OFF, S20, T20 } from './helpers'

function throwAll(game: Game, spot = T20): Game {
  let next = stepUp(game)
  while (next.stage === 'throwing')
    next = throwInto(next, spot)!.game
  return next
}

/** Wins this many matches, always taking the first mat, with treble 20 every time. */
function winMatches(game: Game, count: number): Game {
  let next = game
  for (let i = 0; i < count; i++) {
    next = throwAll(next)
    if (next.stage === 'picking')
      next = pickMat(next, next.offer[0]!)
  }
  return next
}

describe('a run', () => {
  it('draws the same landlords and offers for the same seed', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      expect(newRun(seed)).toEqual(newRun(seed))
      expect(offerFor(newRun(seed), 'all')).toEqual(offerFor(newRun(seed), 'all'))
    }
    expect(offerFor(newRun(1), 'all')).not.toEqual(offerFor(newRun(2), 'all'))
  })

  it('draws every landlord sooner or later', () => {
    const met = new Set(Array.from({ length: 40 }, (_, seed) => newRun(seed).landlords).flat())
    expect(met.size).toBe(6)
  })

  it('deals the same mats whatever was picked before, less the ones already held', () => {
    const run = { ...newRun(9), match: 4 }
    const dealt = offerFor(run, 'all')
    expect(offerFor({ ...run, mats: ['odd', 'even'] }, 'all').filter(id => !dealt.includes(id)).length).toBeLessThanOrEqual(2)
    expect(offerFor({ ...run, mats: [dealt[0]!] }, 'all').slice(0, 2)).toEqual(dealt.slice(1))
  })

  it('offers three mats after a win, four with The regular, and none that is already held', () => {
    for (let seed = 0; seed < 200; seed++) {
      const mats: MatId[] = ['regular', 'odd']
      const offer = offerFor({ ...newRun(seed), match: 2, mats }, 'all')
      expect(new Set(offer).size).toBe(4)
      expect(offer.some(id => mats.includes(id))).toBe(false)
      expect(offerFor(newRun(seed), 'all')).toHaveLength(3)
    }
  })

  it('offers only free mats before the game is bought, and a Copycat only when there is something to copy', () => {
    for (let seed = 0; seed < 300; seed++) {
      expect(offerFor(newRun(seed), 'free').every(id => matById(id).free)).toBe(true)
      expect(offerFor(newRun(seed), 'all')).not.toContain('copy')
      expect(offerFor({ ...newRun(seed), match: 1, mats: ['chalk'] }, 'all')).not.toContain('copy')
    }
    const offers = Array.from({ length: 100 }, (_, seed) => offerFor({ ...newRun(seed), match: 1, mats: ['odd'] }, 'all')).flat()
    expect(offers).toContain('copy')
    expect(new Set(offers).size).toBe(MATS.length - 1)
  })

  it('goes from the first dart to a mat, then the next match', () => {
    const won = throwAll(newGame(1, 'all'))
    expect([won.stage, won.match.score, won.offer.length]).toEqual(['picking', 180, 3])
    const next = pickMat(won, won.offer[1]!)
    expect([next.stage, next.run.match, next.run.mats, next.match.hits.length]).toEqual(['throwing', 1, [won.offer[1]], 0])
  })

  it('takes only a mat that was offered, and only once', () => {
    const won = throwAll(newGame(1, 'all'))
    const other = MATS.find(mat => !won.offer.includes(mat.id))!
    expect(pickMat(won, other.id)).toBe(won)
    const next = pickMat(won, won.offer[0]!)
    expect(pickMat(next, won.offer[1]!)).toBe(next)
  })

  it('meets the landlord before the third match in a pub', () => {
    const met = winMatches(newGame(1, 'all'), 2)
    expect(met.stage).toBe('meeting')
    expect(landlordOf(met.run)).not.toBeNull()
    expect(throwInto(met, T20)).toBeNull()
    expect(stepUp(met).stage).toBe('throwing')
  })

  it('is over when a match is lost, and nothing more can be thrown', () => {
    const lost = throwAll(newGame(1, 'all'), OFF)
    expect([lost.stage, isOver(lost), matchesWon(lost)]).toEqual(['lost', true, 0])
    expect(throwInto(lost, T20)).toBeNull()
    expect(stepUp(lost)).toBe(lost)
  })

  it('with Lock-in, plays a lost match again, once', () => {
    const game = newGame(1, 'all')
    const lost = throwAll({ ...game, run: { ...game.run, mats: ['lock'] } }, OFF)
    expect(lost.stage).toBe('lockedIn')
    const again = stepUp(lost)
    expect([again.stage, again.match.dartsLeft, again.match.score]).toEqual(['throwing', 9, 0])
    expect(throwAll(again, OFF).stage).toBe('lost')
  })

  it('is won after nine matches', () => {
    // Bulls and treble 20s with every dart, and every scoring mat there is: enough to beat the last target.
    const game = newGame(3, 'all')
    const champion = { ...game, run: { ...game.run, match: 8, landlords: ['twins', 'norm', 'stan'] as const, mats: ['fat', 'hat', 'golden', 'last', 'trouble', 'warm'] as const } }
    const won = throwAll({ ...champion, match: { ...champion.match, target: 505, dartsInATurn: 2, dartsLeft: 6 } })
    expect([won.stage, matchesWon(won)]).toEqual(['won', 9])
    expect(landlordsBeaten(won)).toEqual(['twins', 'norm', 'stan'])
  })

  it('counts treble 20s, and notices a dart that missed the board', () => {
    expect(winMatches(newGame(5, 'all'), 1).trebleTwenties).toBe(3)
    expect(newGame(5, 'all').hasMissed).toBe(false)
    expect(throwInto(newGame(5, 'all'), OFF)!.game.hasMissed).toBe(true)
  })
})

describe('the free pubs', () => {
  /** Somebody who has just picked a mat after beating a pub’s landlord. The first pub is 0. */
  function outOf(pub: number): Game {
    const game = newGame(4, 'free')
    const landlordMatch = { ...game, run: { ...game.run, match: pub * 3 + 2 }, stage: 'throwing' as const, match: { ...game.match, score: 149 } }
    const won = throwInto(landlordMatch, S20)!.game
    return pickMat(won, won.offer[0]!)
  }

  it('are the first two, with nobody stopped between them', () => {
    const game = outOf(0)
    expect([game.run.match, game.stage, isAtTheDoor(game)]).toEqual([3, 'throwing', false])
  })

  it('stop at the door of the last one, and carry on with the same mats once it is bought', () => {
    const game = outOf(1)
    expect([game.run.match, isAtTheDoor(game)]).toEqual([6, true])
    const opened = openTheDoor(game)
    expect(isAtTheDoor(opened)).toBe(false)
    expect(opened.run).toBe(game.run)
    expect(openTheDoor(opened)).toBe(opened)
  })

  it('notes a pub won without a miss', () => {
    expect(outOf(0).cleanPubs).toEqual(['anchor'])
  })
})

describe('playing a run back', () => {
  it('gives exactly the run that was played', () => {
    const game = winMatches(newGame(11, 'all'), 9)
    expect(game.darts.length).toBeGreaterThan(9)
    expect(playBack(11, 'all', recordOf(game))).toEqual(game)
  })

  it('will not have a mat that was never offered, a mat too many, or a dart thrown after the end', () => {
    const won = throwAll(newGame(1, 'all'))
    const other = MATS.find(mat => !won.offer.includes(mat.id))!
    expect(playBack(1, 'all', { darts: won.darts, mats: [other.id] })).toBeNull()
    expect(playBack(1, 'all', { darts: won.darts, mats: won.offer })).toBeNull()
    expect(playBack(1, 'all', { darts: [...won.darts, BULL], mats: [] })).toBeNull()
    const lost = throwAll(newGame(1, 'all'), OFF)
    expect(playBack(1, 'all', { darts: [...lost.darts, BULL], mats: [] })).toBeNull()
  })
})
