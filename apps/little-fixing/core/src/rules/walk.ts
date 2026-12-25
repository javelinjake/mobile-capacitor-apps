/** Walking and looking: turning a thumb into a direction, finding the way to a tap, and how much village fits a screen. */

export type Direction = 'up' | 'down' | 'left' | 'right'
export interface Tile { x: number, y: number }

export const TILE = 16
export const TILES_A_SECOND = 5.4
export const STEP: Record<Direction, Tile> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
}
const DIRECTIONS: Direction[] = ['up', 'down', 'left', 'right']

export function ahead(from: Tile, direction: Direction): Tile {
  return { x: from.x + STEP[direction].x, y: from.y + STEP[direction].y }
}

/** The way to turn to face a tile, or null when it is the tile you are on. */
export function facing(from: Tile, to: Tile): Direction | null {
  const x = to.x - from.x
  const y = to.y - from.y
  if (x === 0 && y === 0)
    return null
  if (Math.abs(x) > Math.abs(y))
    return x > 0 ? 'right' : 'left'
  return y > 0 ? 'down' : 'up'
}

/** Points a thumb can rest off centre before it counts. */
export const RESTING = 11
/** How much further it has to lean to change direction. */
export const TWITCH = 1.25

/**
 * Turns a joystick's lean, in points from its centre, into one of four directions. While you are already going one way
 * the other way has to win by a quarter, so a thumb near the diagonal does not flick between the two.
 */
export function aim(lean: Tile, now: Direction | null): Direction | null {
  if (Math.hypot(lean.x, lean.y) < RESTING)
    return null
  const across = Math.abs(lean.x) * (now === 'left' || now === 'right' ? TWITCH : 1)
  const along = Math.abs(lean.y) * (now === 'up' || now === 'down' ? TWITCH : 1)
  if (across > along)
    return lean.x > 0 ? 'right' : 'left'
  return lean.y > 0 ? 'down' : 'up'
}

export interface Size { width: number, height: number }

/** Everywhere you could walk to from a tile, and the shortest way there. */
export interface Ways {
  /** Every tile that can be reached, the nearest first. The one you are on comes first of all. */
  tiles: Tile[]
  /** The shortest way, not counting the tile you are on, or null when there is none. */
  to: (tile: Tile) => Tile[] | null
}

/** A plain breadth-first search: the biggest map is 1,536 tiles. `isFree` says which tiles can be walked on. */
export function waysFrom(size: Size, isFree: (tile: Tile) => boolean, from: Tile, stopAt?: Tile): Ways {
  const key = (tile: Tile) => tile.y * size.width + tile.x
  const isInside = ({ x, y }: Tile) => x >= 0 && y >= 0 && x < size.width && y < size.height
  const cameFrom = new Map<number, Tile | null>([[key(from), null]])
  const tiles = [from]
  for (let next = 0; next < tiles.length; next++) {
    const tile = tiles[next]!
    if (stopAt && tile.x === stopAt.x && tile.y === stopAt.y)
      break
    for (const direction of DIRECTIONS) {
      const step = ahead(tile, direction)
      if (isInside(step) && !cameFrom.has(key(step)) && isFree(step)) {
        cameFrom.set(key(step), tile)
        tiles.push(step)
      }
    }
  }
  return { tiles, to: tile => isInside(tile) && cameFrom.has(key(tile)) ? walkBack(tile, step => cameFrom.get(key(step)) ?? null) : null }
}

/** The shortest way from one tile to another, not counting the first, or null when there is none. */
export function findPath(size: Size, isFree: (tile: Tile) => boolean, from: Tile, to: Tile): Tile[] | null {
  return waysFrom(size, isFree, from, to).to(to)
}

function walkBack(end: Tile, before: (tile: Tile) => Tile | null): Tile[] {
  const path: Tile[] = []
  for (let tile: Tile | null = end; tile; tile = before(tile))
    path.unshift(tile)
  return path.slice(1)
}

export interface Screen {
  /** Points. */
  width: number
  height: number
  /** Device pixels to a point: 3 on most phones, 2.625 on some. */
  density: number
  /** Kept clear at each edge for the camera and the home bar. */
  safe: { top: number, bottom: number, left: number, right: number }
}

export interface View {
  shape: 'upright' | 'sideways'
  /** Device pixels to one art pixel. Always whole, so every pixel of the art is the same square. */
  pixel: number
  /** Points to one art pixel: 2 on a phone, or as near as whole device pixels allow. */
  scale: number
  /** Art pixels of village on screen. */
  width: number
  height: number
  /** Upright only: whether the handheld has room for its nameplate. */
  nameplate: boolean
}

/** Points the handheld needs round the village. The app lays its shell out from the same numbers. */
export const HANDHELD = {
  /** Either side of the village: the frame, and the gap outside it. */
  side: 16,
  /** The frame's top line with the time, the printer's light and the money. */
  top: 42,
  /** The frame's bottom line, which says what A does. */
  bottom: 58,
  nameplate: 54,
  /** The arrows and A and B, with the gap above. */
  buttons: 178,
  /** The small Controls button, with the gaps round it. */
  controls: 68,
  /** The village is never taller than this for its width. */
  tallest: 340 / 358,
} as const

const FEWEST_TILES = 8
/** Points to an art pixel. Smaller than this in the handheld, and nobody could see what is going on. */
const LEAST_SCALE = 1.3

/**
 * How much of the village to draw on this screen, and how big. Half of a split screen is taller than it is wide but too
 * short for a handheld with a village in it, so it gets the village edge to edge as well.
 */
export function viewFor(screen: Screen): View {
  if (screen.width > screen.height)
    return sidewaysView(screen)
  const upright = uprightView(screen)
  return upright.scale < LEAST_SCALE ? sidewaysView(screen) : upright
}

/** Edge to edge, about twelve tiles high. Rounded up, so no line of nothing shows down one side. */
function sidewaysView(screen: Screen): View {
  const high = Math.round(screen.height * screen.density / (12 * TILE))
  const wide = Math.floor(screen.width * screen.density / (FEWEST_TILES * TILE))
  const pixel = Math.max(1, Math.min(high, wide))
  const scale = pixel / screen.density
  return { shape: 'sideways', pixel, scale, width: Math.ceil(screen.width / scale), height: Math.ceil(screen.height / scale), nameplate: false }
}

/** Inside the handheld, about eleven tiles across. A short phone loses the nameplate first, then a little size. */
function uprightView(screen: Screen): View {
  const across = screen.width - HANDHELD.side * 2 - screen.safe.left - screen.safe.right
  const room = screen.height - screen.safe.top - screen.safe.bottom - HANDHELD.top - HANDHELD.bottom - HANDHELD.buttons - HANDHELD.controls
  const tallest = across * HANDHELD.tallest
  let pixel = wholePixel(Math.round(across / (11 * TILE)), screen.density)
  const enough = (height: number) => height * screen.density / pixel >= FEWEST_TILES * TILE

  const nameplate = enough(room - HANDHELD.nameplate)
  const high = Math.min(tallest, nameplate ? room - HANDHELD.nameplate : room)
  while (pixel > 1 && !enough(high))
    pixel--
  const scale = pixel / screen.density
  return { shape: 'upright', pixel, scale, width: Math.floor(across / scale), height: Math.floor(high / scale), nameplate }
}

function wholePixel(points: number, density: number): number {
  return Math.max(1, Math.round(Math.max(1, points) * density))
}
