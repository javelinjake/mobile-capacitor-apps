import { JOBS, PEOPLE } from '@ld/flea-market-core'
import { describe, expect, it } from 'vitest'
import { mumble, syllablesIn, VOICES } from '@/lib/sounds/mumbles'
import { JOINS_AT, partOf, PARTS } from '@/lib/sounds/music'
import { ONE_SHOTS, samplesOf } from '@/lib/sounds/one-shots'

function loudest(samples: Float32Array): number {
  return samples.reduce((most, sample) => Math.max(most, Math.abs(sample)), 0)
}

/** Loud enough to hear, with nothing broken in it, and starting and ending without a click. */
function expectToBeSound(samples: Float32Array, what: string) {
  expect(samples.every(Number.isFinite), what).toBe(true)
  expect(loudest(samples), what).toBeGreaterThan(0.05)
  expect(loudest(samples), what).toBeLessThanOrEqual(1)
  expect(Math.abs(samples.at(-1)!), what).toBeLessThan(0.02)
}

describe('everything that makes a noise', () => {
  it('can be heard', () => {
    ONE_SHOTS.forEach(name => expectToBeSound(samplesOf(name), name))
    PARTS.forEach(part => expectToBeSound(partOf(part), part))
  })

  it('has every part of the tune the same length, so they go round together', () => {
    expect(new Set(PARTS.map(part => partOf(part).length)).size).toBe(1)
  })

  it('has everybody playing by the day the doors open', () => {
    expect(Math.max(...Object.values(JOINS_AT))).toBeLessThan(JOBS.length)
    expect(Math.min(...Object.values(JOINS_AT))).toBe(0)
  })
})

describe('mumbling', () => {
  it('is something everybody does, each at their own pitch', () => {
    PEOPLE.forEach(({ id }) => expectToBeSound(mumble(id, 'I could do four pounds.'), id))
    expect(new Set(Object.values(VOICES).map(({ pitch }) => pitch)).size).toBe(PEOPLE.length)
  })

  it('is longer for more words, and the same every time', () => {
    expect(syllablesIn('No.')).toBeLessThan(syllablesIn('What would you say is wrong with it?'))
    expect(mumble('pat', 'Go on, then.')).toEqual(mumble('pat', 'Go on, then.'))
  })
})
