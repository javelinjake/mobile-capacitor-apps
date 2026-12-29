import type { PhotoCar, PhotoCell, PhotoLength, PhotoWidth } from '@ld/brick-car-core'
import type { LabImage } from './colour'
import type { Marks } from './marks'
import { AXLE_PLATES, bandPlates, colourFinish, PALETTE, PHOTO_CAR, placeAxles, PLATE_M, STUD_M, wheelFor, WINDOW_COLOUR } from '@ld/brick-car-core'
import { groupColours, hexToLab } from './colour'
import { fromGroundLine, groundLine } from './marks'

export interface ReadOptions {
  length: PhotoLength
  width: PhotoWidth
  /** Which way the car faces in the picture. */
  facing: 'left' | 'right'
}

const PAINTS = PALETTE.filter(({ id }) => colourFinish(id) === 'plastic').map(({ id, hex }) => ({ id, lab: hexToLab(hex) }))
/** Dark enough to be a window rather than paint. */
const DARK = new Set(['black', 'dark_grey', 'navy', 'grey'])
/** Samples across a square, each way. */
const FINE = 7

/**
 * The paint most like a colour. Hue says the most. A colour in shade gets darker and weaker together, so what counts is
 * how strong it is for how light it is. Between greys there is only light and dark to go by.
 */
export function paintFor([l, a, b]: readonly number[]): string {
  const strong = Math.hypot(a!, b!)
  const vivid = Math.min(1, strong / 25)
  const apart = ({ lab }: { lab: number[] }) => {
    const other = Math.hypot(lab[1]!, lab[2]!)
    // The two hues as arrows of the same length: how far apart are their tips?
    const turn = 2 * (strong * other - a! * lab[1]! - b! * lab[2]!)
    const richness = vivid * 38 * (strong / (l! + 8) - other / (lab[0]! + 8)) + (1 - vivid) * 0.8 * (strong - other)
    return ((l! - lab[0]!) * (0.9 - 0.3 * vivid)) ** 2 + turn + richness ** 2
  }
  return PAINTS.reduce((best, paint) => apart(paint) < apart(best) ? paint : best).id
}

/** Every car pixel's paint. Few paints, each for a whole group of like pixels, so shade and shine do not make patches. */
function paintPixels(image: LabImage, mask: Uint8Array, skip: (pixel: number) => boolean): Map<number, string> {
  const pixels: number[] = []
  mask.forEach((inside, pixel) => {
    if (inside && !skip(pixel))
      pixels.push(pixel)
  })
  const paints = new Map<number, string>()
  for (const { centre, members } of groupColours(image, pixels, 6, 0.45)) {
    // As it looks in the light: the brighter part of the group, without its shine.
    const light = members.map(pixel => image.data[pixel * 3]!).sort((a, b) => a - b)[Math.floor(members.length * 0.75)]!
    const paint = paintFor([light, centre[1], centre[2]])
    for (const pixel of members)
      paints.set(pixel, paint)
  }
  return paints
}

const mostOf = (votes: ReadonlyMap<string, number>) => [...votes].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? null

/** The size of car these wheels would suit: small wheels for its length mean a long car. */
export function guessLength({ frame, wheels }: Marks): PhotoLength {
  const share = (wheels[0].r + wheels[1].r) / 2 / Math.max(1, frame.right - frame.left)
  return share * 12 * STUD_M > 0.185 ? 8 : 12
}

