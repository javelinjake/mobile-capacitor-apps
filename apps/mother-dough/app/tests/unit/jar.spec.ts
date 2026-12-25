import { LEVELS, NAME } from '@ld/mother-dough-core'
import { describe, expect, it } from 'vitest'
import { bubblesIn, fitLabel, FLOOR, isOverTheTop, LABEL, placeFace, topOf } from '@/components/art/jar-shape'
import { ONE_SHOTS, samplesOf } from '@/lib/sounds/one-shots'

const EVERY_LEVEL = Array.from({ length: 41 }, (_, step) => step / 20)

describe('the jar', () => {
  it('fills up as he rises, from the dregs to over the top', () => {
    const tops = EVERY_LEVEL.map(topOf)
    expect(tops).toEqual([...tops].sort((a, b) => b - a))
    expect(isOverTheTop(LEVELS.doubled)).toBe(true)
    expect(isOverTheTop(LEVELS.line)).toBe(false)
  })

  it('keeps his face out from under the label and off the bottom, however full it is', () => {
    for (const level of EVERY_LEVEL) {
      const { y, scale } = placeFace(topOf(level), true)
      expect(y - 12 * scale, `level ${level}`).toBeGreaterThan(LABEL.y + LABEL.height)
      expect(y + 21 * scale, `level ${level}`).toBeLessThan(FLOOR)
    }
  })

  it('keeps every bubble in the dough', () => {
    for (const level of EVERY_LEVEL) {
      for (const { y, r } of bubblesIn(topOf(level)))
        expect(y - r > topOf(level) - 4 && y + r < FLOOR + 8, `level ${level}`).toBe(true)
    }
  })

  it('fits the longest name on the label, inside the glass', () => {
    const { width, size } = fitLabel('W'.repeat(NAME.longest))
    expect(width).toBeLessThanOrEqual(2 * 66)
    expect(size).toBeGreaterThanOrEqual(11)
    expect(fitLabel('Gerald')).toEqual({ width: 92, size: 19 })
  })
})

describe('his noises', () => {
  it.each(ONE_SHOTS)('%s can be heard, and never clips', (sound) => {
    const samples = samplesOf(sound)
    const loudest = samples.reduce((most, sample) => Math.max(most, Math.abs(sample)), 0)
    expect(loudest).toBeGreaterThan(0.1)
    expect(loudest).toBeLessThanOrEqual(1)
  })
})
