import { contrastRatio } from '@ld/utils/color/contrast'
import { describe, expect, it } from 'vitest'
import { offers } from '../src/offers'
import { defaultTheme, INK, pens, penWidths, SURFACE, themeIdFor, themes } from '../src/themes'

/** Text needs 4.5:1 (WCAG AA). A theme that fails here cannot ship. */
const AA = 4.5

describe('every theme file', () => {
  it('has one default and unique ids', () => {
    expect(themes.filter(theme => theme.default)).toHaveLength(1)
    expect(new Set(themes.map(theme => theme.id)).size).toBe(themes.length)
  })

  describe.each(themes)('$name', (theme) => {
    it('can be read: ink on the ground, text on the accent, ink on every tile', () => {
      expect(contrastRatio(INK, theme.ground), 'ink on ground').toBeGreaterThanOrEqual(AA)
      expect(contrastRatio(theme.onAccent, theme.accent), 'onAccent on accent').toBeGreaterThanOrEqual(AA)
      for (const tile of [theme.tile1, theme.tile2, theme.tile3])
        expect(contrastRatio(INK, tile), `ink on ${tile}`).toBeGreaterThanOrEqual(AA)
    })

    it('keeps the pattern as light as the ground or the surface, because text sits on it', () => {
      if (theme.pattern.kind === 'dots') {
        const color = theme.pattern.color
        expect(color.toUpperCase() === SURFACE || contrastRatio(INK, color) >= contrastRatio(INK, theme.ground)).toBe(true)
      }
    })

    it('has twelve different icons and twelve different colours, each readable under its glyph', () => {
      expect(new Set(theme.icons.map(icon => icon.id)).size).toBe(12)
      expect(new Set(theme.swatches.map(swatch => swatch.color.toUpperCase())).size).toBe(12)
      expect(new Set(theme.swatches.map(swatch => swatch.name)).size).toBe(12)
      // The glyph is drawn in ink or white, whichever shows better on the swatch.
      for (const swatch of theme.swatches)
        expect(Math.max(contrastRatio(INK, swatch.color), contrastRatio(SURFACE, swatch.color)), swatch.name).toBeGreaterThanOrEqual(3)
    })

    it('only features offers that exist', () => {
      for (const id of theme.featuredOffers)
        expect(offers.map(offer => offer.id)).toContain(id)
    })

    it('has a schedule that runs forwards', () => {
      if (theme.schedule)
        expect(theme.schedule.start <= theme.schedule.end).toBe(true)
    })
  })

  it('matches the figures in the spec', () => {
    const christmas = themes.find(theme => theme.id === 'christmas')!
    expect(contrastRatio(INK, christmas.ground)).toBeCloseTo(12.7, 0)
    expect(contrastRatio(christmas.onAccent, christmas.accent)).toBeCloseTo(5.0, 0)
  })
})

describe('the theme for a new room', () => {
  it('is the scheduled one inside its dates and the default outside them', () => {
    expect(themeIdFor(Date.UTC(2026, 11, 1))).toBe('christmas')
    expect(themeIdFor(Date.UTC(2027, 0, 5, 23, 59))).toBe('christmas')
    expect(themeIdFor(Date.UTC(2027, 0, 6))).toBe(defaultTheme.id)
    expect(themeIdFor(Date.UTC(2026, 10, 30))).toBe('sky-orange')
  })
})

describe('the drawing pens', () => {
  it('has eight pens that can be seen on white, and three sizes that grow', () => {
    expect(pens).toHaveLength(8)
    expect(new Set(pens.map(pen => pen.color.toUpperCase())).size).toBe(8)
    for (const pen of pens)
      expect(contrastRatio(pen.color, SURFACE), pen.name).toBeGreaterThanOrEqual(1.4)
    expect(penWidths).toHaveLength(3)
    expect(penWidths[0].size).toBeLessThan(penWidths[1].size)
    expect(penWidths[1].size).toBeLessThan(penWidths[2].size)
  })
})
