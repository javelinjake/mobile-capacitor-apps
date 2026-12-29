import type { PartDefinition, PartShape } from '@ld/brick-car-core'
import type { Piece } from './primitives'
import { acrossPrism, alongPrism, arc, ball, BEVEL, cellBox, GAP, P, rod, S, taper, turned, upPrism } from './primitives'

type Draw = (definition: PartDefinition) => Piece[]

/** How far back the flat top of a sloping piece starts: its first row of studs, or its very back when it has none. */
const flatFrom = (definition: PartDefinition) => definition.studs.length > 0 ? Math.min(...definition.studs.map(([, z]) => z)) : definition.size[2]
const LIP = P * 0.45

const box: Draw = ({ solids }) => solids.map(({ min, size }) => cellBox('body', min[0], min[1], min[2], min[0] + size[0], min[1] + size[1], min[2] + size[2]))

/** A sloping front: straight for a slope, bulging for a curve. */
function fall(definition: PartDefinition, curved: boolean): Piece[] {
  const [w, h, d] = definition.size
  const back = d * S - GAP
  const top = h * P - GAP
  const flat = Math.min(flatFrom(definition) * S, back)
  const lip = curved ? P * 0.6 : LIP
  const front: Array<readonly [number, number]> = curved
    ? arc(flat, lip, flat - GAP, top - lip, Math.PI / 2, Math.PI, 9)
    : [[flat, top], [GAP, lip]]
  const profile: Array<readonly [number, number]> = [[GAP, GAP], [back, GAP], [back, top], ...front]
  return [acrossPrism('body', profile, GAP, w * S - GAP)]
}

/** The arch over a wheel, or under a bridge: a block with a round hole through it from side to side. */
function arch(definition: PartDefinition, legs: number, rounded: boolean): Piece[] {
  const [w, h, d] = definition.size
  const [back, top] = [d * S - GAP, h * P - GAP]
  const mid = d * S / 2
  const reach = mid - legs * S
  const inside = arc(mid, GAP, reach, top - P * 0.8, 0, Math.PI, 14)
  const outside: Array<readonly [number, number]> = rounded
    ? arc(mid, P, mid - GAP, top - P, 0, Math.PI, 16)
    : [[back, top], [GAP, top]]
  return [acrossPrism('body', [[GAP, GAP], ...[...inside].reverse(), [back, GAP], ...outside], GAP, w * S - GAP)]
}

function wedge(high: 'left' | 'right'): Draw {
  return ({ size: [w, h, d], studs }) => {
    const top = h * P - GAP
    const flat = studs.some(([x]) => x === 0) ? S : (w - 1) * S
    const profile: Array<readonly [number, number]> = high === 'right'
      ? [[GAP, GAP], [w * S - GAP, GAP], [w * S - GAP, top], [flat, top], [GAP, LIP]]
      : [[GAP, GAP], [w * S - GAP, GAP], [w * S - GAP, LIP], [flat, top], [GAP, top]]
    return [alongPrism('body', profile, GAP, d * S - GAP)]
  }
}

function wing(side: 'left' | 'right'): Draw {
  return ({ size: [w, h, d] }) => {
    const plan: Array<readonly [number, number]> = [[w - 1 + 0.02, 0.02], [w - 0.01, 0.01], [w - 0.01, d - 0.01], [0.01, d - 0.01], [0.01, d - 1]]
    return [upPrism('body', plan.map(([x, z]) => [(side === 'left' ? x : w - x) * S, z * S] as const), GAP, h * P - GAP, BEVEL * 0.7)]
  }
}

const round: Draw = ({ size: [w, h] }) => {
  const radius = w * S / 2 - GAP
  const b = BEVEL
  const top = h * P - GAP
  return [turned('body', [[0, GAP], [radius - b, GAP], [radius, GAP + b], [radius, top - b], [radius - b, top], [0, top]], [w * S / 2, 0, w * S / 2], 'y', 20)]
}

const cone: Draw = ({ size: [w, h], studs }) => {
  const radius = w * S / 2 - GAP
  const top = h * P - GAP
  const tip = studs.length > 0 ? S * 0.36 : S * 0.14
  return [turned('body', [[0, GAP], [radius, GAP], [radius, P * 0.6], [tip, top - tip * 0.2], [tip * 0.7, top], [0, top]], [w * S / 2, 0, w * S / 2], 'y', 20)]
}

const dome: Draw = ({ size: [w, h] }) => {
  const radius = w * S / 2 - GAP
  return [
    rod('body', radius, GAP, P * 0.7, [w * S / 2, 0, w * S / 2], 'y', 20),
    ball('body', [w * S / 2, P * 0.6, w * S / 2], [radius * 0.98, h * P - P * 0.6 - GAP, radius * 0.98], true, 18),
  ]
}

