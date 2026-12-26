import type { Light, RoomId, Save } from '@ld/little-fixing-core'
import type { Moment, Place, Sprite } from './places/types'
import { wearing } from './art/kit/months'
import { paintLight } from './art/light'
import { picture } from './art/paint'
import { poseOf } from './cracked'
import { dressOf, paintedFor } from './dress'
import { spritesFor } from './months'

/** One of the village’s places as a picture for a page: the same art as the village, with nobody walking about. */

const ORDER = { floor: 0, stands: 1, over: 2 }
const layerOf = ({ layer, isLit }: Sprite) => isLit ? 3 : ORDER[layer ?? 'stands']

/** A place as it is on the day of a save, whoever is going to paint it: its colours, its snow, and what the month has brought. */
export function onItsDay(id: RoomId, place: Place, save: Pick<Save, 'seed' | 'day'>): Place {
  const dress = dressOf(id, save)
  const { paint, paintLit, sprites } = place
  return {
    ...place,
    paint: () => wearing(dress, paint),
    ...paintLit && { paintLit: () => wearing(dress, paintLit) },
    sprites: spritesFor(id, sprites, dress).map((sprite): Sprite => {
      const { looks } = sprite
      return { ...sprite, looks: look => paintedFor(dress, id, sprite, () => typeof looks === 'function' ? looks(look) : looks[look]!()), now: sprite.now ?? (() => Object.keys(looks)[0]!) }
    }),
  }
}

/** Everything in a place that never moves is painted once. What comes back paints it as it is at one moment. */
export function setStill(place: Place, light: Light) {
  const { width, height, x, y } = place.picture
  const ground = place.paint()
  const lit = place.paintLit?.()
  const dark = picture(width, height, () => {})
  paintLight(dark, light, place.glows)
  const sprites = [...place.sprites].sort((a, b) => layerOf(a) - layerOf(b) || a.feet - b.feet)
  const painted = new Map<string, HTMLCanvasElement>()

  function look({ name, looks }: Sprite, wanted: string): HTMLCanvasElement {
    const key = `${name} ${wanted}`
    const canvas = painted.get(key) ?? (typeof looks === 'function' ? looks(wanted) : looks[wanted]!())
    painted.set(key, canvas)
    return canvas
  }

  return (brush: CanvasRenderingContext2D, moment: Moment) => {
    const put = (sprite: Sprite) => {
      const pose = poseOf(sprite, moment)
      if (!pose)
        return
      const canvas = look(sprite, pose.look)
      const { moved } = pose
      brush.globalAlpha = pose.alpha
      brush.drawImage(canvas, sprite.x - x + moved.x, Math.round(sprite.feet - y + moved.y - canvas.height))
      brush.globalAlpha = 1
    }
    brush.drawImage(ground, 0, 0)
    sprites.filter(({ isLit }) => !isLit).forEach(put)
    brush.globalCompositeOperation = 'multiply'
    brush.drawImage(dark, 0, 0)
    brush.globalCompositeOperation = 'source-over'
    if (lit) {
      brush.globalAlpha = moment.lamps
      brush.drawImage(lit, 0, 0)
      brush.globalAlpha = 1
    }
    sprites.filter(({ isLit }) => isLit).forEach(put)
  }
}
