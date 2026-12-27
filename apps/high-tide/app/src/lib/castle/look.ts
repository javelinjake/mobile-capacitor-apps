import type { Rng } from '@ld/utils/random/rng'
import { createRng } from '@ld/utils/random/rng'
import { PLANS } from './plans'

/*
 * What a castle looks like, made up from a seed: the same one every time for the same go at the same beach, and another
 * for the next go. Only looks. Every castle takes up the same circle of sand and has four towers and a keep, which is all
 * the rules know about it, so no castle is any easier to save than another.
 *
 * Measures are shares of the castle's radius, from its middle. Up the screen, towards the sea, is negative.
 */
export type Shape = 'round' | 'square' | 'six'
export type Top = 'battlements' | 'cone' | 'dome' | 'flat' | 'drips'

export interface Tower {
  x: number
  y: number
  r: number
  height: number
  shape: Shape
  top: Top
  /** Turned by this much, in radians. */
  turn: number
}

/** A low wall from one tower to another. It goes when either of them does. */
export interface Curtain {
  /** Which towers, by their place in `towers`. The keep is -1. */
  between: readonly [number, number]
  from: { x: number, y: number }
  to: { x: number, y: number }
  height: number
  width: number
}

/** A dark arch in the side that faces the player. */
export interface Opening {
  /** Which tower it is in, or -1 for the keep. */
  on: number
  x: number
  /** Down the beach to the face it is in. */
  y: number
  halfWidth: number
  bottom: number
  top: number
}

/** A shell pressed into the sand. */
export interface Shell { x: number, y: number, r: number }

export interface CastleLook {
  plan: string
  /** In the order they fall: the ones nearest the sea first. */
  towers: readonly Tower[]
  /** One on top of another, the widest first. */
  keep: readonly Tower[]
  curtains: readonly Curtain[]
  openings: readonly Opening[]
  shells: readonly Shell[]
  flag: { colour: FlagColour, shape: FlagShape }
  /** For the bumps and crumbs, so two castles on one plan are not the same sand. */
  grain: number
}

export type FlagShape = 'pennant' | 'swallowtail' | 'square'
const FLAG_SHAPES: readonly FlagShape[] = ['pennant', 'pennant', 'swallowtail', 'square']
/** By their names in the theme. All of them stand out against the sand and the sea, by day and by moonlight. */
export type FlagColour = `flag-${'red' | 'pink' | 'purple' | 'cream' | 'blue' | 'orange' | 'green'}`
const FLAG_COLOURS: readonly FlagColour[] = ['flag-red', 'flag-red', 'flag-pink', 'flag-purple', 'flag-cream', 'flag-blue', 'flag-orange', 'flag-green']

/** What a plan decides. The rest follows from it. */
export interface PlanDrawing {
  towers: Tower[]
  keep: Tower[]
  /** Pairs of towers with a wall between them, by their place in `towers` here. -1 is the keep. */
  walls: [number, number][]
  wallHeight: number
}

/** How much a pointed or a rounded top adds to a tower, for each unit it is across. */
export const SPIRES = { cone: 1.15, dome: 0.62 } as const

/** The top of the keep, which is where the flag goes. */
export function topOf(look: CastleLook): { x: number, y: number, height: number } {
  const tier = look.keep.at(-1)!
  const spire = tier.top === 'cone' || tier.top === 'dome' ? tier.r * SPIRES[tier.top] : 0
  return { x: tier.x, y: tier.y, height: tier.height + spire }
}

function openingsIn(tower: Tower, on: number, bottom: number, size: number): Opening {
  const top = Math.min(tower.height * 0.72, bottom + size * 2.4)
  return { on, x: tower.x, y: tower.y + tower.r, halfWidth: size, bottom, top }
}

function shellsRound(rng: Rng, { x, y, r }: Tower): Shell[] {
  const count = rng.int(5, 8)
  const start = rng.next()
  return Array.from({ length: count }, (_, index) => {
    const angle = (index + start) / count * Math.PI * 2
    return { x: x + Math.cos(angle) * r * 1.3, y: y + Math.sin(angle) * r * 1.3, r: 0.045 + rng.next() * 0.02 }
  })
}

/**
 * The castle for one go. `goes` is how many tides have been and gone on this beach, and `which` is 1 for the second
 * castle on a beach that has two.
 */
export function castleLook(beachId: string, goes: number, which = 0): CastleLook {
  const rng = createRng(`castle ${beachId} ${goes} ${which}`)
  const plan = PLANS[(createRng(`plans ${beachId} ${which}`).int(0, PLANS.length - 1) + goes) % PLANS.length]!
  const { towers, keep, walls, wallHeight } = plan.draw(rng)
  // The sea gets to the front ones first, so they are the first to go.
  const order = towers.map((_, index) => index).sort((a, b) => towers[a]!.y - towers[b]!.y || a - b)
  const place = (index: number) => index < 0 ? -1 : order.indexOf(index)
  const middle = (index: number) => index < 0 ? keep[0]! : towers[index]!
  const falling = order.map(index => towers[index]!)
  const [base] = keep
  const withWindow = rng.next() < 0.6
  return {
    plan: plan.name,
    towers: falling,
    keep,
    curtains: walls.map(([a, b]) => ({
      between: [place(a), place(b)],
      from: { x: middle(a).x, y: middle(a).y },
      to: { x: middle(b).x, y: middle(b).y },
      height: wallHeight,
      width: 0.13,
    })),
    openings: [
      ...(base!.top === 'drips' ? [] : [openingsIn(base!, -1, 0, base!.r * 0.24)]),
      ...(withWindow ? falling.flatMap((tower, index) => tower.top === 'drips' || tower.height < 0.42 ? [] : [openingsIn(tower, index, tower.height * 0.42, tower.r * 0.17)]) : []),
    ],
    shells: rng.next() < 0.55 ? shellsRound(rng, base!) : [],
    flag: { colour: rng.pick(FLAG_COLOURS), shape: rng.pick(FLAG_SHAPES) },
    grain: rng.int(0, 9999),
  }
}
