import type { Axis, Lay, WayFacts } from '@ld/little-fixing-core'
import type { Model } from './models'
import { UP } from '@ld/little-fixing-core'

/**
 * A part as a stack of little cubes, and what each way of laying it does to them: which stick out over nothing, and where
 * the props go. Sums only, so the drawings can be checked against the rules with nothing drawn.
 */

export const AXES: readonly Axis[] = ['length', 'width', 'height']
export const PLASTIC = 1
export const PROP = 2

export type Three = readonly [length: number, width: number, height: number]

export interface Solid {
  /** Cubes along its length, its width and its height. */
  size: Three
  /** What each cube is: nothing, plastic or a prop. */
  cubes: Uint8Array
  /** Which of the three it gets pulled along, and which would want props. */
  pull: number
  props: number
}

/** Where a cube is kept. Nothing outside the part is there. */
export function cubeAt({ size: [length, width, height], cubes }: Pick<Solid, 'size' | 'cubes'>, [along, across, up]: Three): number {
  if (along < 0 || across < 0 || up < 0 || along >= length || across >= width || up >= height)
    return 0
  return cubes[along + length * (across + width * up)]!
}

/**
 * The same shape in squares half the size, with its corners taken off, so that a slope looks like one: a small square next
 * to two others that agree takes after them.
 */
export function smoothed(rows: readonly string[]): string[] {
  const at = (down: number, across: number) => rows[down]?.[across] ?? '.'
  return rows.flatMap((row, down) => [0, 1].map(half => [...row].map((own, across) => {
    const [beyond, behind] = half === 0 ? [at(down - 1, across), at(down + 1, across)] : [at(down + 1, across), at(down - 1, across)]
    const [left, right] = [at(down, across - 1), at(down, across + 1)]
    const corner = (beside: string, other: string) => beside === beyond && beside !== other && beyond !== behind ? beside : own
    return corner(left, right) + corner(right, left)
  }).join('')))
}

export function solidOf(model: Model, way: WayFacts): Solid {
  const [rows, deep] = [smoothed(model.rows), model.deep * 2]
  const [pull, props] = [AXES.indexOf(way.pull), AXES.indexOf(way.props)]
  const size = [deep, deep, deep]
  size[pull] = rows.length
  size[props] = rows[0]!.length
  const [length, width, height] = size as unknown as Three
  const cubes = new Uint8Array(length * width * height)
  everyCube(size as unknown as Three, (cube, index) => {
    if (rows[rows.length - 1 - cube[pull]!]![cube[props]!] === '#')
      cubes[index] = PLASTIC
  })
  return { size: size as unknown as Three, cubes, pull, props }
}

function everyCube([length, width, height]: Three, look: (cube: Three, index: number) => void) {
  for (let up = 0; up < height; up++) {
    for (let across = 0; across < width; across++) {
      for (let along = 0; along < length; along++)
        look([along, across, up], along + length * (across + width * up))
    }
  }
}

export const upOf = (lay: Lay): number => AXES.indexOf(UP[lay])

/** One cube along from another, in the three directions there are. */
function moved(cube: Three, axis: number, by: number): Three {
  const next = [...cube]
  next[axis]! += by
  return next as unknown as Three
}

/** How far out a printer can lean from one layer to the next. */
const LEANS = [-2, -1, 0, 1, 2] as const

/**
 * Whether there is plastic under a cube to print it on, or near enough beside what is under it. A printer can lean out a
 * little, and it can get across a small gap. It cannot start in the air.
 */
function isHeldUp(solid: Solid, cube: Three, up: number): boolean {
  if (cube[up] === 0)
    return true
  const [one, other] = [0, 1, 2].filter(axis => axis !== up) as [number, number]
  const under = moved(cube, up, -1)
  return LEANS.some(by => LEANS.some(aside => cubeAt(solid, moved(moved(under, one, by), other, aside)) === PLASTIC))
}

/** How many of its cubes would be printed on nothing at all, laid that way. */
export function hanging(solid: Solid, lay: Lay): number {
  let count = 0
  everyCube(solid.size, (cube, index) => {
    if (solid.cubes[index] === PLASTIC && !isHeldUp(solid, cube, upOf(lay)))
      count++
  })
  return count
}

/** The middle of the end that gets pulled, along the way that would want props. */
export function tipOf({ size, cubes, pull, props }: Solid): number {
  let [sum, count] = [0, 0]
  everyCube(size, (cube, index) => {
    if (cube[pull] === size[pull]! - 1 && cubes[index] === PLASTIC) {
      sum += cube[props]! + 0.5
      count++
    }
  })
  return count > 0 ? sum / count : size[props]! / 2
}

/** Cubes from one prop to the next. */
const POSTS = 4

/** The same part with a prop under everything that hangs, down to the bed. */
export function propped(solid: Solid, lay: Lay): Solid {
  const up = upOf(lay)
  const cubes = Uint8Array.from(solid.cubes)
  const [one, other] = [0, 1, 2].filter(axis => axis !== up) as [number, number]
  const [length, width] = solid.size
  everyCube(solid.size, (cube, index) => {
    // Far enough apart to see between them.
    const isPost = cube[one]! % POSTS === 1 && cube[other]! % POSTS === 1
    if (!isPost || solid.cubes[index] !== PLASTIC || isHeldUp(solid, cube, up))
      return
    for (let under = moved(cube, up, -1); under[up]! >= 0 && cubeAt(solid, under) === 0; under = moved(under, up, -1))
      cubes[under[0] + length * (under[1] + width * under[2])] = PROP
  })
  return { ...solid, cubes }
}
