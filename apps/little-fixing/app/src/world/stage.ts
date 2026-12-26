import type { Light, RoomId, Save, Tile } from '@ld/little-fixing-core'
import type { Dress } from './art/kit/months'
import type { Moment, Place } from './places/types'
import { rooms } from '@ld/little-fixing-core'
import * as Phaser from 'phaser'
import { gustAt, leaningOf, leant } from './air/lean'
import { MAY, wearing } from './art/kit/months'
import { paintLight } from './art/light'
import { picture } from './art/paint'
import { RAIL_UP } from './art/printer'
import { drooping, MARK, paintMark } from './art/showing'
import { onto, poseOf, seenBy, wearOf } from './cracked'
import { paintedFor } from './dress'
import { spritesFor } from './months'
import { places } from './places'

type Image = Phaser.GameObjects.Image

/** Drawn over the village, in this order. Everything lower is drawn by where its feet are. */
export const OVER = { roof: 5000, light: 9000, lit: 9050, dust: 9100, bubble: 9200, fade: 9900 }
const LAYERS = { floor: 0.5, over: OVER.roof }

/** The widest thing that shakes or droops all over. On a boat or a tram only the part that you mended does, or is marked. */
const SMALL = 40
/** How much of something wide droops, round where the part went in. */
const DROOPS_WIDE = 26
const TILE = 16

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
    const image = put('__DEFAULT', depth).setOrigin(0.5, 1).setVisible(false)
    return { sprite, leaning: leaningOf(id, sprite, dress), image, mark: sprite.part ? put('__DEFAULT', depth + 0.05).setOrigin(0.5, 0.5).setVisible(false) : null }
  })
  type Standing = typeof sprites[number]
  const seats = Object.entries(place.seats ?? {}).map(([spot, height]) => ({ ...rooms[id].spots[spot]!.at, height }))
  let now: Save | null = null
  let drawn = ''

  /** Painted the first time it is wanted. On a windy day there is one for every way it leans. */
  function look({ sprite, leaning }: Standing, wanted: string, moment: Moment): string {
    const { name, sheet = name, looks } = sprite
    const over = leaning ? gustAt(moment, sprite.x) : 0
    const drawing = `${sheet}/${wanted}${over > 0 ? `/${over}` : ''}`
    if (!scene.textures.exists(`${id}/${drawing}`)) {
      const upright = paintedFor(dress, id, sprite, () => typeof looks === 'function' ? looks(wanted) : looks[wanted]!())
      paint(drawing, leaning ? leant(upright, over, leaning) : upright)
    }
    return `${id}/${drawing}`
  }

  /** Where the part is in the room: the middle of the thing you walk up to, when there is one here. */
  function spotOf(part: string): { x: number, y: number } | null {
    const at = rooms[id].things.find(({ use }) => use.kind === 'part' && use.part === part)?.at
    if (!at)
      return null
    const middle = (all: number[]) => (Math.min(...all) + Math.max(...all) + 1) / 2 * TILE
    return { x: middle(at.map(tile => tile.x)), y: middle(at.map(tile => tile.y)) }
  }

  /** The same picture with its head hanging, in the colours of the month and leaning in the same wind. */
  function hanging(thing: Standing, wanted: string, moment: Moment): string {
    const plain = look(thing, wanted, moment)
    const key = `${plain}~droops`
    if (!scene.textures.exists(key)) {
      const canvas = (scene.textures.get(plain) as Phaser.Textures.CanvasTexture).canvas
      const isSmall = canvas.width <= SMALL
      const spot = isSmall ? null : spotOf(thing.sprite.part!)
      paint(key.slice(id.length + 1), drooping(canvas, {
        middle: Math.min(canvas.width, Math.max(0, spot ? spot.x - thing.sprite.x : canvas.width / 2)),
        wide: isSmall ? canvas.width * 1.3 : DROOPS_WIDE,
      }))
    }
    return key
  }

  function marked(showing: Parameters<typeof paintMark>[0], how: Parameters<typeof paintMark>[1]): string {
    const key = `${id}/mark/${showing}/${how}`
    if (!scene.textures.exists(key))
      paint(`mark/${showing}/${how}`, paintMark(showing, how))
    return key
  }

  return {
    id,
    dress,
    place,

    draw(moment: Moment, fitted: { part: string | null, since: number }) {
      const hasMark = new Set<string>()
      for (const thing of sprites) {
        const { sprite, image, mark } = thing
        const pose = poseOf(sprite, moment)
        image.setVisible(pose !== null)
        mark?.setVisible(false)
        if (!pose)
          continue
        const wear = wearOf(sprite.part, moment)
        image.setTexture((wear?.showing === 'droops' ? hanging : look)(thing, pose.look, moment))
          .setPosition(sprite.x + image.width / 2 + pose.moved.x, sprite.feet + pose.moved.y)
          .setAlpha(pose.alpha)
        // One mark for a part, though there may be several pictures of it.
        if (wear && wear.showing !== 'droops' && !hasMark.has(sprite.part!)) {
          hasMark.add(sprite.part!)
          if (image.width <= SMALL)
            image.x += wear.shakes
          const spot = image.width > SMALL || image.height > SMALL ? spotOf(sprite.part!) : null
          const { x, y, width, height } = image
          const at = sprite.mark ?? (spot ? onto(spot, { left: x - width / 2, right: x + width / 2, top: y - height, bottom: y }) : { x, y: y - height / 2 })
          mark!.setTexture(marked(wear.showing, wear.look))
            .setPosition(Math.round(at.x) + MARK.width % 2 / 2 + wear.shakes, Math.round(at.y) + MARK.height % 2 / 2)
            .setAlpha(pose.alpha)
            .setVisible(true)
        }
        const isGoingIn = sprite.part !== undefined && sprite.part === fitted.part && !moment.isCalm && fitted.since < SQUASH
        image.setScale(...(!isGoingIn ? [1, 1] : fitted.since < SQUASH / 2 ? [1.3, 0.8] : [0.85, 1.1]) as [number, number])
      }
      now = moment.save
    },

    /** How much higher somebody on this tile is drawn, in art pixels: 0 anywhere but a seat. */
    seatAt({ x, y }: Tile): number {
      const height = seats.find(seat => seat.x === x && seat.y === y)?.height ?? 0
      return typeof height === 'number' ? height : now ? height(now) : 0
    },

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

    /** Where the bottom of a print is on the bed it was made on, or on the shelf. */
    bedOf(name: string): { x: number, y: number } | null {
      const found = sprites.find(({ sprite }) => sprite.name === name)
      if (!found?.image.visible)
        return null
      const { x, y, width } = found.image
      switch (name) {
        case 'bench': return { x: x - 2, y: y - 29 }
        case 'shelf': return { x: x - 7, y: y - 19 }
        default: return { x, y: y - (width > SMALL ? RAIL_UP.large : RAIL_UP.small) }
      }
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
