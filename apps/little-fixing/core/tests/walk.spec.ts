import type { Screen } from '../src'
import { describe, expect, it } from 'vitest'
import { aim, TILE, viewFor } from '../src'

const screen = (width: number, height: number, density: number, top = 0, bottom = 0, sides = 0): Screen => ({ width, height, density, safe: { top, bottom, left: sides, right: sides } })
const tiles = (length: number) => length / TILE

describe('aim', () => {
  it('ignores a resting thumb', () => {
    // 1. Set up: a thumb ten points off centre
    const lean = { x: 8, y: 6 }

    // 2. Do one thing: aim with it
    const direction = aim(lean, null)

    // 3. Check: you stand still
    expect(direction).toBeNull()
  })

  it('does not twitch on the diagonal', () => {
    // 1. Set up: walking right, with a thumb that wobbles either side of the diagonal, then leans well down
    const wobble = [{ x: 30, y: 29 }, { x: 30, y: 33 }, { x: 30, y: 36 }]
    const down = { x: 30, y: 38 }

    // 2. Do one thing: aim with each
    const wobbled = wobble.map(lean => aim(lean, 'right'))
    const turned = aim(down, 'right')

    // 3. Check: only a lean a quarter further changes direction
    expect(wobbled).toEqual(['right', 'right', 'right'])
    expect(turned).toBe('down')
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
})
