import type { Lay, WayFacts } from '@ld/little-fixing-core'
import type { Pose, Seen, View } from './see'
import type { Solid } from './solid'
import type { Brush } from '@/world/art/paint'
import { STUFF } from '@/world/art/mat/carve'
import { BED } from '@/world/art/mat/paints'
import { box, CREAM, PLUM, YELLOW } from '@/world/art/paint'
import { modelOf } from './models'
import { START } from './motion'
import { FACE, halfHeight, LINE, LIT, look, newSeen, NOTHING, PROP_LIT, PROP_SHADE, RISE, SHADE, turned } from './see'
import { propped, solidOf, tipOf, upOf } from './solid'

/**
 * A part on a printer’s bed, seen from above and to one side, made of layers you can count. It turns, it bends, and it
 * comes apart. The arrow is the way it gets pulled.
 */

const LAYS: readonly Lay[] = ['flat', 'side', 'standing']
const PLASTIC = STUFF.red
/** Cubes from the middle of the bed to its edge, and from one line on it to the next. */
const BED_REACH = 19
const BED_RULE = 6
const BED_THICK = 4
/** The arrow, in pixels: as long as there is room for, but never so short that it is not one. */
const ARROW = { longest: 24, shortest: 16, head: 9 } as const
const MARGIN = 6

/** What each mark is painted. A line between two layers is a shade darker than the face it is on. */
const COLOURS: Record<number, string> = {
  [LIT]: PLASTIC[0],
  [FACE]: PLASTIC[1],
  [SHADE]: PLASTIC[2],
  [LIT + LINE]: PLASTIC[1],
  [FACE + LINE]: PLASTIC[2],
  [SHADE + LINE]: PLASTIC[3],
  [PROP_LIT]: STUFF.ivory[1],
  [PROP_SHADE]: STUFF.ivory[2],
}

const number = (hex: string) => [1, 3, 5].map(start => Number.parseInt(hex.slice(start, start + 2), 16)) as [number, number, number]
const INKS = new Map([...Object.entries(COLOURS).map(([mark, hex]) => [Number(mark), number(hex)] as const)])
const DARK = number(PLUM)

export interface WayPlan {
  solid: Solid
  /** One with its props on, for whichever way wants them. */
  onProps: Solid
  view: View
}

/** Where everything goes, and how big, so that it fits whichever way up it is and never changes size as it turns. */
export function planWay(width: number, height: number, part: string, way: WayFacts): WayPlan {
  const solid = solidOf(modelOf(part), way)
  // In the air to begin with, and then down on the bed each of the three ways. It is lowest, as well as widest, lying down.
  const boxes = [boundsOf(solid, START.turn, START.lift), ...[0, 120, 240].map(turn => boundsOf(solid, turn, 0))]
  const across = Math.max(...boxes.map(({ left, right }) => Math.max(-left, right))) * 2
  const [above, below] = [Math.max(...boxes.map(({ up }) => up)), Math.max(...boxes.map(({ down }) => down))]
  const scale = Math.max(0.8, Math.min((width - MARGIN * 2) / across, (height - MARGIN * 2) / (above + below), 4.5))
  const spare = height - (above + below) * scale
  return {
    solid,
    onProps: propped(solid, LAYS.find(lay => upOf(lay) === solid.props)!),
    view: { width, height, scale, centre: [Math.round(width / 2), Math.round(spare / 2 + above * scale)] },
  }
}

/** How far a part laid like that reaches from the middle of the bed, in cubes across, with room for its arrow. */
function boundsOf(solid: Solid, turn: number, lift: number) {
  const grid = turned(turn)
  const half = halfHeight(solid, grid) + lift
  const corners = [-0.5, 0.5].flatMap(one => [-0.5, 0.5].flatMap(two => [-0.5, 0.5].map(three => [one * solid.size[0], two * solid.size[1], three * solid.size[2]] as const)))
  const places = corners.map(corner => onScreen(grid, half, corner))
  const [tip, end] = arrowOf(solid, grid, half)
  const xs = [...places, tip, end].map(([x]) => x)
  const ys = [...places, tip, end].map(([, y]) => y)
  return { left: Math.min(...xs), right: Math.max(...xs), up: -Math.min(...ys), down: Math.max(...ys) }
}

type Place = readonly [x: number, y: number]

/** Where a place in the part is on the screen, in cubes from the middle of the bed. */
function onScreen(grid: readonly number[], middle: number, [along, across, up]: readonly [number, number, number]): Place {
  const [x, y, z] = [0, 3, 6].map(row => grid[row]! * along + grid[row + 1]! * across + grid[row + 2]! * up) as [number, number, number]
  return [x + y, (x - y) / 2 - (z + middle) * RISE]
}

