import type { bonfireGame } from '@ld/little-fixing-core'
import { bonfireGame as game } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createShow } from '@/world/art/big-days/bonfire-night/show'

/** The light the show lays over the dark, for a phone upright: the last thing painted, and nothing else. */
const SIZE = { width: 187, height: 230 }
let latest: ImageData | null = null

beforeEach(() => {
  latest = null
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => new Proxy({}, {
    get: (_, name) => {
      if (name === 'createImageData')
        return (width: number, height: number) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) })
      return name === 'putImageData' ? (image: ImageData) => latest = image : () => {}
    },
    set: () => true,
  }) as never)
})
afterEach(() => vi.restoreAllMocks())

const COLOURS: Record<bonfireGame.Kind, bonfireGame.Colour> = { fountain: 'gold', wheel: 'green', candle: 'red', rocket: 'red', willow: 'gold', crackler: 'silver', whistler: 'silver' }
const showOf = () => createShow({ hasLight: true, hasPier: true, who: [] })
const brush = () => document.createElement('canvas').getContext('2d')!
const send = (show: ReturnType<typeof showOf>, kinds: readonly bonfireGame.Kind[]) => kinds.forEach((kind, place) => show.light({ kind, colour: COLOURS[kind], place }))

/** How bright a value out of 255 really is, from nought to one. */
const BRIGHT = Array.from({ length: 256 }, (_, value) => value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4)
const CELL = 10

/** How bright each patch of the sky is, twenty points across on a phone, and the whole of it last. */
function patches({ width, height, data }: ImageData): number[] {
  const [across, down] = [Math.floor(width / CELL), Math.floor(height / CELL)]
  const cells = Array.from({ length: across * down }, () => 0)
  for (let y = 0; y < down * CELL; y++) {
    for (let x = 0; x < across * CELL; x++) {
      const pixel = (y * width + x) * 4
      const cell = Math.floor(y / CELL) * across + Math.floor(x / CELL)
      cells[cell] = cells[cell]! + (0.2126 * BRIGHT[data[pixel]!]! + 0.7152 * BRIGHT[data[pixel + 1]!]! + 0.0722 * BRIGHT[data[pixel + 2]!]!) / CELL ** 2
    }
  }
  return [...cells, cells.reduce((sum, cell) => sum + cell, 0) / cells.length]
}

const A_FLASH = 0.1
/** The most flashes there are in any one second: up by a tenth of white, and down by a tenth again, which is how the rules for the web count them. */
function mostInASecond(values: readonly number[], aSecond: number): number {
  const ends: number[] = []
  let [low, high, isUp] = [values[0]!, values[0]!, false]
  for (const [at, value] of values.entries()) {
    low = Math.min(low, value)
    high = Math.max(high, value)
    if (!isUp && value - low >= A_FLASH)
      [isUp, high] = [true, value]
    if (isUp && high - value >= A_FLASH) {
      ends.push(at);
      [isUp, low] = [false, value]
    }
  }
  return Math.max(0, ...ends.map(from => ends.filter(at => at >= from && at < from + aSecond).length))
}

/** All of it, thirty pictures a second, with somebody pressing the button as fast as they can. */
function watch(kinds: readonly bonfireGame.Kind[], seconds: number): number[][] {
  const [show, on] = [showOf(), brush()]
  send(show, kinds)
  return Array.from({ length: seconds * 30 }, (_, frame) => {
    show.paint(on, SIZE, frame / 30, false)
    return patches(latest!)
  })
}

describe('the light of the fireworks', () => {
  it.each([
    ['one of every kind', game.KINDS],
    ['every bang there is, one on top of another', ['rocket', 'crackler', 'rocket', 'crackler', 'willow', 'rocket'] as const],
    ['nothing but candles and wheels', ['candle', 'candle', 'wheel', 'wheel', 'candle'] as const],
  ])('never flashes more than three times in a second, however fast you press: %s', (_, kinds) => {
    // 1. Set up: all of them asked for at once
    const seconds = Math.ceil(kinds.length * 0.7 + 5)

    // 2. Do one thing: watch the whole of it
    const pictures = watch(kinds, seconds)

    // 3. Check: something did light up, and no patch of sky, nor all of it together, came and went more than three times in any second
    const worst = pictures[0]!.map((_cell, patch) => mostInASecond(pictures.map(picture => picture[patch]!), 30))
    expect(Math.max(...pictures.map(picture => Math.max(...picture)))).toBeGreaterThan(0.2)
    expect(Math.max(...worst)).toBeLessThanOrEqual(3)
  }, 30_000)

  it('is one still picture of each with the lights steady, and it is the same picture for as long as you look', () => {
    // 1. Set up: a rocket, with nothing to move
    const [show, on] = [showOf(), brush()]
    send(show, ['rocket'])
    show.paint(on, SIZE, 0, true)
    const first = latest!.data.slice()

    // 2. Do one thing: go on looking at it
    show.paint(on, SIZE, 4, true)

    // 3. Check: the whole rocket is there, from the sea to the last spark, and not one pixel of it has changed
    expect(patches(latest!).filter(cell => cell > 0.02).length).toBeGreaterThan(40)
    expect(latest!.data).toEqual(first)
  })

  it('goes quite dark when the last of them has come down', () => {
    // 1. Set up: a willow, which is the slowest, and nothing after it
    const [show, on] = [showOf(), brush()]
    send(show, ['willow'])
    show.goDark()

    // 2. Do one thing: wait for it
    for (let frame = 0; frame < 30 * 11; frame++)
      show.paint(on, SIZE, frame / 30, false)

    // 3. Check: there is no light left anywhere
    expect(Math.max(...patches(latest!))).toBe(0)
  })
})
