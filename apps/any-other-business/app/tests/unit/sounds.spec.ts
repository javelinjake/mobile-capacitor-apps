import type { Sound } from '@/lib/sounds/draw'
import { REGULAR_IDS } from '@ld/any-other-business-core'
import { SYNTH_SAMPLE_RATE } from '@ld/game'
import { describe, expect, it } from 'vitest'
import { ROOM, SOUNDS } from '@/lib/sounds/draw'
import { VOICES } from '@/lib/sounds/voices'

function samplesOf({ seconds, draw }: Sound): Float32Array {
  const samples = new Float32Array(Math.floor(seconds * SYNTH_SAMPLE_RATE))
  draw(samples)
  return samples
}

/** How loud a stretch is, on average. */
function loudness(samples: Float32Array): number {
  return Math.sqrt(samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length)
}

describe('the regulars’ voices', () => {
  // A voice is a greeting before each motion, so it can’t hold anybody up.
  it('are all about half a second long', () => {
    for (const id of REGULAR_IDS) {
      expect(SOUNDS[id].seconds, id).toBeGreaterThan(0.2)
      expect(SOUNDS[id].seconds, id).toBeLessThan(0.8)
    }
  })

  // With your eyes shut you should still know who has come in.
  it('are all different', () => {
    const voices = REGULAR_IDS.map(id => JSON.stringify(VOICES[id]))
    expect(new Set(voices).size).toBe(REGULAR_IDS.length)
  })
})

// A typo in a number can make a sound silent, or loud enough to hurt.
it('no sound is silent or deafening', () => {
  for (const [name, sound] of Object.entries(SOUNDS)) {
    const level = loudness(samplesOf(sound))
    expect(level, name).toBeGreaterThan(0.02)
    expect(level, name).toBeLessThan(0.5)
  }
})

// The hall plays round and round. A dip where the end meets the start would sound like breathing.
it('the village hall is as loud at the join as anywhere else', () => {
  const samples = samplesOf(ROOM)
  const half = Math.floor(SYNTH_SAMPLE_RATE / 4)
  const join = Float32Array.from([...samples.slice(-half), ...samples.slice(0, half)])
  const usual = loudness(samples)
  expect(usual).toBeGreaterThan(0.001)
  expect(loudness(join) / usual).toBeGreaterThan(0.75)
  expect(loudness(join) / usual).toBeLessThan(1.35)
})