/** From just off the end of the part, where its tip is, to the point of the arrow. */
function arrowOf(solid: Solid, grid: readonly number[], middle: number): readonly [Place, Place] {
  const along = [0, 0, 0] as [number, number, number]
  along[solid.props] = tipOf(solid) - solid.size[solid.props]! / 2
  const half = solid.size[solid.pull]! / 2
  along[solid.pull] = half + 1.2
  const from = onScreen(grid, middle, along)
  along[solid.pull] = half + 8.8
  return [from, onScreen(grid, middle, along)]
}

/** The middle of where it came apart. */
function crackOf(solid: Solid, grid: readonly number[], middle: number, crack: number): Place {
  const along = [0, 0, 0] as [number, number, number]
  along[solid.pull] = crack - solid.size[solid.pull]! / 2
  return onScreen(grid, middle, along)
}

export interface WayPainter {
  paint: (brush: Brush, pose: Pose, arrowOut: number) => void
}

export function createWayPainter(plan: WayPlan): WayPainter {
  const { solid, onProps, view } = plan
  const { width, height, scale, centre: [centreX, centreY] } = view
  const seen = newSeen(view)
  const bed = paintBed(view)
  let image: ImageData | null = null

  return {
    paint(brush, pose, arrowOut) {
      image ??= brush.createImageData(width, height)
      const pixels = image.data
      const grid = turned(pose.turn)
      const middle = halfHeight(solid, grid) + pose.lift
      seen.marks.fill(NOTHING)
      look(pose.hasProps ? onProps : solid, pose, view, seen)
      pixels.set(bed)
      castShadow(solid, grid, view, pixels)
      ink(seen, view, pixels)
      brush.putImageData(image, 0, 0)
      const at = ([x, y]: Place): Place => [centreX + x * scale, centreY + y * scale]
      if (pose.broken)
        return paintPing(brush, at(crackOf(solid, grid, middle, pose.broken.at)), solid.size[solid.pull]! * scale * 0.42)
      const [from, to] = arrowOf(solid, grid, middle)
      if (pose.bend === 0)
        paintArrow(brush, at(from), at(to), arrowOut)
    },
  }
}

/** The bed, from its nearest corner to its furthest. */
function paintBed({ width, height, scale, centre: [centreX, centreY] }: View): Uint8ClampedArray {
  const pixels = new Uint8ClampedArray(width * height * 4)
  const colours = { lit: number(BED.lit), face: number(BED.face), rule: number(BED.rule), edge: number(BED.shade), under: number(BED.shade) }
  const isOn = (x: number, y: number) => {
    const [sum, difference] = [(x + 0.5 - centreX) / scale, 2 * (y + 0.5 - centreY) / scale]
    return { across: (sum + difference) / 2, back: (sum - difference) / 2 }
  }
  const isBed = (x: number, y: number) => {
    const { across, back } = isOn(x, y)
    return Math.abs(across) <= BED_REACH && Math.abs(back) <= BED_REACH
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = (x + width * y) * 4
      if (isBed(x, y)) {
        const { across, back } = isOn(x, y)
        const isRule = [across, back].some(one => Math.abs(one / BED_RULE - Math.round(one / BED_RULE)) * BED_RULE * scale < 0.72)
        const isEdge = !isBed(x, y - 1)
        put(pixels, index, isEdge ? colours.lit : isRule ? colours.rule : colours.face)
      }
      else if (Array.from({ length: BED_THICK }, (_, up) => up + 1).some(up => isBed(x, y - up))) {
        put(pixels, index, isBed(x, y - BED_THICK) && !isBed(x, y - BED_THICK + 1) ? DARK : colours.edge)
      }
      else if (isBed(x, y + 1) || Array.from({ length: BED_THICK + 1 }, (_, up) => up + 1).some(up => isBed(x, y - up))) {
        put(pixels, index, DARK)
      }
    }
  }
  return pixels
}

function put(pixels: Uint8ClampedArray, index: number, [red, green, blue]: readonly [number, number, number]) {
  pixels[index] = red
  pixels[index + 1] = green
  pixels[index + 2] = blue
  pixels[index + 3] = 255
}

