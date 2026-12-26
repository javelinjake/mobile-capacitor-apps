import type { Solid } from './solid'
import { PLASTIC, PROP } from './solid'

/**
 * Looks at a part from up and to one side, one pixel at a time, and says what there is at each: which face, how far off,
 * and whether a line between two layers goes through it. It is only sums, so it runs in a test as it does on a phone.
 *
 * The world has the bed flat, `x` going down to the right and `y` up to the right, with a slope of one in two so that edges
 * step evenly. The layers are always level, whichever way round the part is: that is the whole point of the picture.
 */

/** How the part is just now. */
export interface Pose {
  /** Degrees round the corner that points at you. Every third of a turn puts another side up: flat, on its side, standing. */
  turn: number
  /** Cubes between it and the bed. */
  lift: number
  /** How far its far end has been pushed over, in cubes. */
  bend: number
  /** Where it has come apart, and how far the loose end has got: 0 still touching, 1 lying where it ended up. */
  broken: { at: number, gone: number } | null
  hasProps: boolean
}

export interface View {
  width: number
  height: number
  /** Pixels to one cube, sideways. */
  scale: number
  /** The pixel over the middle of the bed. */
  centre: readonly [x: number, y: number]
}

/** What is at a pixel. A face and a line across it, or a prop, or nothing. */
export const NOTHING = 0
export const LIT = 1
export const FACE = 2
export const SHADE = 3
export const LINE = 4
export const PROP_LIT = 12
export const PROP_SHADE = 13

/** How many pixels up one cube is, for each pixel it is across. */
export const RISE = Math.sqrt(1.5)
/** Pixels from one layer to the next. */
const LAYER = 4
/** The direction you are looking from, and the one the light comes from. */
const EYE = [RISE / 2, -RISE / 2, 0.5] as const
const LIGHT = [-0.2, -0.6, 0.77] as const

type Grid = readonly number[]

/**
 * Turning a part’s own three directions into the world’s. It goes round the corner that points at you, like a wheel, so
 * you always see the same three sides of it, and a third of a turn puts the next one on top.
 */
export function turned(degrees: number): Grid {
  const angle = degrees / 180 * Math.PI
  const [turn, third] = [Math.cos(angle), (1 - Math.cos(angle)) / 3]
  const lean = Math.sin(angle) / Math.sqrt(3)
  const [same, next, last] = [turn + third, third - lean, third + lean]
  return [same, next, last, -last, -same, -next, next, last, same]
}

/** Half as high as it stands just now, so it always just touches the bed as it goes over. */
export function halfHeight({ size }: Pick<Solid, 'size'>, grid: Grid): number {
  return (Math.abs(grid[6]!) * size[0] + Math.abs(grid[7]!) * size[1] + Math.abs(grid[8]!) * size[2]) / 2
}

/** Which way it is pushed: up off the bed when it is lying down, and towards you when it stands. */
export function pushed(solid: Pick<Solid, 'pull'>, grid: Grid): { axis: number, sign: number } {
  const others = [0, 1, 2].filter(axis => axis !== solid.pull)
  const isStanding = Math.abs(grid[6 + solid.pull]!) > 0.9
  // Standing, it goes over to the right. Lying down, its far end comes up.
  const wanted = isStanding ? 0 : 6
  const axis = others.reduce((best, one) => Math.abs(grid[wanted + one]!) > Math.abs(grid[wanted + best]!) ? one : best)
  return { axis, sign: Math.sign(grid[wanted + axis]!) || 1 }
}

export interface Seen {
  marks: Uint8Array
  /** How near each pixel is, in cubes. More is nearer. */
  near: Float32Array
}

export function newSeen({ width, height }: Pick<View, 'width' | 'height'>): Seen {
  return { marks: new Uint8Array(width * height), near: new Float32Array(width * height) }
}

/** The loose end tips over this many degrees, slides this many cubes away and comes up this many on the way. */
const TIPS = 30
const SLIDES = 2.4
const HOPS = 5
const RESTS = 3.2
/** Half as thick as a prop is. */
const POST = 0.42

/**
 * One piece of the part: all of it, or either side of where it came apart. A loose one is the same cubes, tipped over in the
 * flat of the pull and the push.
 */
interface Piece {
  from: number
  to: number
  /** Turned this far, about a place on the crack, and then moved. */
  across: number
  down: number
  hinge: readonly [along: number, aside: number]
  moved: readonly [along: number, aside: number]
}

