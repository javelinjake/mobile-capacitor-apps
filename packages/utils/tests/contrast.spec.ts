import { describe, expect, it } from 'vitest'
import { contrastRatio, luminance, parseHex } from '../src/color/contrast'

describe('contrast', () => {
  it('reads short and long hex colours and refuses anything else', () => {
    expect(parseHex('#fff')).toEqual([255, 255, 255])
    expect(parseHex('#D7262B')).toEqual([215, 38, 43])
    expect(parseHex('red')).toBeNull()
    expect(() => luminance('rgb(0,0,0)')).toThrow()
  })

  it('gives 21 for black on white and 1 for a colour on itself, either way round', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5)
    expect(contrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21, 5)
    expect(contrastRatio('#3FA66B', '#3FA66B')).toBe(1)
  })

  it('matches published figures', () => {
    // #767676 is the lightest grey that passes 4.5:1 on white.
    expect(contrastRatio('#767676', '#FFFFFF')).toBeCloseTo(4.54, 2)
  })
})
