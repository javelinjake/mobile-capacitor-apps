import { describe, expect, it } from 'vitest'
import { CLIP, stepAt } from '@/lib/clip/clip-frames'
import { CALM, seaLoudness } from '@/lib/sounds/sea'
import { tideSum } from '@/lib/tide/tide-sum'

describe('the clip', () => {
  it('opens on the digging and ends on what was left', () => {
    expect(stepAt(0, 900)).toBe(0)
    expect(stepAt(0.5, 900)).toBe(0)
    expect(stepAt(CLIP.seconds - 0.5, 900)).toBe(900)
    expect(stepAt(CLIP.seconds, 900)).toBe(900)
  })

  it('never goes backwards in between', () => {
    const steps = Array.from({ length: 181 }, (_, frame) => stepAt(frame / 30, 900))
    expect(steps).toEqual([...steps].sort((a, b) => a - b))
  })
})

describe('the sea', () => {
  const water = (depth: number) => new Float64Array(39 * 62).fill(depth)

  it('laps quietly until the tide starts', () => {
    expect(seaLoudness({ water: water(3), step: 0 }, 1)).toBe(CALM)
    expect(seaLoudness({ water: water(1), step: 5 }, 1)).toBe(CALM)
  })

  it('gets louder with the wave, and only so loud', () => {
    expect(seaLoudness({ water: water(2), step: 5 }, 1)).toBeGreaterThan(CALM)
    expect(seaLoudness({ water: water(50), step: 5 }, 1)).toBe(1)
  })
})

it('has the same letters for the same tide, and others for another', () => {
  const wall = { dig: false, x1: 160, y1: 392, x2: 230, y2: 392 }
  expect(tideSum('first-paddle', [wall])).toBe(tideSum('first-paddle', [wall]))
  expect(tideSum('first-paddle', [wall])).not.toBe(tideSum('first-paddle', []))
})
