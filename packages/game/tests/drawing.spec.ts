import { describe, expect, it } from 'vitest'
import { strokePath, toGridPoint } from '../src/drawing-path'

describe('drawing', () => {
  it('turns a stroke into a closed outline, a dot for one point and nothing for none', () => {
    const line = strokePath([[10, 10], [60, 10], [120, 40]], 12)
    expect(line.startsWith('M')).toBe(true)
    expect(line.endsWith('Z')).toBe(true)
    expect(strokePath([[50, 50]], 12)).toMatch(/^M.*Z$/)
    expect(strokePath([], 12)).toBe('')
  })

  it('makes a wider outline for a wider pen', () => {
    const ys = (path: string) => [...path.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map(match => Number(match[2]))
    const span = (path: string) => Math.max(...ys(path)) - Math.min(...ys(path))
    const points = [[0, 100], [200, 100], [400, 100]] as const
    expect(span(strokePath(points, 40))).toBeGreaterThan(span(strokePath(points, 10)))
  })

  it('maps a pointer to the grid whatever size the pad is on screen, and keeps it inside', () => {
    const box = { left: 20, top: 100, width: 350, height: 315 }
    const grid = { width: 1000, height: 900 }
    expect(toGridPoint({ x: 20, y: 100 }, box, grid)).toEqual([0, 0])
    expect(toGridPoint({ x: 195, y: 257.5 }, box, grid)).toEqual([500, 450])
    expect(toGridPoint({ x: 900, y: -40 }, box, grid)).toEqual([1000, 0])
    expect(toGridPoint({ x: 0, y: 0 }, { left: 0, top: 0, width: 0, height: 0 }, grid)).toEqual([0, 0])
  })
})
