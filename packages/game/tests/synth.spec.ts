import { describe, expect, it } from 'vitest'
import { addNoise, addTone, clipSamples, SYNTH_SAMPLE_RATE, synthNoise } from '../src'

const peak = (samples: Float32Array) => samples.reduce((most, value) => Math.max(most, Math.abs(value)), 0)

function crossings(samples: Float32Array) {
  let count = 0
  for (let i = 1; i < samples.length; i++)
    count += samples[i - 1]! < 0 && samples[i]! >= 0 ? 1 : 0
  return count
}

describe('synth', () => {
  it('writes a tone at its pitch, where it is asked to, and drops what does not fit', () => {
    const samples = new Float32Array(SYNTH_SAMPLE_RATE)
    addTone(samples, { at: 0.5, seconds: 2, frequency: 440, gain: 0.5, decay: 0 })
    expect(peak(samples.subarray(0, SYNTH_SAMPLE_RATE / 2))).toBe(0)
    expect(crossings(samples)).toBeGreaterThan(215)
    expect(crossings(samples)).toBeLessThan(225)
    expect(peak(samples)).toBeCloseTo(0.5, 2)
  })

  it('slides from one pitch to another', () => {
    const samples = new Float32Array(SYNTH_SAMPLE_RATE)
    addTone(samples, { at: 0, seconds: 1, frequency: 200, slideTo: 600, gain: 1, decay: 0 })
    const half = SYNTH_SAMPLE_RATE / 2
    expect(crossings(samples.subarray(half))).toBeGreaterThan(crossings(samples.subarray(0, half)) * 1.5)
  })

  it('keeps loud sounds in range, and noise the same from the same seed', () => {
    expect(peak(clipSamples(new Float32Array([2, -3, 0.5])))).toBe(1)
    const draw = () => Array.from({ length: 5 }, synthNoise(7))
    expect(draw()).toEqual(draw())
    expect(Math.max(...draw().map(Math.abs))).toBeLessThanOrEqual(1)
  })

  it('writes a burst of noise where it is asked to, softer the more it is muffled', () => {
    const burst = (muffle: number) => {
      const samples = new Float32Array(SYNTH_SAMPLE_RATE)
      addNoise(samples, { at: 0.5, seconds: 0.25, gain: 1, muffle, seed: 3 })
      return samples
    }
    const hiss = burst(0)
    expect(peak(hiss.subarray(0, SYNTH_SAMPLE_RATE / 2))).toBe(0)
    expect(peak(hiss.subarray(SYNTH_SAMPLE_RATE * 0.76))).toBe(0)
    expect(peak(hiss)).toBeGreaterThan(peak(burst(0.9)))
    expect(burst(0.5)).toEqual(burst(0.5))
  })
})
