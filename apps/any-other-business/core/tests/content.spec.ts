import { describe, expect, it } from 'vitest'
import { balanceOf, contentProblems, LIMITS, middleLength, PLAYERS, playTerms, withoutStoryEndings } from '../src/check'
import { METER_ENDINGS } from '../src/content/endings'
import { MOTIONS, ONE_OFFS, RARE, SEASONAL, STORIES } from '../src/content/motions'
import { REGULAR_IDS } from '../src/content/regulars'
import { METERS } from '../src/types'
import { motionWith } from './test-helpers'

describe('the deck', () => {
  // The same check as `check:content`, so a bad motion can’t be merged.
  it('has nothing wrong with it', () => {
    expect(contentProblems(MOTIONS)).toEqual([])
  })

  // What the spec promises on the ballot paper: "all 350 motions".
  it('is 350 motions: 200 one-offs, 100 in 25 stories, 30 seasonal and 20 rare', () => {
    expect(ONE_OFFS).toHaveLength(200)
    expect(Object.keys(STORIES)).toHaveLength(25)
    expect(Object.values(STORIES).flat()).toHaveLength(100)
    expect(SEASONAL).toHaveLength(30)
    expect(RARE).toHaveLength(20)
    expect(MOTIONS).toHaveLength(350)
  })

  // A seasonal motion with no month could turn up in any of them.
  it('locks every seasonal motion to a month and makes every rare one rare', () => {
    expect(SEASONAL.filter(motion => !motion.months?.length)).toEqual([])
    expect(RARE.filter(motion => motion.weight !== 0.1)).toEqual([])
  })

  // Every regular needs enough to say that they don’t repeat themselves.
  it('gives every regular at least 20 motions', () => {
    for (const regular of REGULAR_IDS)
      expect(MOTIONS.filter(motion => motion.regular === regular).length, regular).toBeGreaterThanOrEqual(20)
  })

  // The first draft of the 24 failed this: most jokes made news, so The Echo always filled up.
  it('adds up to within ten per cent of nothing for every meter', () => {
    const { lean } = balanceOf(MOTIONS)

    for (const meter of METERS)
      expect(Math.abs(lean[meter]), meter).toBeLessThanOrEqual(LIMITS.lean)
  })

  // The second draft failed this: every motion had an obvious right answer, and nobody ever lost.
  it('has no clean answer about half the time', () => {
    const { noCleanAnswer } = balanceOf(MOTIONS)

    expect(noCleanAnswer).toBeGreaterThan(0.45)
    expect(noCleanAnswer).toBeLessThan(0.6)
  })
})

describe('contentProblems', () => {
  // Each of these is a mistake somebody will make. The check has to catch it, and say which motion.
  it('catches every kind of mistake', () => {
    const mistakes = {
      'too-long': motionWith({ text: 'x'.repeat(111) }),
      'long-label': motionWith({ yes: { label: 'x'.repeat(23) } }),
      'never-set': motionWith({ needs: ['lake'] }),
      'no-such-bird': motionWith({ regular: 'steve' as 'kev' }),
      'moves-nothing': motionWith({ no: { moves: {} } }),
      'leads-nowhere': motionWith({ yes: { followUp: { motion: 'nowhere', inMonths: 1 } } }),
      'waits-for-ever': motionWith({ waits: true }),
    }
    const deck = Object.entries(mistakes).map(([id, motion]) => ({ ...motion, id, text: id === 'too-long' ? motion.text : id }))
    const problems = contentProblems(deck)

    for (const id of Object.keys(mistakes))
      expect(problems.filter(problem => problem.startsWith(`${id}:`)), id).toHaveLength(1)
  })
})

describe('the balance', () => {
  const firstTimers = playTerms(MOTIONS, 0.6, 1000, 1974)

  // Fewer terms than `simulate` plays, so the allowance is a little wider than the five points the spec asks for.
  it('keeps every kind of player within eight points of the spec’s chart', () => {
    for (const player of PLAYERS) {
      const table = withoutStoryEndings(playTerms(MOTIONS, player.skill, 400, 1974))
      const furthest = Math.max(...table.map((share, month) => Math.abs(share - player.target[month])))
      expect(furthest, player.name).toBeLessThanOrEqual(8)
    }
  })

  // One ending more often than the rest means the deck leans, and the player feels it before they can name it.
  it('reaches all eight meter endings, and none in more than a third of losses', () => {
    const ends = Object.values(METER_ENDINGS).flatMap(({ empty, full }) => [empty, full])
    const losses = firstTimers.filter(result => ends.includes(result.ending))

    for (const id of ends) {
      const share = losses.filter(result => result.ending === id).length / losses.length
      expect(share, id).toBeGreaterThan(0)
      expect(share, id).toBeLessThanOrEqual(1 / 3)
    }
  })

  // "A new player should lose once, late enough to care": the spec’s middle first-timer lasts 31 motions.
  it('lets the middle first-timer last about 31 motions', () => {
    const middle = middleLength(firstTimers)

    expect(middle).toBeGreaterThanOrEqual(26)
    expect(middle).toBeLessThanOrEqual(36)
  })
})
