export interface Area { x: number, y: number, width: number, height: number }

/**
 * The top left of what is on screen, in whole art pixels: you in the middle, stopped at the edges of the map. A map
 * smaller than the screen sits in the middle of it. `you` comes in already rounded, or you and the ground would round
 * differently and you would shiver as you walk.
 */
export function cameraAt(map: Area, view: { width: number, height: number }, you: { x: number, y: number }): { x: number, y: number } {
  return {
    x: along(map.x, map.width, view.width, you.x),
    y: along(map.y, map.height, view.height, you.y),
  }
}

function along(start: number, length: number, seen: number, you: number): number {
  if (length <= seen)
    return start - Math.floor((seen - length) / 2)
  return Math.max(start, Math.min(start + length - seen, you - Math.floor(seen / 2)))
}

/** Seconds for a slide to cover two thirds of what is left. */
const SLIDE = 0.08

/** Moves towards where it is wanted, quickly at first and then gently, and the same on a fast screen as on a slow one. */
export function slide(from: number, to: number, seconds: number): number {
  const next = to + (from - to) * Math.exp(-seconds / SLIDE)
  return Math.abs(next - to) < 0.5 ? to : next
}
