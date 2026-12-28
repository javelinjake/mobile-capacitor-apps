import type { Stuff } from '@/world/art/mat/carve'
import { STUFF } from '@/world/art/mat/carve'
import { BRASS } from '@/world/art/mat/paints'
import { GEAR_SHADOW, IDLE } from '@/world/art/mat/skill-paints'
import { PLUM } from '@/world/art/paint'
import { TEETH } from './train'

/**
 * Gears, cut a pixel at a time as they go round: teeth on the outside, a rim with the light on its top left, holes that show
 * you it is turning, and a brass middle. They are painted straight into pixels, because five of them move at once.
 */

/** A picture as numbers, a colour to each: red, green and blue in one, and nothing where it is clear. */
export interface Sheet { width: number, height: number, pixels: Uint32Array }
export const newSheet = (width: number, height: number): Sheet => ({ width, height, pixels: new Uint32Array(width * height) })

/** The way a canvas keeps a colour: see-through first, and red last. */
function packed(colour: string, alpha = 255): number {
  const [red, green, blue] = [1, 3, 5].map(at => Number.parseInt(colour.slice(at, at + 2), 16)) as [number, number, number]
  return ((alpha << 24) | (blue << 16) | (green << 8) | red) >>> 0
}

const LINE = packed(PLUM)
const SHADOW = packed(GEAR_SHADOW, 72)
const HUB = [BRASS.lit, BRASS.face, BRASS.shade].map(colour => packed(colour)) as [number, number, number]

export type Paint = readonly [lit: number, face: number, shade: number, edge: number]
const paintOf = (stuff: Stuff) => stuff.map(colour => packed(colour)) as unknown as Paint

/** Yours are printed in red, and the two that were there already are steel. Whatever is not joined up is a shade darker all over. */
export const PAINTS = {
  mine: paintOf(STUFF.red),
  mineIdle: paintOf(IDLE.red),
  theirs: paintOf(STUFF.steel),
  theirsIdle: paintOf(IDLE.steel),
} as const

/** How far from the middle every pixel is and which way, worked out once for each size. */
interface Blank { half: number, far: Float32Array, way: Float32Array }
const blanks = new Map<number, Blank>()
function blankFor(radius: number): Blank {
  const known = blanks.get(radius)
  if (known)
    return known
  const half = Math.ceil(radius) + 2
  const across = half * 2 + 1
  const blank = { half, far: new Float32Array(across * across), way: new Float32Array(across * across) }
  for (let y = -half; y <= half; y++) {
    for (let x = -half; x <= half; x++) {
      const index = (y + half) * across + x + half
      blank.far[index] = Math.hypot(x, y)
      blank.way[index] = Math.atan2(y, x)
    }
  }
  blanks.set(radius, blank)
  return blank
}

const ROUND = Math.PI * 2
const isSolid = (pixel: number) => pixel >>> 24 === 255
/** Up and to the left, where the light is. */
const LIGHT = -Math.PI * 0.75

/**
 * One gear, with its middle at `x` and `y`, `unit` pixels to a square of size, turned `angle` round. `teeth` is for a small
 * picture of one, where as many as it really has would only be a blur.
 */
export function cut({ width, height, pixels }: Sheet, { x, y, size, unit, angle, paint, teeth = size * TEETH, isShadow = false }: {
  x: number
  y: number
  size: number
  unit: number
  angle: number
  paint: Paint
  teeth?: number
  isShadow?: boolean
}) {
  const radius = size * unit
  const tall = Math.max(1.2, unit * 0.17)
  const [tip, root] = [radius + tall, radius - tall - 0.4]
  const [middleX, middleY] = [Math.round(x), Math.round(y)]
  const { half, far, way } = blankFor(tip)
  const across = half * 2 + 1
  const rim = Math.max(1.6, unit * 0.2)
  const hub = Math.min(root * 0.42, 1.4 + unit * 0.16)
  const holes = size === 1 ? 1 : size === 2 ? 4 : 6
  const [holeAt, hole] = size === 1 ? [root * 0.66, Math.max(0.9, unit * 0.09)] : [(root - rim + hub) / 2, (root - rim - hub) * (size === 2 ? 0.34 : 0.3)]
  const [lit, face, shade, edge] = paint

  /** Nothing where there is no gear. */
  const toneAt = (index: number): number => {
    const from = far[index]!
    if (from > tip)
      return 0
    const direction = way[index]!
    if (from > root) {
      const along = (direction - angle) / ROUND * teeth
      const off = Math.abs(along - Math.round(along))
      // Narrower at the tip than at the root.
      if (off > 0.31 - 0.13 * (from - root) / (tip - root))
        return 0
    }
    if (isShadow)
      return SHADOW
    const light = Math.cos(direction - LIGHT)
    if (from > root - rim)
      return light > 0.4 ? lit : light < -0.45 ? shade : face
    if (from <= hub)
      return from > hub - 1.1 && light < 0 ? HUB[2] : light > 0.5 ? HUB[0] : HUB[1]
    if (from <= hub + 1)
      return LINE
    // Cut in a little from the rim, so the light catches the other side.
    if (from > root - rim - 1)
      return light > 0 ? edge : shade
    const turned = (direction - angle) / ROUND * holes
    const nearest = (turned - Math.round(turned)) * ROUND / holes
    const toHole = Math.sqrt(from * from + holeAt * holeAt - 2 * from * holeAt * Math.cos(nearest))
    if (toHole < hole)
      return edge
    return size > 1 && toHole < hole + 0.8 ? shade : face
  }

  for (let down = 0; down < across; down++) {
    const row = middleY - half + down
    if (row < 0 || row >= height)
      continue
    for (let along = 0; along < across; along++) {
      const column = middleX - half + along
      if (column < 0 || column >= width)
        continue
      const index = down * across + along
      const tone = toneAt(index)
      const at = row * width + column
      if (tone) {
        // A shadow only falls where there is nothing yet.
        if (!isShadow || !pixels[at])
          pixels[at] = tone
      }
      else if (!isShadow && !isSolid(pixels[at]!) && isBeside(down, along)) {
        pixels[at] = LINE
      }
    }
  }

  function isBeside(down: number, along: number): boolean {
    return (along > 0 && toneAt(down * across + along - 1) > 0) || (along < across - 1 && toneAt(down * across + along + 1) > 0)
      || (down > 0 && toneAt((down - 1) * across + along) > 0) || (down < across - 1 && toneAt((down + 1) * across + along) > 0)
  }
}
