import { lightAt } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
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
    paintLight(day.canvas, lightAt(12 * 60, 'May'), [lamp])
    paintLight(night.canvas, lightAt(22 * 60, 'May'), [lamp])

    // 3. Check: noon is plain white and nothing else, and night has a pool in three steps
    expect(day.fills).toEqual(['rgb(255, 255, 255)'])
    expect(night.fills[0]).toBe('rgb(120, 126, 196)')
    expect(new Set(night.fills.slice(1)).size).toBe(3)
  })
})
