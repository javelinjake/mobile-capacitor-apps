import type { LabImage } from './colour'
import type { Marks } from './marks'
import { groupColours } from './colour'
import { groundLine } from './marks'
import { minCut } from './min-cut'

/** What one side's colours are like: a few kinds, each with its spread and its share. */
type Mixture = Array<{ centre: number[], spread: number[], share: number }>

function mixtureOf(image: LabImage, pixels: readonly number[], kinds: number): Mixture {
  return groupColours(image, pixels, kinds).map(({ centre, members }) => {
    const spread = [0, 1, 2].map((axis) => {
      const sum = members.reduce((total, pixel) => total + (image.data[pixel * 3 + axis]! - centre[axis]!) ** 2, 0)
      // Never so narrow that a little noise looks like something else altogether.
      return Math.max(6, sum / members.length)
    })
    return { centre, spread, share: members.length / pixels.length }
  })
}

/**
 * A colour found on neither side is far more likely to be car: there is a whole picture of background to have seen it
 * in, and the car has only been seen in part.
 */
const UNSEEN = { car: 4e-6, rest: 1e-7 }

/** How unlike a mixture a pixel is: small is a good match. */
function unlike(mixture: Mixture, data: Float32Array, pixel: number, unseen: number) {
  let likely = unseen
  for (const { centre, spread, share } of mixture) {
    let sum = 0
    let size = 1
    for (let axis = 0; axis < 3; axis++) {
      sum += (data[pixel * 3 + axis]! - centre[axis]!) ** 2 / spread[axis]!
      size *= spread[axis]!
    }
    likely += share * Math.exp(-0.5 * sum) / Math.sqrt(size)
  }
  return -Math.log(likely)
}

/**
 * Between the wheels and just above them there is nearly always car, less surely the higher up. Between them and near
 * the ground there is nearly always a gap, with a shadow in it that can look like car. All in shares of the wheelbase,
 * but for `radii`: how far up in wheel radii.
 */
function leaning(along: number, up: number, radii: number) {
  const over = along > -0.15 && along < 1.15 ? 1 : 0.3
  return radii < -0.35 ? -3 : up < 0 ? 0 : over * 3 * Math.max(0, 1 - Math.max(0, up - 0.2) / 0.35)
}

/** How strongly neighbours stick together: strongly where they look the same, hardly at all across an edge. */
function joinsOf({ data, width, height }: LabImage, strength: number): [Float32Array, Float32Array, Float32Array, Float32Array] {
  const steps = [1, width, width + 1, width - 1]
  const inside = (x: number, y: number, way: number) => (way === 1 || (way === 3 ? x > 0 : x + 1 < width)) && (way === 0 || y + 1 < height)
  const gap = (i: number, j: number) => (data[i * 3]! - data[j * 3]!) ** 2 + (data[i * 3 + 1]! - data[j * 3 + 1]!) ** 2 + (data[i * 3 + 2]! - data[j * 3 + 2]!) ** 2
  let [total, pairs] = [0, 0]
  for (let y = 0; y < height; y++) {
    for (let x = 0; x + 1 < width; x++) {
      total += gap(y * width + x, y * width + x + 1)
      pairs++
    }
  }
  const beta = pairs / (2 * Math.max(total, 1e-6))
  const joins = steps.map(() => new Float32Array(width * height)) as [Float32Array, Float32Array, Float32Array, Float32Array]
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x
      for (let way = 0; way < 4; way++) {
        if (inside(x, y, way))
          joins[way as 0]![i] = strength / (way > 1 ? Math.SQRT2 : 1) * Math.exp(-beta * gap(i, i + steps[way]!))
      }
    }
  }
  return joins
}

/** The biggest patch, and any others at least a tenth its size: a wing on thin posts can be on its own. */
function mainPatches(mask: Uint8Array, width: number): Uint8Array {
  const label = new Int32Array(mask.length)
  const sizes = [0]
  const stack: number[] = []
  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || label[start])
      continue
    const id = sizes.length
    sizes.push(0)
    stack.push(start)
    label[start] = id
    while (stack.length > 0) {
      const i = stack.pop()!
      sizes[id]!++
      const x = i % width
      for (const other of [x > 0 ? i - 1 : -1, x + 1 < width ? i + 1 : -1, i - width, i + width]) {
        if (other >= 0 && other < mask.length && mask[other] && !label[other]) {
          label[other] = id
          stack.push(other)
        }
      }
    }
  }
  const biggest = Math.max(...sizes)
  return Uint8Array.from(label, id => id > 0 && sizes[id]! >= biggest * 0.1 ? 1 : 0)
}

/**
 * Finds which pixels are the car. The player has said where it is and where its wheels are: outside the frame and under
 * the ground is certainly not car, the wheels certainly are. The rest is worked out from the colours of each, and the
 * edges between them, over a few rounds that each learn from the last (the method known as GrabCut).
 */
export function cutOut(image: LabImage, marks: Marks): Uint8Array {
  const { width, height, data } = image
  const { frame, wheels } = marks
  const count = width * height
  // 0 is certainly not car, 1 probably not, 2 probably is, 3 certainly is.
  const guess = new Uint8Array(count)
  // How much each pixel leans to being car from where it is alone.
  const lean = new Float32Array(count)
  const ground = groundLine(marks)
  const [a, b] = wheels
  const base = Math.hypot(b.x - a.x, b.y - a.y)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (x < frame.left || x > frame.right || y < frame.top || y > frame.bottom)
        continue
      const { along, up } = ground(x, y)
      const wheel = wheels.some(({ x: wx, y: wy, r }) => Math.hypot(x - wx, y - wy) < r * 0.9)
      lean[y * width + x] = leaning(along / base, up / base, up / a.r)
      if (wheel)
        guess[y * width + x] = 3
      else if (up < -Math.max(a.r, b.r))
        continue
      else
        guess[y * width + x] = along > 0 && along < base && up > a.r * 0.3 && up < a.r * 0.3 + base * 0.16 ? 2 : 1
    }
  }

  const joins = joinsOf(image, 40)
  let mask = Uint8Array.from(guess, value => value >= 2 ? 1 : 0)
  for (let round = 0; round < 3; round++) {
    const [inside, outside]: [number[], number[]] = [[], []]
    for (let i = 0; i < count; i++) {
      // In the first round, what is in the frame but not surely car teaches nothing.
      if (mask[i])
        inside.push(i)
      else if (round > 0 || guess[i] === 0)
        outside.push(i)
    }
    const [car, rest] = [mixtureOf(image, inside, 6), mixtureOf(image, outside, 7)]
    if (car.length === 0 || rest.length === 0)
      break
    const ifOut = new Float32Array(count)
    const ifIn = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      if (guess[i] === 0) {
        ifIn[i] = 1e4
      }
      else if (guess[i] === 3) {
        ifOut[i] = 1e4
      }
      else {
        ifOut[i] = unlike(rest, data, i, UNSEEN.rest) + lean[i]!
        ifIn[i] = unlike(car, data, i, UNSEEN.car)
        const least = Math.min(ifOut[i]!, ifIn[i]!)
        ifOut[i]! -= least
        ifIn[i]! -= least
      }
    }
    mask = minCut({ width, height, ifOut, ifIn, joins }) as Uint8Array<ArrayBuffer>
  }
  return mainPatches(mask, width)
}
