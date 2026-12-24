import { findDay } from '@ld/half-time-core'
import { describe, expect, it } from 'vitest'
import { crowd, humPitch, kettles, warning } from '@/lib/sounds/levels'
import { ONE_SHOTS, samplesOf } from '@/lib/sounds/one-shots'

const cupFinal = findDay('cup-final')!
const tuesday = findDay('tuesday')!

describe('the hum', () => {
  // One percent down is half a hertz. Nobody can hear that, so they are given ten percent.
  it('follows the frequency, tenfold', () => {
    expect(humPitch(50)).toBe(220)
    expect(humPitch(49.5)).toBeCloseTo(198)
    expect(humPitch(50.5)).toBeCloseTo(242)
    expect(humPitch(0)).toBeGreaterThan(0)
  })

  it('has a warning under it below 49.5, which rises as it gets worse', () => {
    expect(warning(49.6).level).toBe(0)
    expect(warning(49).level).toBeGreaterThan(warning(49.4).level)
    expect(warning(49).pitch).toBeGreaterThan(warning(49.4).pitch)
    expect(warning(48.8).level).toBeCloseTo(1)
  })
})

describe('half-time', () => {
  it('starts with one kettle and ends with hundreds', () => {
    expect(kettles(cupFinal, 44)).toEqual({ one: 0, hundreds: 0 })
    const first = kettles(cupFinal, 46)
    expect(first.one).toBe(1)
    expect(first.hundreds).toBeLessThan(0.05)
    expect(kettles(cupFinal, 50).hundreds).toBeCloseTo(1)
    expect(kettles(cupFinal, 95).hundreds).toBeLessThan(0.05)
  })

  it('hushes the crowd just before', () => {
    expect(crowd(cupFinal, 20)).toBe(1)
    expect(crowd(cupFinal, 44)).toBeLessThan(0.2)
    expect(crowd(cupFinal, 65)).toBe(1)
    expect(crowd(tuesday, 20)).toBe(0)
  })
})

it('draws every short sound without going over the top', () => {
  for (const sound of ONE_SHOTS) {
    const samples = samplesOf(sound)
    expect(samples.length).toBeGreaterThan(0)
    expect(Math.max(...samples.map(Math.abs))).toBeLessThanOrEqual(1)
    expect(samples.some(sample => Math.abs(sample) > 0.05)).toBe(true)
  }
})
