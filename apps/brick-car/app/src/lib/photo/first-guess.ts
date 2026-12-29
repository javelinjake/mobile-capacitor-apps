import type { LabImage } from './colour'
import type { Circle, Marks } from './marks'
import { cutOut } from './cut-out'

/** Marks for a picture nothing is known about: a car side on usually fills most of it. */
export function plainMarks(width: number, height: number): Marks {
  const long = Math.min(width * 0.76, height * 1.6)
  const r = long * 0.1
  const y = height * 0.64
  return {
    frame: { left: (width - long) / 2, right: (width + long) / 2, top: y - long * 0.32, bottom: y + r },
    wheels: [{ x: width / 2 - long * 0.28, y, r }, { x: width / 2 + long * 0.28, y, r }],
  }
}

interface Ring extends Circle {
  score: number
}

const TURNS = Array.from({ length: 20 }, (_, i) => [Math.cos(i / 20 * Math.PI * 2), Math.sin(i / 20 * Math.PI * 2)] as const)
/** Under the car's body, where there is floor beside the tyre. */
const LOW = TURNS.filter(([, sin]) => sin > 0.2)

/** Everything that looks like a tyre: an evenly dark ring with something lighter under it. */
function findRings({ data, width, height }: LabImage): Ring[] {
  const light = (x: number, y: number) => data[(Math.min(height - 1, Math.max(0, Math.round(y))) * width + Math.min(width - 1, Math.max(0, Math.round(x)))) * 3]!
  const rings: Ring[] = []
  for (let r = width * 0.035; r <= width * 0.17; r *= 1.09) {
    const step = Math.max(1, r / 7)
    for (let y = height * 0.3; y < height - r * 0.8; y += step) {
      for (let x = r; x < width - r; x += step) {
        let [sum, squares] = [0, 0]
        for (const [cos, sin] of TURNS) {
          const value = light(x + cos * r * 0.85, y + sin * r * 0.85)
          sum += value
          squares += value * value
        }
        const dark = sum / TURNS.length
        if (dark > 42)
          continue
        const uneven = Math.sqrt(Math.max(0, squares / TURNS.length - dark * dark))
        const floor = LOW.reduce((total, [cos, sin]) => total + light(x + cos * r * 1.2, y + sin * r * 1.2), 0) / LOW.length
        const hub = (light(x, y) + light(x + r * 0.35, y) + light(x - r * 0.35, y) + light(x, y + r * 0.35) + light(x, y - r * 0.35)) / 5
        const score = Math.min(35, floor - dark) + (40 - dark) * 0.5 - uneven * 1.6 + Math.min(20, Math.max(0, hub - dark)) * 0.6
        if (score > 12)
          rings.push({ x, y, r, score })
      }
    }
  }
  return rings.sort((a, b) => b.score - a.score).slice(0, 260)
}

/** The two rings most like the wheels of one car: level, alike, and a sensible way apart. */
function findPair(rings: readonly Ring[]): [Ring, Ring] | null {
  let best: { pair: [Ring, Ring], score: number } | null = null
  for (const a of rings) {
    for (const b of rings) {
      const base = b.x - a.x
      const r = (a.r + b.r) / 2
      if (base < r * 2.3 || base > r * 11)
        continue
      const score = a.score + b.score - 160 * Math.abs(b.y - a.y) / base - 45 * Math.abs(a.r - b.r) / r + base * 0.12 + r * 0.6
      if (!best || score > best.score)
        best = { pair: [a, b], score }
    }
  }
  return best?.pair ?? null
}

/** A first guess at where the car and its wheels are, for the player to put right. */
export function guessMarks(image: LabImage): Marks {
  const { width, height } = image
  const pair = findPair(findRings(image))
  if (!pair)
    return plainMarks(width, height)
  const wheels = pair.map(({ x, y, r }) => ({ x, y, r })) as [Circle, Circle]
  const base = wheels[1].x - wheels[0].x
  const bottom = Math.min(height - 1, Math.max(...wheels.map(({ y, r }) => y + r)))
  // A box surely big enough, then the car found in it, then a box that fits.
  const big: Marks = {
    frame: { left: Math.max(2, wheels[0].x - base * 0.42 - wheels[0].r), right: Math.min(width - 3, wheels[1].x + base * 0.42 + wheels[1].r), top: Math.max(2, wheels[0].y - base * 0.85), bottom },
    wheels,
  }
  const mask = cutOut(image, big)
  const [columns, rows] = [new Uint32Array(width), new Uint32Array(height)]
  mask.forEach((inside, pixel) => {
    columns[pixel % width]! += inside
    rows[Math.floor(pixel / width)]! += inside
  })
  const [left, right, top] = [columns.findIndex(count => count > 1), columns.findLastIndex(count => count > 1), rows.findIndex(count => count > 1)]
  const spare = base * 0.03
  return {
    frame: { left: Math.max(0, Math.min(left, wheels[0].x - wheels[0].r) - spare), right: Math.min(width - 1, Math.max(right, wheels[1].x + wheels[1].r) + spare), top: Math.max(0, top - spare), bottom },
    wheels,
  }
}

/** A car's bonnet is lower than its back more often than not. */
export function guessFacing(mask: Uint8Array, width: number, marks: Marks): 'left' | 'right' {
  const { left, right } = marks.frame
  const tops = (from: number, to: number) => {
    let [sum, columns] = [0, 0]
    for (let x = Math.round(from); x < to; x++) {
      for (let i = x; i < mask.length; i += width) {
        if (mask[i]) {
          sum += Math.floor(i / width)
          columns++
          break
        }
      }
    }
    return columns > 0 ? sum / columns : 0
  }
  const third = (right - left) * 0.3
  return tops(left, left + third) >= tops(right - third, right) ? 'left' : 'right'
}
