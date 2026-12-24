import type { Water } from './numbers'
import type { BeachPlan, Round, Scoop, Standing, Tide } from './types'
import { ACROSS, DOWN, SEA, WATER, WAVES } from './numbers'
import { acrossAt, downAt, isInside, shapeSand } from './sand'

/**
 * Water on a grid. The same digging must give the same tide on every phone, to the last bit, or a mate's result would
 * not play back: so only plain sums, comparing and rounding here, never `Math.sin` or anything a browser may work out
 * its own way, and always the same step. `water.spec.ts` checks it against the prototype on the design canvas.
 *
 * It is written as a few passes over flat lists, with an eye on speed: a phone does this 60 times a second, and the
 * solver does it millions of times.
 */

/** A rock stands this far above the sand, higher than any wave. */
const ROCK = 6
const LAST_ROW = DOWN - 1
const LAST_COLUMN = ACROSS - 1
/** Kept in this file: read from another module inside a loop, it makes the tests and the solver four times slower. */
const WIDTH = ACROSS

/** How far down the beach there is any water. Nothing happens below that, so those rows are skipped. */
const reached = new WeakMap<Tide, { wet: number, flowed: number }>()

function squaresIn(area: Round): number[] {
  return Array.from({ length: WIDTH * DOWN }, (_, square) => square).filter(square => isInside(area, acrossAt(square), downAt(square)))
}

export function startTide(beach: BeachPlan, scoops: readonly Scoop[]): Tide {
  const { ground, rock, sand } = shapeSand(beach, scoops)
  const water = new Float64Array(ground.length)
  for (let square = 0; square < ground.length; square++) {
    if (square < SEA * WIDTH)
      water[square] = Math.max(0, -ground[square]!)
    if (rock[square])
      ground[square]! += ROCK
  }
  const castles: Standing[] = [beach.castle, beach.otherCastle].flatMap(castle => castle ? [{ castle, squares: squaresIn(castle), left: 100 }] : [])
  return {
    beach,
    ground,
    rock,
    sand,
    water,
    right: new Float64Array(ground.length),
    down: new Float64Array(ground.length),
    springs: (beach.springs ?? []).map(spring => ({ squares: squaresIn(spring), flow: spring.flow })),
    castles,
    left: 100,
    step: 0,
    wave: 0,
    isOver: false,
  }
}

/** How many steps the whole tide takes, if the castle lasts. */
export function tideSteps(beach: BeachPlan): number {
  return WAVES.first + beach.waves.length * stepsApart(beach) + WAVES.after
}

/** Steps from the start of one wave to the start of the next. */
function stepsApart(beach: BeachPlan): number {
  return beach.isQuick ? WAVES.quickApart : WAVES.apart
}

/** One push: up and down again, highest in the middle. */
function pushAt(step: number, height: number): number {
  if (step < 0 || step >= WAVES.push)
    return 0
  const part = step / WAVES.push
  return height * 4 * part * (1 - part)
}

/** How high the sea stands at the top edge, which also moves the wave count on. */
function seaLevel(tide: Tide): number {
  const { waves, isDouble } = tide.beach
  const since = tide.step - WAVES.first
  const apart = stepsApart(tide.beach)
  const wave = Math.floor(since / apart)
  if (since < 0 || wave >= waves.length)
    return 0
  tide.wave = wave + 1
  const into = since - wave * apart
  if (into < WAVES.push)
    return pushAt(into, waves[wave]!)
  if (isDouble && into >= WAVES.secondPush && into < WAVES.secondPush + WAVES.push)
    return pushAt(into - WAVES.secondPush, waves[wave]!)
  return -0.25
}

/** Holds the top rows of the sea at the height of the wave, and lets the rivers run. */
function pushWater(tide: Tide, numbers: Water) {
  const { water, ground, beach, springs } = tide
  const level = seaLevel(tide)
  const lean = beach.lean ?? 0
  for (let row = 0; row < numbers.shore - 2; row++) {
    for (let column = 0; column < WIDTH; column++) {
      const side = lean ? 1 + lean * (column / LAST_COLUMN - 0.5) * 2 : 1
      const square = row * WIDTH + column
      water[square] = Math.max(0, level * side - ground[square]!)
    }
  }
  for (const spring of springs) {
    for (const square of spring.squares)
      water[square]! += spring.flow * numbers.step
  }
}

/** Water runs downhill between squares, and remembers how fast it was going. */
function quicken(tide: Tide, numbers: Water, wet: number) {
  const { ground, sand, water, right, down } = tide
  const { keep, pull, step } = numbers
  for (let row = 0; row <= wet; row++) {
    for (let column = 0; column < WIDTH; column++) {
      const here = row * WIDTH + column
      const height = ground[here]! + sand[here]! + water[here]!
      if (column < LAST_COLUMN) {
        const there = here + 1
        const flow = right[here]! * keep + (height - (ground[there]! + sand[there]! + water[there]!)) * pull * step * 0.1
        right[here] = (flow > 0 && water[here]! <= 0) || (flow < 0 && water[there]! <= 0) ? 0 : flow
      }
      if (row < LAST_ROW) {
        const there = here + WIDTH
        const flow = down[here]! * keep + (height - (ground[there]! + sand[there]! + water[there]!)) * pull * step * 0.1
        down[here] = (flow > 0 && water[here]! <= 0) || (flow < 0 && water[there]! <= 0) ? 0 : flow
      }
    }
  }
}

