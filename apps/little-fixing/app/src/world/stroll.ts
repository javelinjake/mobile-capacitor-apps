import type { Light, RoomId, Save } from '@ld/little-fixing-core'
import type { Glow } from './art/light'
import type { Brush } from './art/paint'
import type { Moment, Sprite } from './places/types'
import { paintLight } from './art/light'
import { picture } from './art/paint'
import { poseOf } from './cracked'
import { places } from './places'
import { onItsDay } from './still'

/**
 * One of the village’s places after dark, through a window smaller than it is, with people walking about in it who are carrying
 * their own light. It is the real place on the real day, so whatever you have mended is mended.
 */

/** Somebody or something that moves, where its feet are in the map’s own pixels. */
export interface Stroller {
  canvas: HTMLCanvasElement
  /** Its middle, and the ground under it. */
  x: number
  feet: number
}

export interface Seen {
  /** The map’s pixel in the middle of the window. */
  at: { x: number, y: number }
  strollers: readonly Stroller[]
  /** Pools of light on the ground, in the map’s own pixels. */
  glows: readonly Glow[]
  seconds: number
  isCalm: boolean
}

const LAYERS = { floor: 0, stands: 1, over: 2 }
const layerOf = ({ layer }: Sprite) => LAYERS[layer ?? 'stands']

/** Sets one up. What comes back paints it, and gives back where the window’s top left came to, for whatever shines on top. */
export function createStroll(id: RoomId, save: Save, light: Light) {
  const place = onItsDay(id, places[id], save)
  const ground = place.paint()
  const lit = place.paintLit?.()
  const { x: left, y: top, width, height } = place.picture
  const sprites = [...place.sprites].sort((one, other) => layerOf(one) - layerOf(other) || one.feet - other.feet)
  const [still, shining] = [sprites.filter(({ isLit }) => !isLit), sprites.filter(({ isLit }) => isLit)]
  const lamps = place.glows.filter(({ when }) => !when || when(save))
  const painted = new Map<string, HTMLCanvasElement>()
  let dark: HTMLCanvasElement | null = null

  function look({ name, looks }: Sprite, wanted: string): HTMLCanvasElement {
    const key = `${name} ${wanted}`
    const canvas = painted.get(key) ?? (typeof looks === 'function' ? looks(wanted) : looks[wanted]!())
    painted.set(key, canvas)
    return canvas
  }

  return (brush: Brush, size: { width: number, height: number }, { at, strollers, glows, seconds, isCalm }: Seen) => {
    // As much of the place as fits, and never past its edge.
    const from = {
      x: Math.round(Math.min(left + width - size.width, Math.max(left, at.x - size.width / 2))),
      y: Math.round(Math.min(top + height - size.height, Math.max(top, at.y - size.height / 2))),
    }
    const moment: Moment = { save, now: seconds, isCalm, lamps: light.lamps, you: { x: Math.floor(at.x / 16), y: Math.floor(at.y / 16) } }

    function put(canvas: HTMLCanvasElement, x: number, y: number) {
      if (x < size.width && y < size.height && x + canvas.width > 0 && y + canvas.height > 0)
        brush.drawImage(canvas, x, y)
    }
    function putSprite(sprite: Sprite) {
      const pose = poseOf(sprite, moment)
      if (!pose)
        return
      const canvas = look(sprite, pose.look)
      brush.globalAlpha = pose.alpha
      put(canvas, Math.round(sprite.x + pose.moved.x - from.x), Math.round(sprite.feet + pose.moved.y - from.y - canvas.height))
      brush.globalAlpha = 1
    }

    brush.drawImage(ground, left - from.x, top - from.y)
    const waiting = [...strollers].sort((one, other) => one.feet - other.feet)
    for (const sprite of still) {
      while (waiting.length > 0 && (layerOf(sprite) > LAYERS.stands || (layerOf(sprite) === LAYERS.stands && waiting[0]!.feet < sprite.feet)))
        putStroller(waiting.shift()!)
      putSprite(sprite)
    }
    waiting.forEach(putStroller)
    function putStroller({ canvas, x, feet }: Stroller) {
      put(canvas, Math.round(x - canvas.width / 2 - from.x), Math.round(feet - canvas.height - from.y))
    }

    if (dark?.width !== size.width || dark.height !== size.height)
      dark = picture(size.width, size.height, () => {})
    paintLight(dark, light, [
      ...lamps.map(({ x, y, reach }) => ({ x: x + left - from.x, y: y + top - from.y, reach })),
      ...glows.map(({ x, y, reach }) => ({ x: Math.round(x - from.x), y: Math.round(y - from.y), reach })),
    ])
    brush.globalCompositeOperation = 'multiply'
    brush.drawImage(dark, 0, 0)
    brush.globalCompositeOperation = 'source-over'
    if (lit) {
      brush.globalAlpha = light.lamps
      brush.drawImage(lit, left - from.x, top - from.y)
      brush.globalAlpha = 1
    }
    shining.forEach(putSprite)
    return from
  }
}

/** A way across a map, corner to corner, in its own pixels. */
export type Path = readonly (readonly [x: number, y: number])[]

export type Heading = 'down' | 'up' | 'left' | 'right'

export function longAs(path: Path): number {
  return path.slice(1).reduce((sum, [x, y], index) => sum + Math.hypot(x - path[index]![0], y - path[index]![1]), 0)
}

/** Where you are this far along it, and which way you are facing. Before the start is back the way it came from, and past the end is the end. */
export function alongPath(path: Path, far: number): { x: number, y: number, heading: Heading } {
  let left = far
  for (let index = 1; index < path.length; index++) {
    const [[fromX, fromY], [toX, toY]] = [path[index - 1]!, path[index]!]
    const long = Math.hypot(toX - fromX, toY - fromY)
    if (left <= long || index === path.length - 1) {
      const part = Math.min(1, left / long)
      const heading = Math.abs(toX - fromX) >= Math.abs(toY - fromY) ? toX > fromX ? 'right' : 'left' : toY > fromY ? 'down' : 'up'
      return { x: fromX + (toX - fromX) * part, y: fromY + (toY - fromY) * part, heading }
    }
    left -= long
  }
  throw new Error('A path has at least two ends.')
}
