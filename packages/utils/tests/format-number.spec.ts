import { describe, expect, it } from 'vitest'
import { formatCompact, formatNumber, formatPercent, formatSigned, formatSignedDiff } from '../src/number/format-number'

describe('formatNumber', () => {
  it('rounds away float noise', () => {
    expect(formatNumber(0.1 + 0.2, { decimals: 1 })).toBe('0.3')
    expect(formatNumber(88.6 - 82, { decimals: 1 })).toBe('6.6')
    expect(formatNumber(88.6 - 82)).toBe('7')
  })

  it('keeps or trims trailing zeros', () => {
    expect(formatNumber(88, { decimals: 1 })).toBe('88.0')
    expect(formatNumber(88, { decimals: 1, trim: true })).toBe('88')
  })

  it('adds thousands separators and a true minus, and never prints −0', () => {
    expect(formatNumber(12345.6)).toBe('12,346')
    expect(formatNumber(-3.2)).toBe('−3')
    expect(formatNumber(-0.2)).toBe('0')
  })
})

describe('formatSigned and formatSignedDiff', () => {
  it('always shows the sign, and nothing for zero', () => {
    expect(formatSigned(6)).toBe('+6')
    expect(formatSigned(-6.6, { decimals: 1 })).toBe('−6.6')
    expect(formatSigned(0.04, { decimals: 1 })).toBe('0.0')
  })

  it('works the difference out from the shown numbers', () => {
    expect(formatSignedDiff(82, 88.6, { decimals: 1 })).toBe('−6.6')
    expect(formatSignedDiff(88.6, 82, { decimals: 1 })).toBe('+6.6')
    expect(formatSignedDiff(82.4, 81.6)).toBe('0')
  })
})

describe('formatPercent', () => {
  it('shows a fraction as a whole percent by default', () => {
    expect(formatPercent(0.87)).toBe('87%')
    expect(formatPercent(0.574)).toBe('57%')
    expect(formatPercent(0)).toBe('0%')
    expect(formatPercent(1)).toBe('100%')
  })

  it('never rounds a real chance to 0% or 100%', () => {
    expect(formatPercent(0.003)).toBe('<1%')
    expect(formatPercent(0.997)).toBe('>99%')
    expect(formatPercent(0.0004, { decimals: 1 })).toBe('<0.1%')
  })

  it('takes decimals, trimming and a sign', () => {
    expect(formatPercent(0.0025, { decimals: 2, trim: true })).toBe('0.25%')
    expect(formatPercent(0.125, { decimals: 1, trim: true })).toBe('12.5%')
    expect(formatPercent(0.05, { signed: true })).toBe('+5%')
    expect(formatPercent(0.006, { decimals: 1, signed: true })).toBe('+0.6%')
  })
})

describe('formatCompact', () => {
  it('keeps small numbers whole and shortens the rest to three figures', () => {
    expect([0, 7, 999, 1000, 1150, 1239, 12_345, 123_456, 1_234_567, 98_765_432_109, 4_500_000_000_000, 9_007_199_254_740_991].map(value => formatCompact(value)))
      .toEqual(['0', '7', '999', '1.00k', '1.15k', '1.23k', '12.3k', '123k', '1.23M', '98.7B', '4.50T', '9.00Q'])
  })

  it('rounds a balance down and a price up', () => {
    expect(formatCompact(1249)).toBe('1.24k')
    expect(formatCompact(1241, { round: 'up' })).toBe('1.25k')
    expect(formatCompact(1240, { round: 'up' })).toBe('1.24k')
    expect(formatCompact(999_999, { round: 'up' })).toBe('1.00M')
    expect(formatCompact(999_999)).toBe('999k')
  })

  it('drops fractions and signs negatives with a true minus', () => {
    expect(formatCompact(12.9)).toBe('12')
    expect(formatCompact(-1249)).toBe('−1.24k')
  })
})
