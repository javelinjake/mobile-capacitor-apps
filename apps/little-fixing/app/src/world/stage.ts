import type { Light, RoomId, Save, Tile } from '@ld/little-fixing-core'
import type { Dress } from './art/kit/months'
import type { Moment, Place } from './places/types'
import { rooms } from '@ld/little-fixing-core'
import * as Phaser from 'phaser'
import { gustAt, leaningOf, leant } from './air/lean'
import { MAY, wearing } from './art/kit/months'
import { paintLight } from './art/light'
import { picture } from './art/paint'
import { poseOf, seenBy } from './cracked'
import { paintedFor } from './dress'
import { spritesFor } from './months'
import { places } from './places'

type Image = Phaser.GameObjects.Image

/** Drawn over the village, in this order. Everything lower is drawn by where its feet are. */
export const OVER = { roof: 5000, light: 9000, lit: 9050, dust: 9100, bubble: 9200, fade: 9900 }
const LAYERS = { floor: 0.5, over: OVER.roof }

/** Seconds a part squashes for as it goes in, and out again. */
const SQUASH = 0.18

/**
 * Everything in one place, as it looks in one month and one kind of weather. Its pictures are painted as you walk in and let
 * go of as you leave, so the phone holds one place, in one month, at a time.
 */
export function setStage(scene: Phaser.Scene, id: RoomId, dress: Dress = MAY) {
  const place: Place = places[id]
  const { x, y, width, height } = place.picture
  const made: string[] = []

  function paint(name: string, canvas: HTMLCanvasElement): string {
    const key = `${id}/${name}`
    scene.textures.addCanvas(key, canvas)
    made.push(key)
    return key
  }

  const images: Image[] = []
  function put(key: string, depth: number): Image {
    const image = scene.add.image(x, y, key).setOrigin(0, 0).setDepth(depth)
    images.push(image)
    return image
  }

  put(paint('ground', wearing(dress, place.paint)), 0)
  const dark = put(paint('light', picture(width, height, () => {})), OVER.light).setBlendMode(Phaser.BlendModes.MULTIPLY)
  const lit = place.paintLit ? put(paint('lit', wearing(dress, place.paintLit)), OVER.lit) : null
  const sprites = spritesFor(id, place.sprites, dress).map((sprite) => {
    const depth = sprite.isLit ? OVER.lit + 1 : sprite.layer ? LAYERS[sprite.layer] : sprite.feet
    return { sprite, leaning: leaningOf(id, sprite, dress), image: put('__DEFAULT', depth).setOrigin(0.5, 1).setVisible(false) }
  })
  const seats = Object.entries(place.seats ?? {}).map(([spot, height]) => ({ ...rooms[id].spots[spot]!.at, height }))
  let drawn = ''

  /** Painted the first time it is wanted. On a windy day there is one for every way it leans. */
  function look({ sprite, leaning }: typeof sprites[number], wanted: string, moment: Moment): string {
    const { name, sheet = name, looks } = sprite
    const over = leaning ? gustAt(moment, sprite.x) : 0
    const drawing = `${sheet}/${wanted}${over > 0 ? `/${over}` : ''}`
    if (!scene.textures.exists(`${id}/${drawing}`)) {
      const upright = paintedFor(dress, id, sprite, () => typeof looks === 'function' ? looks(wanted) : looks[wanted]!())
      paint(drawing, leaning ? leant(upright, over, leaning) : upright)
    }
    return `${id}/${drawing}`
  }

  return {
    id,
    dress,
    place,

    draw(moment: Moment, fitted: { part: string | null, since: number }) {
      for (const thing of sprites) {
        const { sprite, image } = thing
        const pose = poseOf(sprite, moment)
        image.setVisible(pose !== null)
        if (!pose)
          continue
        image.setTexture(look(thing, pose.look, moment))
          .setPosition(sprite.x + image.width / 2 + pose.moved.x, sprite.feet + pose.moved.y)
          .setAlpha(pose.alpha)
        const isGoingIn = sprite.part !== undefined && sprite.part === fitted.part && !moment.isCalm && fitted.since < SQUASH
        image.setScale(...(!isGoingIn ? [1, 1] : fitted.since < SQUASH / 2 ? [1.3, 0.8] : [0.85, 1.1]) as [number, number])
      }
    },

    /** How much higher somebody on this tile is drawn, in art pixels: 0 anywhere but a seat. */
    seatAt: ({ x, y }: Tile): number => seats.find(seat => seat.x === x && seat.y === y)?.height ?? 0,

    /** Painted again only when the light has changed: twice a second while one light turns into the next. */
    light(light: Light, save: Save) {
      const glows = place.glows.filter(({ when, breaksWith }) => !when || when(seenBy(breaksWith, save)))
      // Which ones, and not only how many: one lamp can go out as another comes on.
      const wanted = `${light.colour.join()} ${light.lamps} ${glows.map(glow => place.glows.indexOf(glow)).join()}`
      lit?.setVisible(light.lamps > 0).setAlpha(light.lamps)
      dark.setVisible(light.lamps > 0 || light.colour.some(part => part < 255))
      if (wanted === drawn)
        return
      drawn = wanted
      const texture = scene.textures.get(`${id}/light`) as Phaser.Textures.CanvasTexture
      paintLight(texture.canvas, light, glows)
      texture.refresh()
    },

    /** The middle of the picture of a part, to blow dust round. */
    middleOf(part: string): { x: number, y: number } | null {
      const found = sprites.find(({ sprite }) => sprite.part === part)
      return found ? { x: found.image.x, y: found.image.y - found.image.height / 2 } : null
    },

    strike() {
      for (const image of images)
        image.destroy()
      for (const key of made)
        scene.textures.remove(key)
    },
  }
}

export type Stage = ReturnType<typeof setStage>
