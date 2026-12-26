import type { Stuff } from '../mat/carve'
import type { Brush } from '../paint'
import { box, picture, PLUM } from '../paint'

/**
 * How everything on this page is drawn: an outline, what it is made of, and whatever is on it. The plum line round the edge,
 * the light on its top left and the shade on its bottom right all come from the outline, so sixty odd bits of twelve
 * different things look as though one person made them.
 */

/** Whether there is any of it at this place, which is the middle of a pixel. */
export type Outline = (x: number, y: number, width: number, height: number) => boolean
/** What is on it. Nothing painted here goes over the edge. */
export type Marks = (brush: Brush, width: number, height: number) => void
/** A picture of a bit, at whatever size it is wanted. */
export type Draw = (width: number, height: number) => HTMLCanvasElement

/** How many pixels in from the edge the light goes, and the shade. */
interface Bevel { light?: number, dark?: number }

export function solid(outline: Outline, [lit, face, shade, edge]: Stuff, marks?: Marks, { light = 1, dark = 2 }: Bevel = {}): Draw {
  return (width, height) => picture(width, height, (brush) => {
    const isIn = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height && outline(x + 0.5, y + 0.5, width, height)
    const rims: [number, number][] = []
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (!isIn(x, y))
          continue
        if (!isIn(x - 1, y) || !isIn(x + 1, y) || !isIn(x, y - 1) || !isIn(x, y + 1)) {
          box(brush, PLUM, x, y, 1, 1)
          rims.push([x, y])
        }
        else if (!isIn(x + dark, y + dark) || !isIn(x, y + dark)) {
          box(brush, isIn(x + 1 + 1, y + 1 + 1) ? shade : edge, x, y, 1, 1)
        }
        else {
          box(brush, isIn(x, y - 1 - light) && isIn(x - 1 - light, y) ? face : lit, x, y, 1, 1)
        }
      }
    }
    if (!marks)
      return
    brush.globalCompositeOperation = 'source-atop'
    marks(brush, width, height)
    for (const [x, y] of rims)
      box(brush, PLUM, x, y, 1, 1)
    brush.globalCompositeOperation = 'source-over'
  })
}

/** Several, one on top of another, each the size of all of it. */
export const stacked = (...draws: Draw[]): Draw => (width, height) => picture(width, height, brush => draws.forEach(draw => brush.drawImage(draw(width, height), 0, 0)))

/** A box with its corners rounded off by this much. */
export function rounded(corner = 3): Outline {
  return (x, y, width, height) => {
    const across = Math.max(corner - x, x - (width - corner), 0)
    const down = Math.max(corner - y, y - (height - corner), 0)
    return across * across + down * down <= corner * corner
  }
}

export const oval: Outline = (x, y, width, height) => ((x / width) * 2 - 1) ** 2 + ((y / height) * 2 - 1) ** 2 <= 1

/** An outline that only fills part of its box, by how far along and down it starts and ends, from 0 to 1. */
export function part(outline: Outline, left: number, top: number, right: number, bottom: number): Outline {
  return (x, y, width, height) => {
    const [across, down, wide, high] = [x - left * width, y - top * height, (right - left) * width, (bottom - top) * height]
    return across >= 0 && down >= 0 && across < wide && down < high && outline(across, down, wide, high)
  }
}

export const either = (...outlines: Outline[]): Outline => (...place) => outlines.some(outline => outline(...place))
export const without = (outline: Outline, ...holes: Outline[]): Outline => (...place) => outline(...place) && !holes.some(hole => hole(...place))

/** Teeth all round, and a hole through the middle. */
export function toothed(teeth: number, bore = 0.18, deep = 0.18): Outline {
  return (x, y, width, height) => {
    const [across, down] = [(x / width) * 2 - 1, (y / height) * 2 - 1]
    const out = Math.hypot(across, down)
    const turn = Math.atan2(down, across) / (Math.PI * 2) * teeth
    const isTooth = turn - Math.floor(turn) < 0.5
    return out <= (isTooth ? 1 : 1 - deep) && out >= bore
  }
}

/** Corners, by how far along and down each one is, from 0 to 1. */
export type Corner = readonly [across: number, down: number]
export function corners(...points: Corner[]): Outline {
  return (x, y, width, height) => {
    const [across, down] = [x / width, y / height]
    let isIn = false
    points.forEach(([x1, y1], index) => {
      const [x2, y2] = points[(index + 1) % points.length]!
      if ((y1 > down) !== (y2 > down) && across < (x2 - x1) * (down - y1) / (y2 - y1) + x1)
        isIn = !isIn
    })
    return isIn
  }
}

/** A smooth way through some points, as a lot of short steps. */
function steps(points: readonly Corner[]): Corner[] {
  const at = (index: number) => points[Math.max(0, Math.min(points.length - 1, index))]!
  return points.slice(0, -1).flatMap((_, index) => Array.from({ length: 14 }, (_step, step): Corner => {
    const along = step / 14
    const [before, from, to, after] = [at(index - 1), at(index), at(index + 1), at(index + 2)]
    const bend = (axis: 0 | 1) => 0.5 * (2 * from[axis] + (to[axis] - before[axis]) * along
      + (2 * before[axis] - 5 * from[axis] + 4 * to[axis] - after[axis]) * along ** 2
      + (3 * from[axis] - before[axis] - 3 * to[axis] + after[axis]) * along ** 3)
    return [bend(0), bend(1)]
  })).concat([points.at(-1)!])
}

/** A cable, a wire or a spring: something this many pixels thick that goes through all of these. */
export function along(thick: number, ...points: Corner[]): Outline {
  const way = steps(points)
  return (x, y, width, height) => {
    const reach = (thick / 2) ** 2
    const inset = thick / 2
    return way.some(([across, down]) => (x - inset - across * (width - thick)) ** 2 + (y - inset - down * (height - thick)) ** 2 <= reach)
  }
}
