/**
 * Where everything goes, on a table drawn 390 wide and 366 high. Screens scale the whole picture, so nothing else needs
 * to know how big it really is.
 */
export const BOARD = { width: 390, height: 366 } as const
export const MIDDLE = { x: 195, y: 172 } as const

export const TABLE_RADIUS = 80
const PLATE_RING = 54
const CHAIR_RING = 116
const FEATURE_ARC = 154
/** A thing near one chair sits further out, clear of that guest's name. Between two chairs there is room to sit closer. */
const FEATURE_RING = { beside: 175, between: 160 } as const

export const CHAIR_RADIUS = 27
/** A guest's name sits this far below the middle of their chair. */
export const NAME_BELOW = 27

export interface Point { x: number, y: number }

const round = (value: number) => Math.round(value * 10) / 10

function around(degrees: number, radius: number): Point {
  const angle = degrees * Math.PI / 180
  return { x: round(MIDDLE.x + Math.cos(angle) * radius), y: round(MIDDLE.y + Math.sin(angle) * radius) }
}

/** Chairs 0 and 1 are side by side at the top. The rest go round clockwise. */
function angleOf(chair: number, seats: number): number {
  const step = 360 / seats
  return -90 - step / 2 + chair * step
}

export function chairAt(chair: number, seats: number): Point {
  return around(angleOf(chair, seats), CHAIR_RING)
}

export function plateAt(chair: number, seats: number): Point {
  return around(angleOf(chair, seats), PLATE_RING)
}

export interface FeaturePlace { arc: string, icon: Point }

/** The pink arc behind the chairs something is near, and where its picture goes. `chairs` are next to each other. */
export function featurePlace(chairs: readonly number[], seats: number): FeaturePlace {
  const step = 360 / seats
  const from = angleOf(chairs[0]!, seats) - step / 3
  const to = angleOf(chairs.at(-1)!, seats) + step / 3
  const start = around(from, FEATURE_ARC)
  const end = around(to, FEATURE_ARC)
  const ring = chairs.length === 1 ? FEATURE_RING.beside : FEATURE_RING.between
  return {
    arc: `M${start.x} ${start.y}A${FEATURE_ARC} ${FEATURE_ARC} 0 0 1 ${end.x} ${end.y}`,
    icon: around((from + to) / 2, ring),
  }
}

/** The zigzag between two chairs: nine points along the line between them, one side then the other. */
export function zigzagBetween(one: Point, other: Point): string {
  const length = Math.hypot(other.x - one.x, other.y - one.y)
  const across = { x: -(other.y - one.y) / length, y: (other.x - one.x) / length }
  const points = Array.from({ length: 9 }, (_, index) => {
    const along = 0.5 + (index - 4) * 0.075
    const side = index % 2 === 0 ? 9 : -9
    const x = one.x + (other.x - one.x) * along + across.x * side
    const y = one.y + (other.y - one.y) * along + across.y * side
    return `${round(x)} ${round(y)}`
  })
  return `M${points.join('L')}`
}

/** The chair closest to a point, if it is close enough to land in. The couple's chairs never count. */
export function nearestChair(point: Point, seats: number, within: number): number | null {
  let nearest: number | null = null
  let shortest = within
  for (let chair = 2; chair < seats; chair++) {
    const { x, y } = chairAt(chair, seats)
    const distance = Math.hypot(point.x - x, point.y - y)
    if (distance <= shortest) {
      nearest = chair
      shortest = distance
    }
  }
  return nearest
}

/** Which way somebody in a chair looks to see somebody in another: each part from -1 to 1. */
export function directionTo(from: Point, to: Point): Point {
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1
  return { x: (to.x - from.x) / length, y: (to.y - from.y) / length }
}

/** 0, 1, 2 and so on: every chair at a table. */
export function chairNumbers(seats: number): number[] {
  return Array.from({ length: seats }, (_, chair) => chair)
}
