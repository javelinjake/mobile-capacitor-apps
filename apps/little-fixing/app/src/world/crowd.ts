import type { Direction, Tile, Who } from '@ld/little-fixing-core'
import type * as Phaser from 'phaser'
import type { Look, Person, Step } from './art/people'
import type { Actor } from '@/game/cast'
import { TILE } from '@ld/little-fixing-core'
import { paintBubble, paintShadow, paintWant } from './art/bits'
import { paintPerson, paintPlayer } from './art/people'
import { OVER } from './stage'

type Image = Phaser.GameObjects.Image

interface Figure { body: Image, shadow: Image, want: Image }

/** Where somebody’s feet are. What they are in front of and behind goes by `depth`, for anybody who is not on the ground. */
export type Feet = Tile & { depth?: number }

/** You, and whoever is in the room. A person is painted the first time they are seen, and kept: there are never many. */
export function createCrowd(scene: Phaser.Scene) {
  const figures = new Map<Who | 'you', Figure>()
  /** Steady lights, or a phone that asks for less motion. `draw` hears it every frame, and then nobody blinks: you neither. */
  let isStill = false
  scene.textures.addCanvas('shadow', paintShadow())
  scene.textures.addCanvas('want', paintWant())
  scene.textures.addCanvas('bubble', paintBubble())

  function dress(name: string, person: Person) {
    for (const [look, steps] of Object.entries(person)) {
      for (const [step, canvas] of Object.entries(steps))
        scene.textures.addCanvas(`${name}-${look}-${step}`, canvas)
    }
  }

  function figure(name: Who | 'you'): Figure {
    const known = figures.get(name)
    if (known)
      return known
    dress(name, name === 'you' ? paintPlayer() : paintPerson(name))
    const made = {
      body: scene.add.image(0, 0, `${name}-down-stand`).setOrigin(0.5, 1),
      shadow: scene.add.image(0, 0, 'shadow').setOrigin(0.5, 1),
      want: scene.add.image(0, 0, 'want').setOrigin(0.5, 1).setDepth(OVER.bubble).setVisible(false),
    }
    figures.set(name, made)
    return made
  }

  /** `up` is how high they are sitting. What they are in front of and behind goes by their feet all the same. */
  function stand(name: Who | 'you', look: Look, step: Step, feet: Feet, stretch: number, up = 0): Figure {
    const { body, shadow, want } = figure(name)
    const { depth = feet.y } = feet
    body.setVisible(true).setTexture(`${name}-${look}-${isStill && step === 'blink' ? 'stand' : step}`).setPosition(feet.x, feet.y - up).setDepth(depth + (name === 'you' ? 0.5 : 0.4))
    shadow.setVisible(true).setPosition(feet.x, feet.y - up + 1 + Math.round(stretch - 1)).setScale(1, stretch).setDepth(depth + 0.25)
    want.setVisible(false)
    return { body, shadow, want }
  }

  return {
    stand,
    /** `wants` is whoever has something to tell you, which waits until they are back on the ground. `faces` is where somebody looks, if not where they were looking. */
    draw(actors: readonly Actor[], { now, stretch, isCalm, wants, faces, seatAt, afloat }: {
      now: number
      stretch: number
      isCalm: boolean
      wants: readonly Who[]
      faces: (actor: Actor) => Direction | null
      /** How much higher somebody on a tile is drawn. */
      seatAt: (tile: Tile) => number
      /** Where somebody's feet are while they are on the water, or up in the air, and not on the tile they count as being on. */
      afloat?: (who: Who) => Feet | null
    }) {
      isStill = isCalm
      const here = new Set(actors.map(({ who }) => who as string))
      for (const [name, { body, shadow, want }] of figures) {
        if (name !== 'you' && !here.has(name))
          [body, shadow, want].forEach(image => image.setVisible(false))
      }
      actors.forEach((actor, index) => {
        const isWalking = actor.along < 1
        const step = stepOf(isWalking, actor.along, actor.steps) ?? (isBlinking(now, index * 1.7 + 1.7) ? 'blink' : 'stand')
        const feet: Feet = afloat?.(actor.who) ?? feetOn(between(actor))
        // Up on to a seat, or down off it, a bit at a time.
        const up = Math.round(seatAt(actor.from) + (seatAt(actor.at) - seatAt(actor.from)) * actor.along)
        const { want } = stand(actor.who, isWalking ? actor.facing : faces(actor) ?? actor.facing, step, feet, stretch, up)
        want.setVisible(wants.includes(actor.who) && feet.depth === undefined).setPosition(feet.x, feet.y - up - 30 + (isCalm ? 0 : Math.round(Math.sin(now * 3 + index))))
      })
    },
  }
}

export type Crowd = ReturnType<typeof createCrowd>

/** Where somebody is on their way from one tile to the next. */
function between({ from, at, along }: Actor): Tile {
  return { x: from.x + (at.x - from.x) * along, y: from.y + (at.y - from.y) * along }
}

/** Which foot is forward, in the middle of a step. */
export function stepOf(isWalking: boolean, along: number, steps: number): Step | null {
  return isWalking && along > 0.15 && along < 0.85 ? steps % 2 === 0 ? 'left' : 'right' : null
}

/** The middle of the bottom of a tile, in whole art pixels. */
export function feetOn(tile: Tile): Tile {
  return { x: Math.round(tile.x * TILE) + TILE / 2, y: Math.round(tile.y * TILE) + TILE }
}

/** The tile at an art pixel of the place. Somebody up on a seat is higher than theirs, and the top of their hair is still them. */
export function tileUnder({ x, y }: Tile, actors: readonly Actor[], seatAt: (tile: Tile) => number): Tile {
  const tile = { x: Math.floor(x / TILE), y: Math.floor(y / TILE) }
  const isTheirHair = ({ at }: Actor) => at.x === tile.x && y < (at.y - 1) * TILE && y >= (at.y - 1) * TILE - seatAt(at)
  return actors.find(isTheirHair)?.at ?? tile
}

/** Eyes shut for a moment, every four seconds or so. */
export function isBlinking(now: number, offset: number): boolean {
  return (now + offset) % 4.1 < 0.14
}