const grille: Draw = ({ size: [w, h, d] }) => {
  if (h > 1) {
    // Ribs along the long sides of a brick.
    const pieces = [cellBox('body', 0.07, 0, 0.02, w - 0.07, h, d - 0.02)]
    const ribs = h * 2
    for (let i = 0; i < ribs; i++)
      pieces.push(cellBox('body', 0, i / 2 + 0.06, 0, w, i / 2 + 0.36, d, BEVEL * 0.5))
    return pieces
  }
  const [long, wide] = d >= w ? [d, w] : [w, d]
  const pieces = [cellBox('dark', 0.04, 0, 0.04, w - 0.04, 0.55, d - 0.04)]
  const bars = long * 4
  for (let i = 0; i < bars; i++) {
    const at = (i + 0.25) * long / bars
    pieces.push(d >= w ? cellBox('body', 0, 0, at, wide, h, at + 0.13, BEVEL * 0.4) : cellBox('body', at, 0, 0, at + 0.13, h, wide, BEVEL * 0.4))
  }
  pieces.push(d >= w ? cellBox('body', 0, 0, 0, 0.12, h, d, BEVEL * 0.4) : cellBox('body', 0, 0, 0, w, h, 0.12, BEVEL * 0.4))
  pieces.push(d >= w ? cellBox('body', w - 0.12, 0, 0, w, h, d, BEVEL * 0.4) : cellBox('body', 0, 0, d - 0.12, w, h, d, BEVEL * 0.4))
  return pieces
}

const nose: Draw = ({ size: [w, h, d] }) => [
  taper('body', [S * 1.15, (w - 1.15) * S, GAP, P * 1.2, GAP], [GAP, w * S - GAP, GAP, h * P - GAP, (d - 1) * S]),
  cellBox('body', 0, 0, d - 1, w, h, d),
  taper('dark', [S * 1.4, (w - 1.4) * S, P * 0.25, P * 0.75, -0.0008], [S * 1.4, (w - 1.4) * S, P * 0.25, P * 0.75, 0.004]),
]

/** A glazed wedge between a sill and a header bar, the glass one solid tinted block so it reads as glass from any side. */
const windscreen: Draw = ({ size: [w, h, d] }) => {
  const [back, top] = [d * S - GAP, h * P - GAP]
  const sill = P
  const header = top - P * 0.8
  return [
    cellBox('body', 0, 0, 0, w, 1, d),
    acrossPrism('glass', [[P * 0.4, sill], [back - P * 0.6, sill], [back - P * 0.6, header], [S, header]], S * 0.12, w * S - S * 0.12, 0.002),
    acrossPrism('body', [[S * 0.94, header], [back, header], [back, top], [S, top]], GAP, w * S - GAP),
    ...[0, w - 0.14].map(x => acrossPrism('body', [[P * 0.1, sill - GAP], [P * 0.8, sill - GAP], [S * 1.22, header + GAP], [S * 0.94, header + GAP]], x * S + GAP, (x + 0.14) * S - GAP, 0.001)),
  ]
}

const sideWindow: Draw = ({ size: [w, h, d] }) => [
  cellBox('body', 0, 0, 0, w, 0.9, d),
  cellBox('body', 0, h - 0.8, 0, w, h, d),
  cellBox('body', 0.1, 0.9, 0, w - 0.1, h - 0.8, 0.18, BEVEL * 0.6),
  cellBox('body', 0.1, 0.9, d - 0.18, w - 0.1, h - 0.8, d, BEVEL * 0.6),
  cellBox('glass', 0.36, 0.9, 0.18, w - 0.36, h - 0.8, d - 0.18, 0.0005),
]

const canopy: Draw = ({ size: [w, h, d] }) => [
  cellBox('body', 0, 0, 0, w, 0.9, d),
  ball('glass', [w * S / 2, P * 0.85, d * S * 0.5], [w * S / 2 - S * 0.08, h * P - P * 0.85, d * S / 2 - S * 0.1], true, 20),
]

const beam: Draw = (definition) => {
  const [w, h, d] = definition.size
  const pieces = box(definition)
  for (let z = 0; z < d; z++) {
    for (const x of [0, w])
      pieces.push(rod('dark', S * 0.2, -0.0006, 0.0006, [x * S, h * P * 0.45, (z + 0.5) * S], 'x', 10))
  }
  return pieces
}

const chassis: Draw = ({ size: [w, h, d] }) => {
  const pieces = [
    cellBox('body', 0, h - 1.1, 0, w, h, d),
    cellBox('dark', 0.12, 0, 0.12, w - 0.12, h - 1.1, d - 0.12),
  ]
  for (const x of [0, w - 0.3])
    pieces.push(cellBox('body', x, 0.25, 0.5, x + 0.3, h - 0.9, d - 0.5))
  return pieces
}

export const BODY_SHAPES: Partial<Record<PartShape, Draw>> = {
  box: definition => definition.category === 'beam' ? beam(definition) : box(definition),
  tile: ({ size: [w, h, d] }) => [cellBox('body', 0, 0, 0, w, h, d, BEVEL * 1.6)],
  grille,
  cylinder: round,
  cone,
  dome,
  arch: definition => arch(definition, 0.9, false),
  mudguard: definition => arch(definition, 0.35, true),
  slope: definition => fall(definition, false),
  curve: definition => fall(definition, true),
  slope_inverted: ({ size: [w, h, d], sockets }) => {
    const heel = Math.min(...sockets.map(([, z]) => z)) * S
    const [back, top] = [d * S - GAP, h * P - GAP]
    return [acrossPrism('body', [[heel, GAP], [back, GAP], [back, top], [GAP, top], [GAP, top - P * 0.6]], GAP, w * S - GAP)]
  },
  ridge: ({ size: [w, h, d] }) => {
    const back = d * S - GAP
    return [acrossPrism('body', [[GAP, GAP], [back, GAP], [back, LIP], [d * S / 2, h * P - GAP], [GAP, LIP]], GAP, w * S - GAP)]
  },
  wedge_left: wedge('right'),
  wedge_right: wedge('left'),
  nose,
  wing_left: wing('left'),
  wing_right: wing('right'),
  windscreen,
  side_window: sideWindow,
  canopy,
  chassis,
}