/** Straight down, on whatever bed there is. */
function castShadow(solid: Solid, grid: readonly number[], { width, height, scale, centre: [centreX, centreY] }: View, pixels: Uint8ClampedArray) {
  const { size } = solid
  const reach = Math.hypot(...size) / 2 * scale * 1.5
  const dark = number(BED.shade)
  for (let y = Math.max(0, Math.floor(centreY - reach)); y < Math.min(height, centreY + reach); y++) {
    for (let x = Math.max(0, Math.floor(centreX - reach)); x < Math.min(width, centreX + reach); x++) {
      const index = (x + width * y) * 4
      if (pixels[index + 3] === 0)
        continue
      const [sum, difference] = [(x + 0.5 - centreX) / scale, 2 * (y + 0.5 - centreY) / scale]
      const [worldX, worldY] = [(sum + difference) / 2, (sum - difference) / 2]
      // The whole of its box is near enough, and it is what a soft shadow looks like.
      const isUnder = passesThrough(size, grid, worldX, worldY)
      if (isUnder)
        put(pixels, index, dark)
    }
  }
}

/** Whether a line straight up from here goes through the box the part would come in. */
function passesThrough(size: Solid['size'], grid: readonly number[], x: number, y: number): boolean {
  let [low, high] = [-99, 99]
  for (let axis = 0; axis < 3; axis++) {
    const [start, slope, half] = [x * grid[axis]! + y * grid[3 + axis]!, grid[6 + axis]!, size[axis]! / 2]
    if (Math.abs(slope) < 0.0001) {
      if (Math.abs(start) > half)
        return false
      continue
    }
    const [one, other] = [(-half - start) / slope, (half - start) / slope]
    low = Math.max(low, Math.min(one, other))
    high = Math.min(high, Math.max(one, other))
  }
  return low < high
}

/** Its colours, with a plum line round it and wherever one bit of it is in front of another. */
function ink({ marks, near }: Seen, { width, height }: View, pixels: Uint8ClampedArray) {
  const markAt = (x: number, y: number) => x < 0 || y < 0 || x >= width || y >= height ? NOTHING : marks[x + width * y]!
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = x + width * y
      const mark = marks[index]!
      if (mark !== NOTHING) {
        const isBehind = [index - 1, index + 1, index - width, index + width].some(beside => marks[beside] && near[beside]! - near[index]! > 2.6)
        put(pixels, index * 4, isBehind ? DARK : INKS.get(mark)!)
      }
      else if (markAt(x - 1, y) || markAt(x + 1, y) || markAt(x, y - 1) || markAt(x, y + 1)) {
        put(pixels, index * 4, DARK)
      }
    }
  }
}

/** A fat yellow arrow with a plum line round it, a pixel or two further out each time it nods. */
function paintArrow(brush: Brush, [fromX, fromY]: Place, [toX, toY]: Place, out: number) {
  const long = Math.hypot(toX - fromX, toY - fromY)
  if (long < 3)
    return
  const [x, y] = [(toX - fromX) / long, (toY - fromY) / long]
  const full = Math.max(ARROW.shortest, Math.min(long, ARROW.longest))
  const isIn = (across: number, down: number, grown: number) => {
    const [along, aside] = [(across - fromX) * x + (down - fromY) * y - out, Math.abs((down - fromY) * x - (across - fromX) * y)]
    const head = full - ARROW.head
    return (along >= -grown && along <= head + grown && aside <= 2.5 + grown) || (along >= head - grown && along <= full + grown * 1.6 && aside <= (full - along) * 0.85 + grown * 1.3)
  }
  const [left, right] = [Math.floor(Math.min(fromX, toX) - 12), Math.ceil(Math.max(fromX, toX) + 12)]
  const [top, bottom] = [Math.floor(Math.min(fromY, toY) - 12), Math.ceil(Math.max(fromY, toY) + 12)]
  for (let down = top; down <= bottom; down++) {
    for (let across = left; across <= right; across++) {
      if (isIn(across + 0.5, down + 0.5, 0))
        box(brush, isIn(across + 0.5, down + 1.5, 0) ? YELLOW : STUFF.brass[2], across, down, 1, 1)
      else if (isIn(across + 0.5, down + 0.5, 1.2))
        box(brush, PLUM, across, down, 1, 1)
    }
  }
}

/** Short lines flying out from where it went, on both sides of it, as you would draw a noise. */
const PING = [-2.75, -2.95, 3.05, 2.8, -0.1, 0.1, 0.3, -0.35] as const
function paintPing(brush: Brush, [x, y]: Place, out: number) {
  const lines = PING.map((angle, index) => ({ across: Math.cos(angle), down: Math.sin(angle), from: out + (index % 2) * 3, long: index % 2 ? 6 : 9 }))
  for (const [colour, thick] of [[PLUM, 4], [CREAM, 2]] as const) {
    for (const { across, down, from, long } of lines) {
      const grown = thick === 4 ? 1 : 0
      for (let step = -grown; step < long + grown; step++)
        box(brush, colour, Math.round(x + across * (from + step) - thick / 2), Math.round(y + down * (from + step) - thick / 2), thick, thick)
    }
  }
}
