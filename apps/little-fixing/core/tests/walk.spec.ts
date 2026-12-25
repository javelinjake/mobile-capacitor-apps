import type { Screen } from '../src'
import { describe, expect, it } from 'vitest'
import { aim, TILE, viewFor } from '../src'

const screen = (width: number, height: number, density: number, top = 0, bottom = 0, sides = 0): Screen => ({ width, height, density, safe: { top, bottom, left: sides, right: sides } })
const tiles = (length: number) => length / TILE

describe('aim', () => {
  it('ignores a resting thumb', () => {
    // 1. Set up: a thumb ten points off centre, and one twelve points off
    const resting = { x: 8, y: 6 }
    const leaning = { x: 12, y: 0 }

    // 2. Do one thing: aim with each
    const directions = [resting, leaning].map(lean => aim(lean, null))

    // 3. Check: you stand still, then set off
    expect(directions).toEqual([null, 'right'])
  })

  it('does not twitch on the diagonal', () => {
    // 1. Set up: a thumb that wobbles either side of the diagonal, then leans well over the other way
    const wobble = [[30, 29], [30, 33], [30, 36]] as const
    const [far, near] = [38, 30]

    // 2. Do one thing: aim with it while walking right, and the same on its side while walking down
    const right = [...wobble.map(([x, y]) => aim({ x, y }, 'right')), aim({ x: near, y: far }, 'right')]
    const down = [...wobble.map(([y, x]) => aim({ x, y }, 'down')), aim({ x: far, y: near }, 'down')]

    // 3. Check: only a lean a quarter further changes direction
    expect(right).toEqual(['right', 'right', 'right', 'down'])
    expect(down).toEqual(['down', 'down', 'down', 'right'])
  })
})

describe('viewFor', () => {
  it('fits a tall phone, a short phone, a sideways phone and a tablet', () => {
    // 1. Set up: four screens
    const tall = screen(390, 844, 3, 47, 34)
    const short = screen(360, 640, 2, 24)
    const sideways = screen(844, 390, 3, 0, 21, 47)
    const tablet = screen(820, 1180, 2, 24, 20)

    // 2. Do one thing: see how much village each one shows
    const views = [tall, short, sideways, tablet].map(viewFor)

    // 3. Check: at 2 points a pixel on a phone and more on a tablet, and never fewer than eight tiles either way
    expect(views[0]).toEqual({ shape: 'upright', pixel: 6, scale: 2, width: 179, height: 170, nameplate: true })
    expect(views[1]).toMatchObject({ shape: 'upright', scale: 2, nameplate: false })
    expect(views[2]).toEqual({ shape: 'sideways', pixel: 6, scale: 2, width: 422, height: 195, nameplate: false })
    expect(views[3]!.scale).toBe(4)
    for (const view of views)
      expect(Math.min(tiles(view.width), tiles(view.height))).toBeGreaterThanOrEqual(8)
  })

  it('keeps every pixel square on a phone with an awkward screen', () => {
    // 1. Set up: Android phones with 2.625 device pixels to a point, and a very small one
    const screens = [screen(412, 915, 2.625, 24, 24), screen(915, 412, 2.625), screen(320, 568, 2, 20)]

    // 2. Do one thing: see how big an art pixel is, in device pixels
    const views = screens.map(viewFor)

    // 3. Check: always a whole number of them, and still eight tiles
    for (const view of views) {
      expect(Number.isInteger(view.pixel)).toBe(true)
      expect(Math.min(tiles(view.width), tiles(view.height))).toBeGreaterThanOrEqual(8)
    }
  })

  it('gives half of a split screen the village edge to edge', () => {
    // 1. Set up: the top half of two Android phones, both a little taller than wide, and a small whole phone
    const halves = [screen(360, 386, 3, 28), screen(412, 457, 2.625, 24)]
    const whole = screen(320, 568, 2, 20)

    // 2. Do one thing: see what each one gets
    const views = halves.map(viewFor)

    // 3. Check: no handheld with a sliver of village in it, still eight tiles, and the small phone keeps its handheld
    expect(views.map(view => view.shape)).toEqual(['sideways', 'sideways'])
    for (const view of views)
      expect(Math.min(tiles(view.width), tiles(view.height))).toBeGreaterThanOrEqual(8)
    expect(viewFor(whole).shape).toBe('upright')
  })

  it('changes size gently as a sideways window gets shorter', () => {
    // 1. Set up: a phone on its side in a browser, with the address bar taking more and more of it
    const heights = [360, 320, 290, 285, 280]

    // 2. Do one thing: see how many tiles high each one is
    const high = heights.map(height => tiles(viewFor(screen(780, height, 3)).height))

    // 3. Check: about twelve every time, and never half the size from one to the next
    for (const count of high) {
      expect(count).toBeGreaterThan(10)
      expect(count).toBeLessThan(14.5)
    }
  })
})
