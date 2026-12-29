/**
 * Splits a grid of pixels into two sides where it costs least. Each pixel has a price for being on either side, and
 * each pair of neighbours a price for being on different sides. (Dinic's maximum flow, on the grid itself.)
 */
export interface CutProblem {
  width: number
  height: number
  /** What it costs each pixel to be left out, and to be in. */
  ifOut: Float32Array
  ifIn: Float32Array
  /** What it costs to part a pixel from the one right, below, below right and below left of it. */
  joins: readonly [Float32Array, Float32Array, Float32Array, Float32Array]
}

const EPSILON = 1e-4

/** 1 for every pixel that is in. */
export function minCut({ width, height, ifOut, ifIn, joins }: CutProblem): Uint8Array {
  const count = width * height
  // Eight ways out of each pixel, each opposite its partner: way ^ 1 leads back.
  const steps = [1, -1, width, -width, width + 1, -width - 1, width - 1, -width + 1]
  const room = steps.map(() => new Float32Array(count))
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x
      const link = (way: number, join: Float32Array) => {
        room[way]![i] = join[i]!
        room[way + 1]![i + steps[way]!] = join[i]!
      }
      if (x + 1 < width)
        link(0, joins[0])
      if (y + 1 < height)
        link(2, joins[1])
      if (x + 1 < width && y + 1 < height)
        link(4, joins[2])
      if (x > 0 && y + 1 < height)
        link(6, joins[3])
    }
  }
  // Flow straight from one side to the other through a pixel is settled at once: only the difference is left.
  const source = new Float32Array(count)
  const sink = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    const least = Math.min(ifOut[i]!, ifIn[i]!)
    source[i] = ifOut[i]! - least
    sink[i] = ifIn[i]! - least
  }

  const level = new Int32Array(count)
  const queue = new Int32Array(count)
  const next = new Uint8Array(count)
  const path = new Int32Array(count)
  const ways = new Uint8Array(count)

  const layer = () => {
    level.fill(-1)
    let [head, tail] = [0, 0]
    let reached = false
    for (let i = 0; i < count; i++) {
      if (source[i]! > EPSILON) {
        level[i] = 0
        queue[tail++] = i
      }
    }
    while (head < tail) {
      const i = queue[head++]!
      if (sink[i]! > EPSILON)
        reached = true
      for (let way = 0; way < 8; way++) {
        const other = i + steps[way]!
        if (room[way]![i]! > EPSILON && level[other] === -1) {
          level[other] = level[i]! + 1
          queue[tail++] = other
        }
      }
    }
    return reached
  }

  while (layer()) {
    next.fill(0)
    for (let start = 0; start < count; start++) {
      while (level[start] === 0 && source[start]! > EPSILON) {
        // Walk downhill to a pixel that can drain, stepping back out of dead ends.
        let depth = 0
        path[0] = start
        let drained = false
        for (;;) {
          const i = path[depth]!
          if (sink[i]! > EPSILON) {
            drained = true
            break
          }
          let moved = false
          while (next[i]! < 8) {
            const way = next[i]!
            const other = i + steps[way]!
            if (room[way]![i]! > EPSILON && level[other] === level[i]! + 1) {
              ways[depth] = way
              path[++depth] = other
              moved = true
              break
            }
            next[i]!++
          }
          if (moved)
            continue
          if (depth === 0)
            break
          depth--
          next[path[depth]!]!++
        }
        if (!drained)
          break
        const end = path[depth]!
        let flow = Math.min(source[start]!, sink[end]!)
        for (let step = 0; step < depth; step++)
          flow = Math.min(flow, room[ways[step]!]![path[step]!]!)
        source[start]! -= flow
        sink[end]! -= flow
        for (let step = 0; step < depth; step++) {
          const way = ways[step]!
          room[way]![path[step]!]! -= flow
          room[way ^ 1]![path[step + 1]!]! += flow
        }
      }
    }
  }
  // Whatever can still be reached from the source is in.
  return Uint8Array.from(level, value => value >= 0 ? 1 : 0)
}
