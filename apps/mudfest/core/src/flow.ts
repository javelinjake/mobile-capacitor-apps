import type { Weekend } from './state'
import { GH, GW } from './config'
import { squareMud } from './mud'
import { at, HOME, inside, STAGE } from './state'

export const AROUND = [[0, -1], [1, 0], [-1, 0], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1]] as const
const FAR = 1e9

/** Whether you can step from one square to a neighbour: not into anything, nor between two corners. */
export function canStep(w: Weekend, gx: number, gy: number, dx: number, dy: number): boolean {
  if (!inside(gx + dx, gy + dy) || w.solid[at(gx + dx, gy + dy)])
    return false
  return !(dx && dy && (w.solid[at(gx, gy + dy)] || w.solid[at(gx + dx, gy)]))
}

/**
 * How hard it is to get to one square from every other, mud and all. One of these is shared by everybody going to the same
 * place, so nobody needs a route of their own.
 */
export function flowTo(w: Weekend, tx: number, ty: number, going?: Float32Array): Float32Array {
  const costs = going ?? goingOf(w)
  const far = new Float32Array(GW * GH).fill(FAR)
  const queue = [at(tx, ty)]
  far[queue[0]!] = 0
  for (let head = 0; head < queue.length; head++) {
    const from = queue[head]!
    const gx = from % GW
    const gy = Math.floor(from / GW)
    for (const [dx, dy] of AROUND) {
      if (!canStep(w, gx, gy, dx, dy))
        continue
      const to = at(gx + dx, gy + dy)
      const cost = far[from]! + (dx && dy ? 1.41 : 1) * costs[to]!
      if (cost < far[to]! - 0.01) {
        far[to] = cost
        queue.push(to)
      }
    }
  }
  return far
}

/** What a step on to each square costs: less on a clean board, up to four times as much in deep mud. */
export function goingOf(w: Weekend): Float32Array {
  const going = new Float32Array(GW * GH)
  for (let gy = 0; gy < GH; gy++) {
    for (let gx = 0; gx < GW; gx++) {
      const square = at(gx, gy)
      going[square] = w.boards[square] ? 0.6 + w.muck[square]! * 1.6 : 1 + squareMud(w, gx, gy) * 3
    }
  }
  return going
}

/** Where people head for to use a stall: in front of it, or at the top of the slide. */
export function doorOf(stall: { type: string, gx: number, gy: number }): [number, number] {
  return stall.type === 'slide' ? [stall.gx, stall.gy - 1] : [stall.gx, stall.gy + 1]
}

export interface Flows {
  tick: number
  maps: Map<number, Float32Array>
}

// Worked out from the weekend, so it is kept beside it and never saved.
const kept = new WeakMap<Weekend, Flows>()

/** One map for the stage, one for the gate and one for each stall. */
export function flowsFor(w: Weekend, everyTicks: number): Map<number, Float32Array> {
  const last = kept.get(w)
  if (last && w.tick - last.tick < everyTicks && w.tick >= last.tick)
    return last.maps
  const going = goingOf(w)
  const maps = new Map([[STAGE, flowTo(w, 7, 5, going)], [HOME, flowTo(w, 7, 19, going)]])
  for (const stall of w.stalls)
    maps.set(stall.id, flowTo(w, ...doorOf(stall), going))
  kept.set(w, { tick: w.tick, maps })
  return maps
}

/** Works the maps out again at the next step: something was built or moved. */
export function forgetFlows(w: Weekend) {
  kept.delete(w)
}

/** A way round everything solid between two points, as square centres, not counting where it starts. */
export function wayBetween(w: Weekend, x0: number, y0: number, x1: number, y1: number): [number, number][] {
  const far = flowTo(w, Math.floor(x1), Math.floor(y1), new Float32Array(GW * GH).fill(1))
  let gx = Math.floor(x0)
  let gy = Math.floor(y0)
  const way: [number, number][] = []
  while (far[at(gx, gy)]! > 0 && way.length < GW * GH) {
    let best: readonly [number, number] | null = null
    let least = far[at(gx, gy)]!
    for (const step of AROUND) {
      if (canStep(w, gx, gy, step[0], step[1]) && far[at(gx + step[0], gy + step[1])]! < least) {
        least = far[at(gx + step[0], gy + step[1])]!
        best = step
      }
    }
    if (!best)
      return []
    gx += best[0]
    gy += best[1]
    way.push([gx + 0.5, gy + 0.5])
  }
  return way
}
