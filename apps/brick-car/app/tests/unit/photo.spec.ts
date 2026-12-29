// @vitest-environment node
import type { Marks } from '@/lib/photo/marks'
import { describe, expect, it } from 'vitest'
import { groundLine, scaleMarks } from '@/lib/photo/marks'
import { createReader } from '@/lib/photo/reader'
import { paintFor } from '@/lib/photo/squares'

const [WIDTH, HEIGHT] = [220, 150]
const [LEFT, RIGHT, WHEEL_Y, R] = [70, 155, 108, 13]
/** Side on, front on the left: a low red bonnet, a tall cabin at the back with a dark window, and a white sill. */
const PAINTED: Array<[x: number, y: number, w: number, h: number, rgb: number[]]> = [
  [46, 76, 132, 14, [206, 40, 34]],
  [46, 90, 132, 12, [226, 226, 222]],
  [104, 48, 74, 28, [206, 40, 34]],
  [116, 60, 30, 14, [28, 30, 34]],
]

/** The same grain every time. */
function grain(seed: number) {
  let state = seed
  return () => {
    state = (state * 16807) % 2147483647
    return state / 2147483647
  }
}

/** A made-up photo: a wall, a floor, a shadow, a car with two wheels, and the grain of a phone's camera over all of it. */
function photograph({ flip = false, dim = 1, car = true } = {}) {
  const random = grain(5)
  const rgba = new Uint8ClampedArray(WIDTH * HEIGHT * 4)
  const truth = new Uint8Array(WIDTH * HEIGHT)
  for (let y = 0; y < HEIGHT; y++) {
    for (let column = 0; column < WIDTH; column++) {
      const x = flip ? WIDTH - 1 - column : column
      let rgb = y < 96 ? [170 - y * 0.3, 184 - y * 0.3, 190 - y * 0.2] : [150, 128, 100]
      if (car && y > 112 && y < 124 && x > 50 && x < 176)
        rgb = rgb.map(value => value * 0.6)
      if (car) {
        for (const [left, top, wide, high, paint] of PAINTED) {
          if (x >= left && x < left + wide && y >= top && y < top + high) {
            rgb = paint
            truth[y * WIDTH + column] = 1
          }
        }
        for (const wheel of [LEFT, RIGHT]) {
          const far = Math.hypot(x - wheel, y - WHEEL_Y)
          if (far < R) {
            rgb = far < R * 0.5 ? [180, 184, 190] : [24, 24, 26]
            truth[y * WIDTH + column] = 1
          }
        }
      }
      for (let i = 0; i < 3; i++)
        rgba[(y * WIDTH + column) * 4 + i] = rgb[i]! * dim + (random() - 0.5) * 14
      rgba[(y * WIDTH + column) * 4 + 3] = 255
    }
  }
  return { rgba, width: WIDTH, height: HEIGHT, truth }
}

function open(options: Parameters<typeof photograph>[0] = {}) {
  const read = createReader()
  const opened = read({ id: 1, kind: 'open', ...photograph(options) })
  if (opened.kind !== 'opened')
    throw new Error('Not opened')
  return { read, ...opened }
}

function carIn(options: Parameters<typeof photograph>[0] = {}) {
  const { read, marks, facing } = open(options)
  const reply = read({ id: 2, kind: 'read', marks, options: { length: 12, width: 4, facing } })
  if (reply.kind !== 'read')
    throw new Error('Not read')
  return { photo: reply.photo, facing, marks }
}

describe('finding the car in a photo', () => {
  it('puts the rings on the wheels and the box round the car, with no help', () => {
    const { wheels, frame } = open().marks
    for (const [wheel, x] of [[wheels[0], LEFT], [wheels[1], RIGHT]] as const) {
      expect(Math.hypot(wheel.x - x, wheel.y - WHEEL_Y)).toBeLessThan(4)
      expect(Math.abs(wheel.r - R)).toBeLessThan(3.5)
    }
    expect(Math.abs(frame.left - 46)).toBeLessThan(8)
    expect(Math.abs(frame.right - 178)).toBeLessThan(8)
    expect(Math.abs(frame.top - 48)).toBeLessThan(8)
  })

  it('sees which end is the front: the lower one', () => {
    expect(open().facing).toBe('left')
    expect(open({ flip: true }).facing).toBe('right')
  })

  it('still puts marks inside the picture when there is no car in it, for the player to move', () => {
    const { frame, wheels } = open({ car: false }).marks
    expect(frame.left).toBeGreaterThanOrEqual(0)
    expect(frame.right).toBeLessThan(WIDTH)
    expect(frame.right - frame.left).toBeGreaterThan(30)
    for (const { x, y } of wheels) {
      expect(x > 0 && x < WIDTH).toBe(true)
      expect(y > 0 && y < HEIGHT).toBe(true)
    }
  })
})

describe('reading the car on to squares', () => {
  /** The colour at a share of the way back from the front, and a band. */
  const at = (photo: ReturnType<typeof carIn>['photo'], band: number, share: number) => photo.bands[band]?.[Math.floor(share * photo.length)]?.colour ?? null

  it.each([['in good light', {}], ['the other way round', { flip: true }], ['in poor light', { dim: 0.62 }]])('gets the shape and the colours %s', (_name, options) => {
    const { photo } = carIn(options)
    // The bonnet is lower than the cabin, and nothing is made of the wall above it.
    const height = (z: number) => photo.bands.findLastIndex(row => row[z] !== null && row[z] !== undefined)
    expect(height(9)).toBeGreaterThan(height(1))
    expect(photo.bands.length).toBeLessThan(8)
    expect(at(photo, height(1), 0.1)).toMatch(/red/)
    expect(at(photo, height(9), 0.8)).toMatch(/red/)
    const used = new Set(photo.bands.flat().flatMap(cell => cell ? [cell.colour] : []))
    expect([...used].some(colour => /white|grey/.test(colour))).toBe(true)
    expect(used).toContain('clear_blue')
    // Not one square of the floor or the wall came along.
    expect([...used].some(colour => /sand|brown|blue|yellow/.test(colour) && colour !== 'clear_blue')).toBe(false)
  })

  it('puts the wheels where they are in the photo', () => {
    const { photo } = carIn()
    expect(photo.frontAxle).toBeLessThanOrEqual(3)
    expect(photo.rearAxle).toBeGreaterThanOrEqual(8)
  })

  it('is the same car every time it is read', () => {
    expect(carIn().photo).toEqual(carIn().photo)
  })
})

describe('marks', () => {
  const marks: Marks = { frame: { left: 0, right: 100, top: 0, bottom: 60 }, wheels: [{ x: 20, y: 50, r: 8 }, { x: 80, y: 44, r: 8 }] }

  it('measures along the line between the wheels, so a crooked photo still comes out straight', () => {
    const level = groundLine(marks)
    expect(level(20, 50).along).toBeCloseTo(0)
    expect(level(20, 50).up).toBeCloseTo(0)
    expect(level(80, 44).up).toBeCloseTo(0)
    expect(level(80, 44).along).toBeCloseTo(Math.hypot(60, 6))
  })

  it('grow and shrink with the picture', () => {
    expect(scaleMarks(scaleMarks(marks, 0.25), 4)).toEqual(marks)
  })
})

describe('paintFor', () => {
  /** sRGB to Lab is tested through the pictures above; these are Lab values of real paint in poor light. */
  it('knows a colour in shade from a darker colour', () => {
    expect(paintFor([53, 80, 67])).toBe('red')
    expect(paintFor([97, 0, 1])).toBe('white')
    expect(paintFor([12, 0, 0])).toBe('black')
  })
})