/** Reads a cut-out car on to squares a stud long and a brick high, measured from its wheels. */
export function readSquares(image: LabImage, mask: Uint8Array, marks: Marks, options: ReadOptions): PhotoCar {
  const { width, height } = image
  const { length, facing } = options
  const [left, right] = marks.wheels
  const toCar = groundLine(marks)
  const toPicture = fromGroundLine(marks)

  const onWheel = (x: number, y: number, margin: number) => marks.wheels.some(wheel => Math.hypot(x - wheel.x, y - wheel.y) < wheel.r * margin)

  // The ends of the bodywork along the ground, from the cut-out itself where it can be trusted. Tyres may stick out.
  const ends: number[] = []
  mask.forEach((inside, pixel) => {
    const [x, y] = [pixel % width, Math.floor(pixel / width)]
    if (inside && !onWheel(x, y, 1.12) && toCar(x, y).up > 0)
      ends.push(toCar(x, y).along)
  })
  ends.sort((a, b) => a - b)
  const middle = height / 2
  const base = Math.hypot(right.x - left.x, right.y - left.y)
  const [first, last] = ends.length > 50 ? [ends[Math.floor(ends.length * 0.002)]!, ends[Math.ceil(ends.length * 0.998) - 1]!] : [toCar(marks.frame.left, middle).along, toCar(marks.frame.right, middle).along]
  // Never so short that a wheel would be off the end of it.
  const [from, to] = [Math.min(first, -base * 0.06), Math.max(last, base * 1.06)]
  const stud = Math.max(1, (to - from) / length)
  const plate = stud * PLATE_M / STUD_M

  const paints = paintPixels(image, mask, pixel => onWheel(pixel % width, Math.floor(pixel / width), 1.12))

  /** Null where a wheel is in the way of all of it. */
  const read = (band: number, z: number): PhotoCell | 'hidden' | null => {
    const { from: low, to: high } = bandPlates(band)
    const column = facing === 'left' ? z : length - 1 - z
    const votes = new Map<string, number>()
    let [seen, filled] = [0, 0]
    for (let i = 0; i < FINE; i++) {
      for (let j = 0; j < FINE; j++) {
        const { x, y } = toPicture(from + (column + (i + 0.5) / FINE) * stud, (low + (high - low) * (j + 0.5) / FINE - AXLE_PLATES) * plate)
        const [px, py] = [Math.round(x), Math.round(y)]
        if (px < 0 || py < 0 || px >= width || py >= height || onWheel(px, py, 1.12))
          continue
        seen++
        const paint = paints.get(py * width + px)
        if (paint) {
          filled++
          votes.set(paint, (votes.get(paint) ?? 0) + 1)
        }
      }
    }
    if (seen < FINE * FINE * 0.35)
      return 'hidden'
    const colour = mostOf(votes)
    return colour && filled / seen >= PHOTO_CAR.corner ? { colour, cover: filled / seen } : null
  }

  const raw = Array.from({ length: PHOTO_CAR.maxBands }, (_, band) => Array.from({ length }, (_unused, z) => read(band, z)))
  // Behind a wheel there is car, in the colour of whatever is nearest to it.
  const behind = (band: number, z: number): PhotoCell | null => {
    for (let step = 1; step < length; step++) {
      for (const [b, at] of [[band, z - step], [band, z + step], [band + step, z]] as const) {
        const cell = raw[b]?.[at]
        if (cell && cell !== 'hidden')
          return { colour: cell.colour, cover: 1 }
      }
    }
    return null
  }
  const bands = raw.map((row, band) => row.map((cell, z) => {
    // Down beside the axles there is nothing behind a wheel, and something dark is only the shadow under the car.
    if (band === 0)
      return cell && cell !== 'hidden' && !DARK.has(cell.colour) ? cell : null
    return cell === 'hidden' ? behind(band, z) : cell
  }))
  while (bands.length > 1 && bands.at(-1)!.every(cell => !cell))
    bands.pop()

  const main = mostOf(bands.flat().reduce((votes, cell) => cell ? votes.set(cell.colour, (votes.get(cell.colour) ?? 0) + 1) : votes, new Map<string, number>()))
  const windowed = bands.map((row, band) => row.map((cell, z) => {
    const above = bands[band + 1]?.[z]
    const isWindow = cell && band >= 3 && above && DARK.has(cell.colour) && cell.colour !== main && above.colour !== cell.colour
    return isWindow ? { ...cell, colour: WINDOW_COLOUR } : cell
  }))

  const column = (along: number) => (along - from) / stud - 0.5
  const [frontAt, rearAt] = facing === 'left' ? [column(0), column(base)] : [length - 1 - column(base), length - 1 - column(0)]
  const [front, rear] = facing === 'left' ? [left, right] : [right, left]
  const wheel = (r: number) => {
    const metres = r / stud * STUD_M
    return wheelFor(metres, metres > 0.165)
  }
  return {
    length,
    bands: windowed,
    ...placeAxles(frontAt, rearAt, length),
    width: options.width,
    wheels: { front: wheel(front.r), rear: wheel(rear.r), colour: hubColour(image, marks) },
  }
}

/** The colour of the middle of the wheels: its brighter part, as the rest is gaps. Plain grey is taken for metal. */
function hubColour({ data, width, height }: LabImage, { wheels }: Marks): string {
  const seen: number[] = []
  for (const { x, y, r } of wheels) {
    for (let dy = -r * 0.5; dy <= r * 0.5; dy++) {
      for (let dx = -r * 0.5; dx <= r * 0.5; dx++) {
        const [px, py] = [Math.round(x + dx), Math.round(y + dy)]
        if (px >= 0 && py >= 0 && px < width && py < height)
          seen.push((py * width + px) * 3)
      }
    }
  }
  const lit = seen.sort((a, b) => data[a]! - data[b]!).slice(Math.floor(seen.length * 0.55), Math.ceil(seen.length * 0.9))
  const paint = lit.length > 0 ? paintFor([0, 1, 2].map(axis => lit.reduce((sum, at) => sum + data[at + axis]!, 0) / lit.length)) : 'grey'
  return paint === 'grey' || paint === 'dark_grey' ? 'chrome' : paint
}
