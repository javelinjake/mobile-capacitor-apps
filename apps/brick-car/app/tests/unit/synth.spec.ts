import type { SoundName } from '@/lib/audio/synth'
import { SYNTH_SAMPLE_RATE } from '@ld/game'
import { describe, expect, it } from 'vitest'
import { renderMusic, renderSound } from '@/lib/audio/synth'

const NAMES: SoundName[] = ['snap', 'tap', 'bump', 'finish', 'count', 'go', 'error']

describe('placeholder sounds', () => {
  it.each(NAMES)('%s is a short, audible, clipped-safe sound that is the same every time', (name) => {
    const a = renderSound(name)
    const b = renderSound(name)
    expect(a.length).toBeGreaterThan(SYNTH_SAMPLE_RATE * 0.04)
    expect(a.length).toBeLessThan(SYNTH_SAMPLE_RATE)
    expect(Math.max(...a.map(Math.abs))).toBeGreaterThan(0.2)
    expect(Math.max(...a.map(Math.abs))).toBeLessThanOrEqual(1)
    expect([...a]).toEqual([...b])
  })

  it('the music loop starts and ends quietly so it repeats without a click', () => {
    const music = renderMusic(4)
    expect(Math.abs(music[0]!)).toBeLessThan(0.01)
    expect(Math.abs(music[music.length - 1]!)).toBeLessThan(0.01)
  })
})
