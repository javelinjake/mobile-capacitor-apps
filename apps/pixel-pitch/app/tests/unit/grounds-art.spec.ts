import { describe, expect, it } from 'vitest'
import { buildingSize, GROUND_Y, lockedRects, PLOT_W, plotRects, scaffoldRects } from '@/features/game/lib/grounds-art'

const kit = ['#d62d2d', '#f4f4f4'] as const

/** Every rect inside the plot: nothing drawn off its edges or under the grass. */
function inPlot(rects: ReturnType<typeof plotRects>) {
  return rects.every(rect => rect.x >= 0 && rect.y >= 0 && rect.x + rect.w <= PLOT_W && rect.y + rect.h <= GROUND_Y)
}

describe('the grounds picture', () => {
  it('draws a building that grows with its level and stays inside its plot', () => {
    let last = { w: 0, h: 0 }
    for (let level = 1; level <= 5; level++) {
      const size = buildingSize(level)
      expect(size.w).toBeGreaterThanOrEqual(last.w)
      expect(size.h).toBeGreaterThanOrEqual(last.h)
      expect(size.w > last.w || size.h > last.h).toBe(true)
      last = size
      expect(inPlot(plotRects('physio', level, kit))).toBe(true)
      expect(inPlot(scaffoldRects(level))).toBe(true)
    }
  })

  it('puts the club colour on the roof and windows on every floor, the ground floor\'s beside the door', () => {
    const rects = plotRects('physio', 5, kit)
    expect(rects.find(rect => rect.key === 'roof')?.fill).toBe(kit[0])
    const floors = new Set(rects.filter(rect => rect.key.startsWith('window-')).map(rect => rect.key.split('-')[1]))
    expect(floors.size).toBe(4)
  })

  it('shows bare earth for an open plot with nothing built, and a fence for one not open yet', () => {
    const bare = plotRects('physio', 0, kit)
    expect(bare.some(rect => rect.key === 'wall')).toBe(false)
    expect(bare.some(rect => rect.key === 'earth')).toBe(true)
    const locked = lockedRects()
    expect(locked.some(rect => rect.key === 'wall')).toBe(false)
    expect(locked.some(rect => rect.key === 'rail')).toBe(true)
    expect(inPlot(locked)).toBe(true)
  })
})
