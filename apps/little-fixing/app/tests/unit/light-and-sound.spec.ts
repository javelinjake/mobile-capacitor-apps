import { lightAt } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { drawClick } from '@/lib/sounds'
import { paintLight } from '@/world/art/light'

/** A canvas that only remembers which colours it was filled with. */
function blankCanvas() {
  const fills: string[] = []
  const brush = {
    fillStyle: '',
    fillRect() {
      fills.push(this.fillStyle)
    },
  }
  return { canvas: { width: 100, height: 100, getContext: () => brush } as unknown as HTMLCanvasElement, fills }
}

const lamp = { x: 50, y: 50, reach: { x: 20, y: 10 } }

describe('the light', () => {
  it('leaves the lamps off by day and lights them at night', () => {
    // 1. Set up: a place with one lamp
    const day = blankCanvas()
    const night = blankCanvas()

    // 2. Do one thing: paint noon and ten at night
    paintLight(day.canvas, lightAt(12 * 60), [lamp])
    paintLight(night.canvas, lightAt(22 * 60), [lamp])

    // 3. Check: noon is plain white and nothing else, and night has a pool in three steps
    expect(day.fills).toEqual(['rgb(255, 255, 255)'])
    expect(night.fills[0]).toBe('rgb(120, 126, 196)')
    expect(new Set(night.fills.slice(1)).size).toBe(3)
  })
})

describe('the click', () => {
  it('can be heard, is over quickly, and is never loud enough to crackle', () => {
    // 1. Set up: a quarter of a second of silence
    const samples = new Float32Array(11025)

    // 2. Do one thing: draw the click into it
    drawClick(samples)

    // 3. Check: loud enough to hear, inside the limits, and quiet again by the end
    const loudest = Math.max(...samples.map(Math.abs))
    expect(loudest).toBeGreaterThan(0.2)
    expect(loudest).toBeLessThanOrEqual(1)
    expect(Math.max(...samples.slice(-1000).map(Math.abs))).toBeLessThan(0.01)
  })
})
