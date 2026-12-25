import { describe, expect, it } from 'vitest'
import { textScale } from '../src/use-phone-text-size'

describe('the iPhone’s text size', () => {
  it('is the size the app was drawn at, until somebody changes it', () => {
    expect(textScale(17)).toBe(1)
  })

  it('grows with the phone’s, up to a limit', () => {
    expect(textScale(20.4)).toBeCloseTo(1.2)
    expect(textScale(53)).toBe(1.4)
    expect(textScale(53, 2)).toBe(2)
  })

  it('never makes anything smaller than it was drawn, or breaks on a size it can’t read', () => {
    expect(textScale(14)).toBe(1)
    expect(textScale(Number.NaN)).toBe(1)
  })
})