/** No square can give away more water than it has. Whatever has been promised too much shares out what there is. */
function shareOut(tide: Tide, numbers: Water, wet: number) {
  const { water, right, down } = tide
  const share = numbers.step * 6
  const end = Math.min(LAST_ROW, wet + 1)
  for (let row = 0; row <= end; row++) {
    for (let column = 0; column < WIDTH; column++) {
      const here = row * WIDTH + column
      const toRight = right[here]!
      const toBelow = down[here]!
      const fromLeft = column ? right[here - 1]! : 0
      const fromAbove = row ? down[here - WIDTH]! : 0
      let leaving = 0
      if (toRight > 0)
        leaving += toRight
      if (toBelow > 0)
        leaving += toBelow
      if (fromLeft < 0)
        leaving -= fromLeft
      if (fromAbove < 0)
        leaving -= fromAbove
      leaving *= share
      if (leaving <= water[here]!)
        continue
      const part = water[here]! / leaving
      if (toRight > 0)
        right[here] = toRight * part
      if (toBelow > 0)
        down[here] = toBelow * part
      if (fromLeft < 0)
        right[here - 1] = fromLeft * part
      if (fromAbove < 0)
        down[here - WIDTH] = fromAbove * part
    }
  }
}

/** Only now does it move, all at once. Moving as you go makes the tide lean to one side. */
function moveWater(tide: Tide, numbers: Water, wet: number) {
  const { water, right, down } = tide
  const { step } = numbers
  for (let row = 0; row <= wet; row++) {
    for (let column = 0; column < WIDTH; column++) {
      const here = row * WIDTH + column
      if (column < LAST_COLUMN) {
        const moved = right[here]! * step * 6
        water[here]! -= moved
        water[here + 1]! += moved
      }
      if (row < LAST_ROW) {
        const moved = down[here]! * step * 6
        water[here]! -= moved
        water[here + WIDTH]! += moved
      }
    }
  }
}

/** Water at the edges leaves, the sand drinks a little, and walls it touches wear down. Says how far down it is wet. */
function wearDown(tide: Tide, numbers: Water, wet: number): number {
  const { water, sand, right, down } = tide
  const { shore, edge, dry, wear, slump, step } = numbers
  const end = Math.min(LAST_ROW, wet + 2)
  let last = shore
  for (let row = shore; row <= end; row++) {
    for (let column = 0; column < WIDTH; column++) {
      const here = row * WIDTH + column
      let depth = water[here]!
      if (depth < 0)
        depth = 0
      if (column === 0 || column === LAST_COLUMN || row === LAST_ROW)
        depth *= edge
      depth = Math.max(0, depth - dry)
      water[here] = depth
      if (depth > 0)
        last = row
      if (sand[here]! > 0) {
        const above = row ? here - WIDTH : here
        const moving = Math.abs(right[here]!) + Math.abs(down[here]!) + Math.abs(column ? right[here - 1]! : 0) + Math.abs(down[above]!)
        const near = Math.max(depth, column ? water[here - 1]! : 0, column < LAST_COLUMN ? water[here + 1]! : 0, water[above]!, row < LAST_ROW ? water[here + WIDTH]! : 0)
        if (near > 0.05)
          sand[here] = Math.max(0, sand[here]! - (moving * wear + Math.min(near, 1) * slump) * step)
      }
    }
  }
  return last
}

/** A castle loses strength for each of its squares that is wet. */
function soakCastles(tide: Tide, numbers: Water) {
  tide.left = 100
  for (const standing of tide.castles) {
    let hit = 0
    for (const square of standing.squares) {
      const depth = tide.water[square]!
      if (depth > 0.08)
        hit += Math.min(1, depth * 2.2)
    }
    if (standing.squares.length > 0)
      standing.left = Math.max(0, standing.left - hit / standing.squares.length * 130 * numbers.step)
    tide.left = Math.min(tide.left, standing.left)
  }
}

/** Rows that were flowing and have dried out stop flowing. */
function stillRows({ right, down }: Tide, from: number, to: number) {
  if (from > to)
    return
  right.fill(0, from * WIDTH, (to + 1) * WIDTH)
  down.fill(0, from * WIDTH, (to + 1) * WIDTH)
}

/** Moves the tide on by a sixtieth of a second. */
export function stepTide(tide: Tide, numbers: Water = WATER) {
  const { wet, flowed } = reached.get(tide) ?? { wet: LAST_ROW, flowed: LAST_ROW }
  pushWater(tide, numbers)
  stillRows(tide, wet + 1, flowed)
  quicken(tide, numbers, wet)
  shareOut(tide, numbers, wet)
  moveWater(tide, numbers, wet)
  const last = wearDown(tide, numbers, wet)
  soakCastles(tide, numbers)
  reached.set(tide, { wet: tide.springs.length > 0 ? LAST_ROW : last, flowed: wet })
  tide.step++
  tide.isOver = tide.left <= 0 || tide.step >= tideSteps(tide.beach)
}

/** The whole tide at once. `stopBelow` gives up early on a castle that has already done worse than that. */
export function runTide(beach: BeachPlan, scoops: readonly Scoop[], stopBelow = 0): Tide {
  const tide = startTide(beach, scoops)
  while (!tide.isOver && tide.left >= stopBelow)
    stepTide(tide)
  return tide
}
