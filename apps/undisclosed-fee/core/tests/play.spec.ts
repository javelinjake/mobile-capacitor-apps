import type { DayPlay, Signing } from '../src/play'
import { describe, expect, it } from 'vitest'
import { parseConfig } from '../src/config'
import { football } from '../src/editions/football'
import { answerDeadline, dayTotals, feeForShare, nextIndex, openSigning, scoreAnswer, settle, worstDay } from '../src/play'

const config = football.config

const served = (index: number, servedAt: number): Signing => ({ index, servedAt, answeredAt: null, personId: null, band: null, fee: null, share: null, panic: null })
const shares = new Map([['kane', 0.4], ['phillips', 0.02], ['tugay', 0.004], ['obscure', 0.0005]])

describe('fees', () => {
  it('puts each share in its band, rarer answers cheaper', () => {
    expect(feeForShare(0.4, config)).toEqual({ band: 'marquee', fee: 40 })
    expect(feeForShare(0.25, config)).toEqual({ band: 'marquee', fee: 40 })
    expect(feeForShare(0.12, config)).toEqual({ band: 'big-money', fee: 25 })
    expect(feeForShare(0.05, config)).toEqual({ band: 'solid', fee: 12 })
    expect(feeForShare(0.02, config)).toEqual({ band: 'bargain', fee: 4 })
    expect(feeForShare(0.004, config)).toEqual({ band: 'steal', fee: 1 })
    expect(feeForShare(0.0005, config)).toEqual({ band: 'free', fee: 0 })
  })

  it('makes a panic buy dearer than the most obvious answer', () => {
    expect(config.panicFee).toBeGreaterThan(config.bands[0]!.fee)
    expect(worstDay(config)).toBe(250)
  })

  it('refuses a config where skipping would pay', () => {
    expect(() => parseConfig({ ...config, missedDayFee: 100 }, football)).toThrow(/missed day/)
    expect(() => parseConfig({ ...config, panicFee: 30 }, football)).toThrow(/panic buy/)
    expect(parseConfig({}, football)).toEqual(config)
  })
})

describe('scoring an answer', () => {
  const signing = served(0, 1_000)

  it('signs a valid answer at its band', () => {
    const result = scoreAnswer({ signing, personId: 'phillips', answeredAt: 5_000, validShares: shares, config })
    expect(result).toMatchObject({ band: 'bargain', fee: 4, share: 0.02, panic: null, personId: 'phillips', answeredAt: 5_000 })
  })

  it('makes a wrong pick a panic buy, keeping who was picked', () => {
    expect(scoreAnswer({ signing, personId: 'shearer', answeredAt: 5_000, validShares: shares, config }))
      .toMatchObject({ band: 'panic', fee: 50, panic: 'wrong', personId: 'shearer' })
  })

  it('allows the slow-connection allowance and no more', () => {
    const deadline = answerDeadline(1_000, config)
    expect(deadline).toBe(1_000 + 30_000 + 3_000)
    expect(scoreAnswer({ signing, personId: 'kane', answeredAt: deadline, validShares: shares, config }).band).toBe('marquee')
    expect(scoreAnswer({ signing, personId: 'kane', answeredAt: deadline + 1, validShares: shares, config }))
      .toMatchObject({ band: 'panic', panic: 'timeout', personId: null, answeredAt: 31_000 })
  })

  it('treats a null pick with no skip as a timeout, as older app versions send it', () => {
    expect(scoreAnswer({ signing, personId: null, answeredAt: 2_000, validShares: shares, config }).panic).toBe('timeout')
  })

  it('signs nobody for a skip, as a £50m panic buy of its own', () => {
    expect(scoreAnswer({ signing, personId: null, skipped: true, answeredAt: 2_000, validShares: shares, config }))
      .toMatchObject({ band: 'panic', fee: config.panicFee, panic: 'skip', personId: null, share: null, answeredAt: 2_000 })
  })

  it('never lets a skip beat the clock: one after the deadline is a timeout', () => {
    const deadline = answerDeadline(1_000, config)
    expect(scoreAnswer({ signing, personId: null, skipped: true, answeredAt: deadline + 1, validShares: shares, config }).panic).toBe('timeout')
  })

  it('ignores skipped when a person was picked', () => {
    expect(scoreAnswer({ signing, personId: 'kane', skipped: true, answeredAt: 2_000, validShares: shares, config }).panic).toBeNull()
  })
})

describe('moving a day on', () => {
  const start: DayPlay = { dayKey: '2026-12-02', startedAt: 0, signings: [] }

  it('serves questions in order and knows the open one', () => {
    expect(nextIndex(start, config)).toBe(0)
    const play = { ...start, signings: [scoreAnswer({ signing: served(0, 0), personId: 'kane', answeredAt: 1, validShares: shares, config }), served(1, 10)] }
    expect(openSigning(play)?.index).toBe(1)
    expect(nextIndex(play, config)).toBe(2)
  })

  it('times out an open question once its clock has gone', () => {
    const play = { ...start, signings: [served(0, 0)] }
    expect(settle(play, 33_000, Infinity, config)).toBe(play)
    const settled = settle(play, 33_001, Infinity, config)
    expect(settled.signings[0]).toMatchObject({ band: 'panic', panic: 'timeout', answeredAt: 30_000 })
  })

  it('fills every unserved question with a panic buy after the game deadline', () => {
    const play = { ...start, signings: [scoreAnswer({ signing: served(0, 0), personId: 'kane', answeredAt: 1, validShares: shares, config })] }
    const settled = settle(play, 1_001, 1_000, config)
    expect(settled.signings.map(s => s.index)).toEqual([0, 1, 2, 3, 4])
    expect(dayTotals(settled, config)).toMatchObject({ totalSpend: 40 + 4 * 50, panicBuys: 4, answered: 5, finished: true })
  })

  it('adds up a day', () => {
    const answers: Array<[string | null, number]> = [['kane', 2_000], ['phillips', 5_000], [null, 30_000], ['tugay', 8_000], ['obscure', 1_000]]
    const signings = answers.map(([person, took], index) => scoreAnswer({ signing: served(index, index * 100_000), personId: person, answeredAt: index * 100_000 + took, validShares: shares, config }))
    expect(dayTotals({ ...start, signings }, config)).toEqual({ totalSpend: 40 + 4 + 50 + 1 + 0, panicBuys: 1, totalTimeMs: 46_000, answered: 5, finished: true })
  })
})
