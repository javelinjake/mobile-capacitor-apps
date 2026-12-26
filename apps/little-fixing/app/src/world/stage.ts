import type { Light, RoomId, Save, Tile } from '@ld/little-fixing-core'
import type { Moment, Place, Sprite } from './places/types'
import { rooms } from '@ld/little-fixing-core'
import * as Phaser from 'phaser'
import { paintLight } from './art/light'
import { picture } from './art/paint'
import { RAIL_UP } from './art/printer'
import { drooping, MARK, paintMark } from './art/showing'
import { poseOf, seenBy, wearOf } from './cracked'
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

/** Everything in one place. Its pictures are painted as you walk in and let go of as you leave, so the phone holds one at a time. */
export function setStage(scene: Phaser.Scene, id: RoomId) {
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

  put(paint('ground', place.paint()), 0)
  const dark = put(paint('light', picture(width, height, () => {})), OVER.light).setBlendMode(Phaser.BlendModes.MULTIPLY)
  const lit = place.paintLit ? put(paint('lit', place.paintLit()), OVER.lit) : null
  const sprites = place.sprites.map((sprite) => {
    const depth = sprite.isLit ? OVER.lit + 1 : sprite.layer ? LAYERS[sprite.layer] : sprite.feet
    const image = put('__DEFAULT', depth).setOrigin(0.5, 1).setVisible(false)
    return { sprite, image, mark: sprite.part ? put('__DEFAULT', depth + 0.05).setOrigin(0.5, 0.5).setVisible(false) : null }
  })
  const seats = Object.entries(place.seats ?? {}).map(([spot, height]) => ({ ...rooms[id].spots[spot]!.at, height }))
  let drawn = ''

  function look({ name, sheet = name, looks }: Sprite, wanted: string): string {
    const key = `${id}/${sheet}/${wanted}`
    if (!scene.textures.exists(key))
      paint(`${sheet}/${wanted}`, typeof looks === 'function' ? looks(wanted) : looks[wanted]!())
    return key
  }

  /** Where the part is in the room: the middle of the thing you walk up to, when there is one here. */
  function spotOf(part: string): { x: number, y: number } | null {
    const at = rooms[id].things.find(({ use }) => use.kind === 'part' && use.part === part)?.at
    if (!at)
      return null
    const middle = (all: number[]) => (Math.min(...all) + Math.max(...all) + 1) / 2 * TILE
    return { x: middle(at.map(tile => tile.x)), y: middle(at.map(tile => tile.y)) }
  }

  /** The same picture with its head hanging. */
  function hanging(sprite: Sprite, wanted: string): string {
    const plain = look(sprite, wanted)
    const key = `${plain}~droops`
    if (!scene.textures.exists(key)) {
      const canvas = (scene.textures.get(plain) as Phaser.Textures.CanvasTexture).canvas
      const isSmall = canvas.width <= SMALL
      const spot = isSmall ? null : spotOf(sprite.part!)
      paint(`${sprite.sheet ?? sprite.name}/${wanted}~droops`, drooping(canvas, {
        middle: Math.min(canvas.width, Math.max(0, spot ? spot.x - sprite.x : canvas.width / 2)),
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
    place,

    draw(moment: Moment, fitted: { part: string | null, since: number }) {
      const hasMark = new Set<string>()
      for (const { sprite, image, mark } of sprites) {
        const pose = poseOf(sprite, moment)
        image.setVisible(pose !== null)
        mark?.setVisible(false)
        if (!pose)
          continue
        const wear = wearOf(sprite.part, moment)
        image.setTexture((wear?.showing === 'droops' ? hanging : look)(sprite, pose.look))
          .setPosition(sprite.x + image.width / 2 + pose.moved.x, sprite.feet + pose.moved.y)
          .setAlpha(pose.alpha)
        // One mark for a part, though there may be several pictures of it.
        if (wear && wear.showing !== 'droops' && !hasMark.has(sprite.part!)) {
          hasMark.add(sprite.part!)
          if (image.width <= SMALL)
            image.x += wear.shakes
          const spot = image.width > SMALL || image.height > SMALL ? spotOf(sprite.part!) : null
          const at = spot ?? { x: image.x, y: image.y - image.height / 2 }
          mark!.setTexture(marked(wear.showing, wear.look))
            .setPosition(Math.round(at.x) + MARK.width % 2 / 2 + wear.shakes, Math.round(at.y) + MARK.height % 2 / 2)
            .setAlpha(pose.alpha)
            .setVisible(true)
        }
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