function piecesOf(solid: Solid, { broken }: Pose, over: number, sign: number): Piece[] {
  const long = solid.size[solid.pull]!
  const whole: Piece = { from: 0, to: long, across: 1, down: 0, hinge: [0, 0], moved: [0, 0] }
  if (!broken)
    return [whole]
  const { at, gone } = broken
  const tip = gone * TIPS / 180 * Math.PI * sign
  return [{ ...whole, to: at }, {
    from: at,
    to: long,
    across: Math.cos(tip),
    down: Math.sin(tip),
    hinge: [at, solid.size[over]! * (0.5 + sign * 0.3)],
    moved: [Math.sin(gone * Math.PI) * HOPS + gone * RESTS, sign * gone * SLIDES],
  }]
}

/** Draws the part into `seen`, and leaves alone every pixel it is not at. */
export function look(solid: Solid, pose: Pose, view: View, seen: Seen) {
  const grid = turned(pose.turn)
  const push = pushed(solid, grid)
  for (const piece of piecesOf(solid, pose, push.axis, push.sign))
    lookAt(piece, { solid, pose, view, grid, push }, seen)
}

interface Looking {
  solid: Solid
  pose: Pose
  view: View
  grid: Grid
  push: { axis: number, sign: number }
}

/** The part’s own directions, one after another, from the world’s. */
function inPart(grid: Grid, x: number, y: number, z: number): [number, number, number] {
  return [0, 1, 2].map(axis => x * grid[axis]! + y * grid[3 + axis]! + z * grid[6 + axis]!) as [number, number, number]
}

/**
 * A look through each pixel is a straight line, so it goes from one cube to the next, and whichever side it last went
 * through is the face that you see. When the part is bent, each slice of it is a little further over than the one before,
 * and the look is moved over by as much whenever it goes from slice to slice.
 *
 * This runs for every pixel of every frame, so the inside of it is plain numbers, with nothing made and thrown away.
 */
