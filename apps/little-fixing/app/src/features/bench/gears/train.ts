import type { Board, Cog } from '@ld/little-fixing-core'
import { mesh } from '@ld/little-fixing-core'

/** How a row of gears sits together, for the picture of it: which are joined to the one that turns, where they touch, and how their teeth line up. */

/** Teeth to a gear, for each square it is from the middle to the teeth. They are all cut the same, so any two fit. */
export const TEETH = 8

/** Everything on the board: the one that turns first, then yours, then the last. */
export const allOf = (board: Board, on: readonly Cog[]): Cog[] => [board.turns, ...on, board.must]

/** Everything that the one that turns would reach, with itself. Whether they can all go round together is found out by turning it. */
export function joinedUp(board: Board, on: readonly Cog[]): Set<Cog> {
  const all = allOf(board, on)
  const joined = new Set([board.turns])
  // It grows as it is read.
  for (const gear of joined)
    all.filter(other => mesh(gear, other)).forEach(other => joined.add(other))
  return joined
}

/** Where two gears touch, on the grid. */
export interface Touch { across: number, down: number, gears: readonly [Cog, Cog] }

export function touches(board: Board, on: readonly Cog[]): Touch[] {
  const all = allOf(board, on)
  return all.flatMap((one, index) => all.slice(index + 1).filter(other => mesh(one, other)).map(other => ({
    across: one.across + (other.across - one.across) * one.size / (one.size + other.size),
    down: one.down + (other.down - one.down) * one.size / (one.size + other.size),
    gears: [one, other] as const,
  })))
}

/**
 * How far round each gear is, once the teeth of the first have gone this far, counted in squares. Every tooth sits in a gap
 * of the next gear, so small ones go round faster, and each goes the other way from the one before. What nothing reaches
 * stands still, with its teeth in the gaps of its own neighbours.
 */
export function anglesOf(board: Board, on: readonly Cog[], travel: number): Map<Cog, number> {
  const all = allOf(board, on)
  const angles = new Map<Cog, number>()
  for (const first of all) {
    if (angles.has(first))
      continue
    angles.set(first, first === board.turns ? travel / first.size : 0)
    const row = [first]
    for (const gear of row) {
      for (const next of all.filter(other => !angles.has(other) && mesh(gear, other))) {
        angles.set(next, facing(gear, angles.get(gear)!, next))
        row.push(next)
      }
    }
  }
  return angles
}

const ROUND = Math.PI * 2

/** The angle of a gear that has a gap just where its neighbour has a tooth. */
function facing(gear: Cog, angle: number, next: Cog): number {
  const towards = Math.atan2(next.down - gear.down, next.across - gear.across)
  const teethOn = gear.size * TEETH * (towards - angle) / ROUND
  return towards + Math.PI - (0.5 - teethOn) * ROUND / (next.size * TEETH)
}
