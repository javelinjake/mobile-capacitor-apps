/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { LOGO_INK, LOGO_PAPER, SPORTS } from '@ld/undisclosed-fee-client/sport'
import { motorsport } from '@ld/undisclosed-fee-core/editions/motorsport'
import { describe, expect, it } from 'vitest'
import { appMeta } from '../../app.meta'

// Read as text: Vitest hands a test an empty string for an imported stylesheet.
const theme = readFileSync(`${import.meta.dirname}/../../src/assets/theme.css`, 'utf8')
const token = (name: string) => theme.match(new RegExp(`--color-${name}:\\s*(#[0-9A-F]{6})`, 'i'))?.[1]?.toUpperCase()

describe('the sport', () => {
  // The logo's accent bar, the icons (brand/build.ts) and the app's highlight colour are one colour.
  it('gives the theme, the app colour and the logo the same accent', () => {
    expect(token('primary')).toBe(SPORTS[motorsport.id as keyof typeof SPORTS].accent)
    expect(appMeta.themeColor.toUpperCase()).toBe(SPORTS[motorsport.id as keyof typeof SPORTS].accent)
  })

  it('draws the logo in the theme\'s ink and white, so the app and the icons match', () => {
    expect(token('base-100')).toBe(LOGO_INK)
    expect(token('base-content')).toBe(LOGO_PAPER)
    expect(appMeta.backgroundColor.toUpperCase()).toBe(LOGO_INK)
  })

  it('has a ball and a distinct accent for every sport', () => {
    const accents = Object.values(SPORTS).map(sport => sport.accent)
    expect(new Set(accents).size).toBe(accents.length)
    for (const sport of Object.values(SPORTS))
      expect(sport.glyph.parts.length).toBeGreaterThan(0)
  })
})
