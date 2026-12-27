import type { Rng } from '@ld/utils/random/rng'
import type { PlanDrawing, Shape, Top, Tower } from './look'

/*
 * The plans a castle is built to. Each is drawn by hand to look right, and then given its own towers, tops, heights and
 * small wanderings, so no two goes match and none of them comes out as a muddle. Keep every tower inside the castle's
 * circle, and the keep the tallest: `castle.spec.ts` checks both.
 */
interface Plan { name: string, draw: (rng: Rng) => PlanDrawing }

const between = (rng: Rng, low: number, high: number) => low + rng.next() * (high - low)
/** Either way by up to this much. */
const about = (rng: Rng, middle: number, by: number) => between(rng, middle - by, middle + by)
const SIDES: readonly (readonly [number, number])[] = [[0, 1], [1, 2], [2, 3], [3, 0]]
const ring = () => SIDES.map(([a, b]): [number, number] => [a, b])

const BUCKETS: readonly (readonly [Shape, Top])[] = [
  ['round', 'battlements'],
  ['round', 'battlements'],
  ['round', 'cone'],
  ['round', 'flat'],
  ['square', 'battlements'],
  ['square', 'flat'],
  ['six', 'battlements'],
  ['round', 'dome'],
]

/** Four towers out of the same bucket, a little different in height as they always are. */
function fromOneBucket(rng: Rng, places: readonly (readonly [number, number])[], { r = [0.19, 0.23], height = [0.46, 0.62] }: { r?: [number, number], height?: [number, number] } = {}): Tower[] {
  const [shape, top] = rng.pick(BUCKETS)
  const size = between(rng, ...r)
  const tall = between(rng, ...height)
  return places.map(([x, y]) => ({ x: about(rng, x, 0.025), y: about(rng, y, 0.025), r: size, height: about(rng, tall, 0.04), shape, top, turn: about(rng, 0, 0.12) }))
}

const tier = (r: number, height: number, shape: Shape, top: Top, x = 0, y = 0, turn = 0): Tower => ({ x, y, r, height, shape, top, turn })

/** Four towers at the corners and a keep in the middle: the one everybody draws. */
function square(rng: Rng): PlanDrawing {
  const towers = fromOneBucket(rng, [[-0.62, -0.56], [0.62, -0.56], [0.62, 0.56], [-0.62, 0.56]])
  const shape = rng.pick(['round', 'square', 'six'] as const)
  return { towers, keep: [tier(0.35, 0.72, shape, 'battlements'), tier(0.19, 1.05, 'round', rng.pick(['battlements', 'cone'] as const))], walls: ring(), wallHeight: between(rng, 0.24, 0.32) }
}

/** The same turned on its corner. */
function diamond(rng: Rng): PlanDrawing {
  const towers = fromOneBucket(rng, [[0, -0.72], [0.74, 0], [0, 0.72], [-0.74, 0]])
  return { towers, keep: [tier(0.34, 0.62, 'square', 'battlements', 0, -0.02, Math.PI / 4), tier(0.21, 0.98, 'square', rng.pick(['battlements', 'flat'] as const), 0, -0.02, Math.PI / 4)], walls: ring(), wallHeight: between(rng, 0.22, 0.3) }
}

/** An arc of towers facing the sea, with the keep behind them. */
function crescent(rng: Rng): PlanDrawing {
  const towers = fromOneBucket(rng, [[-0.74, 0.12], [-0.42, -0.56], [0.42, -0.56], [0.74, 0.12]], { height: [0.42, 0.56] })
  const y = 0.24
  return {
    towers,
    keep: [tier(0.42, 0.42, 'round', 'flat', 0, y), tier(0.29, 0.8, 'round', 'battlements', 0, y), tier(0.14, 1.1, 'round', rng.pick(['cone', 'battlements'] as const), 0, y)],
    walls: [[0, 1], [1, 2], [2, 3], [0, -1], [3, -1]],
    wallHeight: between(rng, 0.22, 0.3),
  }
}

/** Upturned buckets, each smaller than the one below, and a turret at each corner. */
function cake(rng: Rng): PlanDrawing {
  const towers = fromOneBucket(rng, [[-0.66, -0.52], [0.66, -0.52], [0.66, 0.54], [-0.66, 0.54]], { r: [0.15, 0.18], height: [0.32, 0.42] })
  const shape = rng.pick(['round', 'round', 'six'] as const)
  return { towers, keep: [tier(0.56, 0.34, shape, 'flat'), tier(0.39, 0.64, shape, 'battlements'), tier(0.21, 1.02, shape, rng.pick(['dome', 'battlements', 'cone'] as const))], walls: [], wallHeight: 0 }
}

/** Wet sand dripped through the fingers into spires. */
function drips(rng: Rng): PlanDrawing {
  const places = [[-0.6, -0.42], [0.52, -0.54], [0.66, 0.4], [-0.5, 0.56]] as const
  const towers = places.map(([x, y]) => ({ ...tier(between(rng, 0.24, 0.3), between(rng, 0.5, 0.78), 'round', 'drips', about(rng, x, 0.05), about(rng, y, 0.05)) }))
  return { towers, keep: [tier(0.5, 0.74, 'round', 'drips', -0.06, 0.03), tier(0.3, 1.16, 'round', 'drips', 0.03, -0.03)], walls: [[0, -1], [1, -1], [2, -1], [3, -1]], wallHeight: between(rng, 0.16, 0.22) }
}

/** A great hall down the middle, with a tower built on to one end of it. */
function hall(rng: Rng): PlanDrawing {
  const towers = fromOneBucket(rng, [[-0.7, -0.42], [0.68, -0.46], [0.7, 0.42], [-0.68, 0.46]], { r: [0.18, 0.21] })
  const side = rng.pick([-1, 1])
  return { towers, keep: [tier(0.41, 0.46, 'square', 'battlements'), tier(0.25, 0.72, 'square', 'flat', side * 0.1, -0.02), tier(0.17, 1.08, 'round', rng.pick(['battlements', 'cone'] as const), side * 0.14, -0.03)], walls: ring(), wallHeight: between(rng, 0.26, 0.34) }
}

/** Built by somebody small: nothing is quite where it was meant to be, and every tower came out of a different bucket. */
function higgledy(rng: Rng): PlanDrawing {
  const lean = rng.pick([-1, 1])
  const places = [[-0.6 * lean, -0.56], [0.56 * lean, -0.6], [0.74 * lean, 0.3], [-0.5 * lean, 0.6]] as const
  const towers = places.map(([x, y]): Tower => {
    const [shape, top] = rng.pick(BUCKETS)
    return { x: about(rng, x, 0.04), y: about(rng, y, 0.04), r: between(rng, 0.16, 0.24), height: between(rng, 0.36, 0.68), shape, top, turn: about(rng, 0, 0.35) }
  })
  return { towers, keep: [tier(0.36, 0.56, 'round', 'flat', -0.06 * lean, 0.02), tier(0.24, 1.04, rng.pick(['round', 'six'] as const), rng.pick(['battlements', 'cone', 'dome'] as const), -0.04 * lean, 0)], walls: [[0, 1], [1, 2], [3, 0]], wallHeight: between(rng, 0.2, 0.3) }
}

/** One after another, in this order, so the next go never has the same plan as the last. */
export const PLANS: readonly Plan[] = [
  { name: 'square', draw: square },
  { name: 'cake', draw: cake },
  { name: 'crescent', draw: crescent },
  { name: 'drips', draw: drips },
  { name: 'diamond', draw: diamond },
  { name: 'higgledy', draw: higgledy },
  { name: 'hall', draw: hall },
]
