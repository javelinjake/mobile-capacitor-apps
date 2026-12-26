/**
 * A job that could not have come out better. A ring of brass sparks goes out from it, and up comes the brass hook it has
 * earned on the pegboard, turning over in the air like a coin. All of it is over in two seconds, and nothing waits for it.
 */

export interface Spark {
  /** From the middle of the part, in art pixels. */
  x: number
  y: number
  /** 0 is a dot and 2 is the biggest star. */
  size: 0 | 1 | 2
}

export interface BrassLook {
  sparks: Spark[]
  /** How far up it is, which way round (1 is facing you and 0 is edge on), and how solid. Null before it comes up. */
  hook: { up: number, turn: number, alpha: number, isGleaming: boolean } | null
}

/** Seconds. The dust has to settle first, and the click to be heard. */
const BEGINS = 0.16
const SPARKS_FOR = 0.7
const COMES_UP = 0.42
const TURNS = 2
const GOES = 1.75
const OVER = 2.05

const RINGS = [{ count: 10, reach: 30, late: 0, turned: 0 }, { count: 7, reach: 19, late: 0.12, turned: 0.22 }] as const
const HOOK_UP = 25

/** `since` is the seconds since the part went in. Null when there is nothing left to see. */
export function brassAt(since: number, isCalm: boolean): BrassLook | null {
  const now = since - BEGINS
  if (now < 0 || now >= OVER)
    return null
  if (isCalm)
    return { sparks: [], hook: { up: HOOK_UP, turn: 1, alpha: 1, isGleaming: false } }
  return { sparks: RINGS.flatMap(ring => ringAt(ring, now - ring.late)), hook: hookAt(now) }
}

function ringAt({ count, reach, turned }: typeof RINGS[number], now: number): Spark[] {
  const share = now / SPARKS_FOR
  if (share < 0 || share >= 1)
    return []
  // Out fast, then slower and slower, and a little down at the end.
  const out = (1 - (1 - share) ** 3) * reach + 5
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count + turned) * Math.PI * 2
    const twinkle = (index + Math.floor(share * 9)) % 3
    return { x: Math.cos(angle) * out, y: Math.sin(angle) * out * 0.8 + share ** 2 * 5, size: (share > 0.72 ? 0 : share > 0.4 ? Math.min(1, twinkle) : twinkle) as Spark['size'] }
  })
}

function hookAt(now: number): BrassLook['hook'] {
  const share = Math.min(1, now / COMES_UP)
  // It goes a little past where it stops, and settles.
  const up = HOOK_UP * (1 - (1 - share) ** 2) + Math.sin(share * Math.PI) * 5
  const turning = Math.min(1, now / (COMES_UP * 2.1))
  const turn = turning < 1 ? Math.cos((1 - (1 - turning) ** 2) * TURNS * Math.PI * 2) : 1
  const going = Math.max(0, (now - GOES) / (OVER - GOES))
  const gleam = now - COMES_UP * 2.1
  return { up: up + going * 9, turn, alpha: 1 - going, isGleaming: gleam > 0 && gleam < 0.3 }
}
