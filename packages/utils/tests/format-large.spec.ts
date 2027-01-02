import { describe, expect, it } from 'vitest'
import { formatLarge } from '../src/number/format-large'

describe('formatLarge', () => {
  it('is formatCompact up to Q', () => {
    expect(formatLarge(999)).toBe('999')
    expect(formatLarge(1234)).toBe('1.23k')
    expect(formatLarge(4.56e15)).toBe('4.56Q')
    expect(formatLarge(999.9e15)).toBe('999Q')
  })

  it('goes on in pairs of letters', () => {
    expect(formatLarge(1e18)).toBe('1.00aa')
    expect(formatLarge(45.67e21)).toBe('45.6ab')
    expect(formatLarge(789.9e24)).toBe('789ac')
    expect(formatLarge(1e18 * 1000 ** 25)).toBe('1.00az')
    expect(formatLarge(1e18 * 1000 ** 26)).toBe('1.00ba')
    expect(formatLarge(1e290)).toMatch(/^100d[a-z]$/)
  })

  it('never shows more than there is, or a price as less than it is', () => {
    expect(formatLarge(1.239e18)).toBe('1.23aa')
    expect(formatLarge(1.231e18, { round: 'up' })).toBe('1.24aa')
    expect(formatLarge(999.96e18, { round: 'up' })).toBe('1.00ab')
    expect(formatLarge(12.4)).toBe('12')
    expect(formatLarge(12.4, { round: 'up' })).toBe('13')
  })

  it('has every thousand on the right letters, whatever the logarithm says', () => {
    for (let step = 0; step < 90; step++) {
      const text = formatLarge(1.5 * 1000 ** (step + 6))
      expect(text).toMatch(/^1\.(?:50|49)[a-d][a-z]$/)
    }
  })

  it('keeps the sign', () => {
    expect(formatLarge(-2.5e18)).toBe('−2.50aa')
  })
})
