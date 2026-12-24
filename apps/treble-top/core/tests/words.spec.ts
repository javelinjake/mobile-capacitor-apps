import { describe, expect, it } from 'vitest'
import { newMatch } from '../src/run/match'
import { canWinWithOneDart } from '../src/run/throw-dart'
import { sayHit, sayMat, sayMatch, sayShort, saySpoken, sayTarget, sayWon } from '../src/words/words'
import { BULL, D20, OFF, runAgainst, runWith, S20, T20, throwAt } from './helpers'

describe('the words', () => {
  it('say what a dart was and what it came to', () => {
    const { hits } = throwAt(runWith('dog'), [T20, D20, S20, BULL, { x: 0, y: 12 }, OFF])
    expect(hits.map(sayHit)).toEqual(['Treble 20: 60', 'Double 20: 40', 'Single 20: 20', 'Bullseye: 50', 'Outer bull: 25', 'Off the board: 25'])
    expect(sayHit(throwAt(runWith(), [OFF]).hits[0]!)).toBe('Off the board')
    expect(sayHit(throwAt(runAgainst('trev'), [S20]).hits[0]!)).toBe('Single 20 scores nothing')
  })

  it('read a dart out with what is left to get', () => {
    const run = runWith()
    const { match, hits } = throwAt(run, [T20])
    expect(saySpoken(hits[0]!, match)).toBe('Treble 20. 60. 90 to get.')
    const won = throwAt(run, [T20, T20, T20])
    expect(saySpoken(won.hits[2]!, won.match)).toBe('Treble 20. 60. You’ve won it.')
    const lost = throwAt(run, Array.from({ length: 9 }, () => OFF))
    expect(saySpoken(lost.hits[8]!, lost.match)).toBe('Off the board. Nothing. 150 short.')
  })

  it('say how a match was won, and how close it was lost', () => {
    const match = { ...newMatch(runWith()), score: 160 }
    expect([0, 1, 2].map(dartsLeft => sayWon({ ...match, dartsLeft }))).toEqual(['Won with your last dart', 'Won with a dart to spare', 'Won with two darts to spare'])
    expect(sayWon({ ...match, score: 80 })).toBe('Shanghai. That’s the match.')
    expect([140, 122, 60, 10].map(score => sayShort({ ...match, score }))).toEqual(['One single short.', 'One treble short.', 'Two trebles short.', '140 short.'])
  })

  it('say what is being played for', () => {
    expect(sayMatch(runWith())).toBe('Match 1 of 3. Beat the target.')
    expect(sayMatch(runAgainst('norm'))).toBe('The board turns after every dart.')
    expect(sayTarget(runAgainst('norm', 'spare'))).toBe('400 with ten darts')
  })

  it('say which mat a Copycat copies', () => {
    expect(sayMat('copy', ['odd'])).toBe('Does the same again as Odd job: odd numbers score 12 more')
    expect(sayMat('copy', ['copy', 'odd'])).toBe('Copies the last mat you picked before it')
    expect(sayMat('odd', [])).toBe('Odd numbers score 12 more')
  })
})

describe('the hush when one dart can win it', () => {
  it('comes when a dart could be enough, and not before', () => {
    const run = runWith()
    const at = (score: number) => canWinWithOneDart(run, { ...newMatch(run), score })
    expect([at(89), at(90)]).toEqual([false, true])
    expect(canWinWithOneDart(run, { ...newMatch(run), score: 150, over: 'won' })).toBe(false)
  })
})
