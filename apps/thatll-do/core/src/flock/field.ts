import type { Crossing, Field, Road } from './types'
import { GROUND } from './numbers'

/** The field a phone shows at the smallest size. Anything bigger is this, multiplied. */
export const SMALLEST = { width: 390, height: 620, wallY: 170, penY: 88, gateHalf: 52, sheep: 90 } as const

/** The things in a field, as shares of its width and height, so a layout works at every size. */
export interface FieldLayout {
  /** The gate home: where its middle is, and how wide, against the usual one. */
  gate?: { x?: number, width?: number }
  /** `r` is in units of the smallest field. */
  bushes?: { x: number, y: number, r: number }[]
  /** `x` is the middle of a way through, and `width` its share of the field. */
  crossings?: { kind: Crossing['kind'], y: number, ways: { x: number, width: number }[] }[]
  road?: { y: number, every: number }
}

function makeRoad(road: FieldLayout['road'], height: number, scale: number): Road | null {
  return road ? { y: road.y * height, half: 23 * Math.max(1, scale * 0.8), every: road.every } : null
}

/** Bigger flocks get a bigger field. The camera pulls back so it still fills the phone. */
export function makeField(sheep: number, layout: FieldLayout = {}): Field {
  const scale = Math.max(1, Math.sqrt(sheep / SMALLEST.sheep))
  const width = SMALLEST.width * scale
  const height = SMALLEST.height * scale
  const gateX = width * (layout.gate?.x ?? 0.5)
  const gateHalf = SMALLEST.gateHalf * scale * (layout.gate?.width ?? 1)
  return {
    scale,
    width,
    height,
    wallY: SMALLEST.wallY * scale,
    gate: [gateX - gateHalf, gateX + gateHalf],
    pen: { x: gateX, y: SMALLEST.penY * scale },
    reach: scale ** 0.55,
    bushes: (layout.bushes ?? []).map(({ x, y, r }) => ({ x: x * width, y: y * height, r: r * scale })),
    crossings: (layout.crossings ?? [])
      .map(({ kind, y, ways }): Crossing => ({
        kind,
        y: y * height,
        half: kind === 'wall' ? GROUND.wall : GROUND.stream * scale,
        ways: ways.map(way => [Math.max(0, (way.x - way.width / 2) * width), Math.min(width, (way.x + way.width / 2) * width)]),
      }))
      .sort((a, b) => a.y - b.y),
    road: makeRoad(layout.road, height, scale),
  }
}