function lookAt(piece: Piece, { solid, pose, view, grid, push }: Looking, { marks, near }: Seen) {
  const { size, cubes, pull } = solid
  const over = push.axis
  const { scale, centre: [centreX, centreY] } = view
  const middle = halfHeight(solid, grid) + pose.lift
  const up = [0, 1, 2].reduce((best, axis) => grid[6 + axis]! > grid[6 + best]! ? axis : best)
  const isResting = Math.abs(pose.turn / 120 - Math.round(pose.turn / 120)) < 0.001
  const layersPerCube = scale * RISE / LAYER
  /** How far over each slice is. */
  const shifts = Array.from({ length: size[pull]! }, (_, slice) => push.sign * pose.bend * (slice / Math.max(1, size[pull]! - 1)) ** 2)

  /** From where the part is now to where that bit of it was, before this piece came away. */
  function before(place: [number, number, number], isPlace: boolean): [number, number, number] {
    const was: [number, number, number] = [...place]
    const along = place[pull]! - (isPlace ? piece.hinge[0] + piece.moved[0] : 0)
    const aside = place[over]! - (isPlace ? piece.hinge[1] + piece.moved[1] : 0)
    was[pull] = along * piece.across + aside * piece.down + (isPlace ? piece.hinge[0] : 0)
    was[over] = aside * piece.across - along * piece.down + (isPlace ? piece.hinge[1] : 0)
    return was
  }
  /** Where a look through this pixel is in the piece, as it passes the middle of the part. */
  function through(across: number, down: number): [number, number, number] {
    const [sum, difference] = [(across + 0.5 - centreX) / scale, 2 * ((down + 0.5 - centreY) / scale + RISE * middle)]
    const [one, two, three] = inPart(grid, (sum + difference) / 2, (sum - difference) / 2, 0)
    return before([one + size[0] / 2, two + size[1] / 2, three + size[2] / 2], true)
  }
  const back = before(inPart(grid, EYE[0], EYE[1], EYE[2]), false)
  const light = before(inPart(grid, LIGHT[0], LIGHT[1], LIGHT[2]), false)
  // Of the three sides you can see, the brightest, the next and the last. So however it is turned there are three of them.
  const shining = back.map((towards, axis) => light[axis]! * Math.sign(towards))
  const tones = shining.map(bright => LIT + shining.filter(other => other > bright).length)

  // The box it is all in, with room to bend.
  const low = [0, 0, 0]
  const high = [...size] as [number, number, number]
  low[pull] = piece.from
  high[pull] = piece.to
  low[over]! += Math.min(0, ...shifts)
  high[over]! += Math.max(0, ...shifts)

  const start = through(0, 0)
  const stepX = through(1, 0).map((one, axis) => one - start[axis]!)
  const stepY = through(0, 1).map((one, axis) => one - start[axis]!)
  const from = new Float64Array(3)
  const cube = new Int32Array(3)
  /** How far off the look goes through the next side, each way. */
  const next = new Float64Array(3)

  /** Which cube of its slice the look is in, `far` off, and where it leaves it. */
  function enter(axis: number, far: number) {
    const towards = back[axis]!
    const shift = axis === over ? shifts[cube[pull]!] ?? 0 : 0
    // A hair further on, so that it is in the cube and not on the side of it.
    const place = from[axis]! + towards * (far - 0.0001) - shift
    cube[axis] = Math.floor(place)
    next[axis] = Math.abs(towards) < 0.0001 ? -99 : ((towards > 0 ? cube[axis] : cube[axis] + 1) + shift - from[axis]!) / towards
  }

  for (let down = 0; down < view.height; down++) {
    for (let across = 0; across < view.width; across++) {
      let comesIn = 99
      let goesOut = -99
      let face = 0
      for (let axis = 0; axis < 3; axis++) {
        const place = start[axis]! + stepX[axis]! * across + stepY[axis]! * down
        const towards = back[axis]!
        from[axis] = place
        if (Math.abs(towards) < 0.0001) {
          if (place < low[axis]! || place >= high[axis]!)
            comesIn = -999
          continue
        }
        const one = (low[axis]! - place) / towards
        const other = (high[axis]! - place) / towards
        if (Math.max(one, other) < comesIn) {
          comesIn = Math.max(one, other)
          face = axis
        }
        goesOut = Math.max(goesOut, Math.min(one, other))
      }
      if (comesIn <= goesOut)
        continue
      const index = across + view.width * down
      let far = comesIn
      enter(pull, far)
      for (let axis = 0; axis < 3; axis++) {
        if (axis !== pull)
          enter(axis, far)
      }
      while (far > goesOut) {
        const kind = kindAt(cube[0]!, cube[1]!, cube[2]!)
        if (kind === PLASTIC) {
          mark(index, far, face, false)
          break
        }
        const post = kind === PROP && pose.hasProps ? postAt(far) : null
        if (post) {
          mark(index, post.far, post.face, true)
          break
        }
        face = next[0]! >= next[1]! && next[0]! >= next[2]! ? 0 : next[1]! >= next[2]! ? 1 : 2
        far = next[face]!
        const by = back[face]! > 0 ? -1 : 1
        cube[face]! += by
        next[face]! -= 1 / Math.abs(back[face]!)
        if (face === pull && pose.bend !== 0)
          enter(over, far)
      }
    }
  }

  function kindAt(along: number, across: number, high: number): number {
    if (along < 0 || across < 0 || high < 0 || along >= size[0] || across >= size[1] || high >= size[2])
      return 0
    return cubes[along + size[0] * (across + size[1] * high)]!
  }

  /** A prop is thinner than its cube, and goes all the way up it. Where a look meets it, if it does. */
  function postAt(comesIn: number): { far: number, face: number } | null {
    let far = comesIn
    let leaves = -99
    let face = up
    for (let axis = 0; axis < 3; axis++) {
      const half = axis === up ? 0.5 : POST
      const one = (cube[axis]! + 0.5 - half - from[axis]!) / back[axis]!
      const other = (cube[axis]! + 0.5 + half - from[axis]!) / back[axis]!
      if (Math.max(one, other) < far) {
        far = Math.max(one, other)
        face = axis
      }
      leaves = Math.max(leaves, Math.min(one, other))
    }
    return far > leaves ? { far, face } : null
  }

  function mark(index: number, far: number, face: number, isProp: boolean) {
    if (marks[index] !== NOTHING && near[index]! >= far)
      return
    near[index] = far
    if (isProp) {
      marks[index] = tones[face] === SHADE ? PROP_SHADE : PROP_LIT
      return
    }
    // The layers are level in the world until it is down, and from then on they are part of the part.
    const layer = isResting ? from[up]! + back[up]! * far - (over === up ? shifts[cube[pull]!]! : 0) : middle - pose.lift + far * EYE[2]
    const line = layer * layersPerCube
    const isLine = !(isResting && face === up) && line - Math.floor(line) < 1 / LAYER
    marks[index] = tones[face]! + (isLine ? LINE : 0)
  }
}
