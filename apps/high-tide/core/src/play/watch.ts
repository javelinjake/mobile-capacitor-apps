import type { Round, Scoop, Tide } from '../tide/types'
import { ACROSS } from '../tide/numbers'
import { acrossAt, downAt } from '../tide/sand'

/** Which way the water got to the castle. The front is the side that faces the sea. */
export type Side = 'front' | 'left' | 'right' | 'behind'
export const SIDES: readonly Side[] = ['front', 'left', 'right', 'behind']

/** How things stood when a wave had done its worst. */
export interface WaveNote { wave: number, left: number, side?: Side }

/** Somewhere water can cross into a castle. */
interface Crossing { side: Side, isLeft: boolean, flow: 'right' | 'down', square: number, sign: 1 | -1 }

interface Wall { squares: readonly number[], height: number, hasSlumped: boolean }

/**
 * Looks on while a tide comes in and remembers what a person would: which side the water got in, what each wave took,
 * and which walls went. It never touches the water, so a tide is the same whether or not anybody is watching.
 */
export interface Watch {
  readonly crossings: readonly Crossing[]
  readonly walls: readonly Wall[]
  readonly notes: WaveNote[]
  /** The top of the wall ahead of each part of each castle's front, where there is one. */
  readonly crests: readonly number[]
  /** Water that has reached a castle in this wave, by side. */
  came: Record<Side, number>
  /** How much more of it came in left of the middle than right. */
  leftward: number
  /** Water that has gone over the top of a wall in this wave. */
  over: number
  wave: number
  /** Walls that have gone so far. The slump you hear is this going up. */
  slumps: number
}

const none = (): Record<Side, number> => ({ front: 0, left: 0, right: 0, behind: 0 })

function sideOf(castle: Round, square: number): Side {
  const dx = acrossAt(square) - castle.x
  const dy = downAt(square) - castle.y
  if (Math.abs(dx) > Math.abs(dy))
    return dx < 0 ? 'left' : 'right'
  return dy < 0 ? 'front' : 'behind'
}

function crossingsInto(castle: Round, squares: readonly number[]): Crossing[] {
  const inside = new Set(squares)
  return squares.flatMap((square) => {
    const into = { side: sideOf(castle, square), isLeft: acrossAt(square) < castle.x }
    const ways: (Crossing & { from: number })[] = [
      { ...into, flow: 'right', square: square - 1, sign: 1, from: square - 1 },
      { ...into, flow: 'right', square, sign: -1, from: square + 1 },
      { ...into, flow: 'down', square: square - ACROSS, sign: 1, from: square - ACROSS },
      { ...into, flow: 'down', square, sign: -1, from: square + ACROSS },
    ]
    return ways.filter(({ from }) => !inside.has(from)).map(({ from: _from, ...crossing }) => crossing)
  })
}

/** How far in front of a castle a wall still counts as being in the way, and how high it has to be. */
const IN_FRONT = 130
const A_WALL = 0.3

/** Straight up the beach from each part of a castle's front: the highest wall square on the way, or nothing. */
function crestsAheadOf({ sand }: Tide, castle: Round): (number | undefined)[] {
  const columns = Array.from({ length: ACROSS }, (_, column) => column).filter(column => Math.abs(acrossAt(column) - castle.x) < castle.r)
  return columns.map((column) => {
    let crest: number | undefined
    for (let square = column; square < sand.length; square += ACROSS) {
      const ahead = castle.y - downAt(square)
      if (ahead > 0 && ahead < castle.r + IN_FRONT && sand[square]! > (crest === undefined ? A_WALL : sand[crest]!))
        crest = square
    }
    return crest
  })
}

/** The part of the worst off castle's front with a wall somewhere ahead of it. */
export function covered(tide: Tide): number {
  const { castle } = tide.castles.reduce((least, standing) => standing.left < least.left ? standing : least)
  const crests = crestsAheadOf(tide, castle)
  return crests.filter(crest => crest !== undefined).length / crests.length
}

const heightOf = (tide: Tide, squares: readonly number[]) => squares.reduce((sum, square) => sum + Math.max(0, tide.sand[square]!), 0)

/** The squares each pile raised, less any that were dug out again later. */
function wallsIn(tide: Tide, scoops: readonly Scoop[]): Wall[] {
  return scoops.filter(({ dig }) => !dig).flatMap((scoop) => {
    const middle = { x: (scoop.x1 + scoop.x2) / 2, y: (scoop.y1 + scoop.y2) / 2 }
    const reach = Math.hypot(scoop.x2 - scoop.x1, scoop.y2 - scoop.y1) / 2 + 10
    const squares = [...tide.sand.keys()].filter(square => tide.sand[square]! > 0.5 && Math.hypot(acrossAt(square) - middle.x, downAt(square) - middle.y) < reach)
    return squares.length > 0 ? [{ squares, height: heightOf(tide, squares), hasSlumped: false }] : []
  })
}

/** Start one with the tide, before its first step. */
export function startWatch(tide: Tide, scoops: readonly Scoop[]): Watch {
  return {
    crossings: tide.castles.flatMap(({ castle, squares }) => crossingsInto(castle, squares)),
    walls: wallsIn(tide, scoops),
    crests: tide.castles.flatMap(({ castle }) => crestsAheadOf(tide, castle)).filter(crest => crest !== undefined),
    notes: [],
    came: none(),
    leftward: 0,
    over: 0,
    wave: 0,
    slumps: 0,
  }
}

/** The side most of the water has come from. Nothing when the castle has stayed dry. */
export function wettestSide(came: Record<Side, number>): Side | undefined {
  const most = SIDES.reduce((best, side) => came[side] > came[best] ? side : best)
  return came[most] > 0.5 ? most : undefined
}

function noteWave(watch: Watch, tide: Tide) {
  if (watch.wave > 0) {
    const side = wettestSide(watch.came)
    watch.notes.push({ wave: watch.wave, left: tide.left, ...(side ? { side } : {}) })
  }
}

/** A wall counts as gone when it is down to about a third of what was piled up. */
const GONE = 0.35
const LOOK_EVERY = 6

/** Call after every step. */
export function watchStep(watch: Watch, tide: Tide) {
  if (tide.wave !== watch.wave) {
    noteWave(watch, tide)
    watch.wave = tide.wave
    watch.came = none()
    watch.leftward = 0
    watch.over = 0
  }
  for (const { side, isLeft, flow, square, sign } of watch.crossings) {
    const moving = tide[flow][square]! * sign / 60
    if (moving > 0) {
      watch.came[side] += moving
      watch.leftward += isLeft ? moving : -moving
    }
  }
  for (const crest of watch.crests) {
    if (tide.sand[crest]! > A_WALL && tide.down[crest]! > 0)
      watch.over += tide.down[crest]! / 60
  }
  if (tide.step % LOOK_EVERY === 0) {
    for (const wall of watch.walls) {
      if (!wall.hasSlumped && heightOf(tide, wall.squares) < wall.height * GONE) {
        wall.hasSlumped = true
        watch.slumps++
      }
    }
  }
  if (tide.isOver)
    noteWave(watch, tide)
}
