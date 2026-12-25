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

/** Art pixels of floor to leave under somebody's feet. */
const TOES = 5

/**
 * How far the picture has to go up so that feet this far down it stand clear of the words along the bottom. Never so far
 * that whoever is talking goes out of the top: `head` is how far down they start. Your own feet can be behind the words.
 */
export function liftFor(feet: number, height: number, words: number, head = Number.POSITIVE_INFINITY): number {
  return Math.max(0, Math.min(words, Math.round(feet) + TOES - (height - words), Math.floor(head)))
}

/** Seconds for a slide to cover two thirds of what is left. */
const SLIDE = 0.08

/** Moves towards where it is wanted, quickly at first and then gently, and the same on a fast screen as on a slow one. */
export function slide(from: number, to: number, seconds: number): number {
  const next = to + (from - to) * Math.exp(-seconds / SLIDE)
  return Math.abs(next - to) < 0.5 ? to : next
}

/** How many times a second the picture jumps when a place shakes: enough to feel, and not enough to spill anything. */
const SHAKES = 9

/** Down a pixel and back again while something very big goes over, and nothing at all the rest of the time. */
export function shakeAt(now: number, isShaking: boolean): number {
  return isShaking ? Math.floor(now * SHAKES) % 2 : 0
}
