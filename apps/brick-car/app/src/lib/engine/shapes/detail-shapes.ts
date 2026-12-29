import type { PartDefinition, PartShape } from '@ld/brick-car-core'
import type { Piece } from './primitives'
import * as THREE from 'three'
import { acrossPrism, arc, ball, BEVEL, cellBox, GAP, P, rod, S, taper, toPiece, tube, turned } from './primitives'

type Draw = (definition: PartDefinition) => Piece[]

/** Runs a steel axle out of both ends of a bracket. */
const axleBeam: Draw = ({ size: [w, h] }) => [
  cellBox('body', 0, h - 1, 0, w, h, 1),
  cellBox('body', 0.35, 0.35, 0.18, w - 0.35, h - 0.9, 0.82),
  rod('metal', S * 0.16, -S * 0.12, w * S + S * 0.12, [0, 1.5 * P, S / 2], 'x', 10),
  ...[0.02, w - 0.26].map(x => cellBox('dark', x, 0.6, 0.2, x + 0.24, 2.3, 0.8)),
]

const mount: Draw = ({ size: [, h] }) => [
  cellBox('body', 0, h - 1, 0, 1, h, 1),
  cellBox('body', 0.2, 0.4, 0.2, 0.8, h - 0.9, 0.8),
  rod('metal', S * 0.16, -S * 0.1, S * 1.1, [0, 1.5 * P, S / 2], 'x', 10),
]

const engine: Draw = ({ size: [w, h, d] }) => {
  const [mx, top] = [w * S / 2, h * P]
  const pieces = [
    cellBox('body', 0.35, 0, 0.35, w - 0.35, 2, d - 0.1),
    cellBox('dark', 0.55, 1.9, 0.5, w - 0.55, 2.7, d - 0.3),
    // The air filter on top.
    turned('metal', [[0, 0], [S * 0.52, 0], [S * 0.56, P * 0.15], [S * 0.56, P * 0.7], [S * 0.5, P * 0.85], [0, P * 0.85]], [mx, top - P * 1.35, d * S * 0.55], 'y', 18),
    // The fan and its belt wheel at the front.
    rod('dark', S * 0.55, -S * 0.05, S * 0.05, [mx, P * 1.6, S * 0.2], 'z', 16),
    rod('metal', S * 0.18, -S * 0.12, S * 0.12, [mx, P * 1.6, S * 0.14], 'z', 10),
  ]
  for (const side of [-1, 1]) {
    // A rocker cover and four pipes a side.
    const cover = cellBox('metal', 0, 0, 0, 0.42, 1, d - 0.7)
    pieces.push(shift(cover, mx + side * S * 0.62 - S * 0.21, P * 2, S * 0.4))
    for (let i = 0; i < 4; i++) {
      const z = S * (0.6 + i * (d - 1.1) / 3)
      pieces.push(tube('metal', [[mx + side * S * 0.72, P * 2.2, z], [mx + side * S * 0.96, P * 1.6, z], [mx + side * S * 0.98, P * 0.3, z]], S * 0.075, 8))
    }
  }
  return pieces
}

function shift(piece: Piece, x: number, y: number, z: number): Piece {
  const position = piece.position.slice()
  for (let i = 0; i < position.length; i += 3) {
    position[i]! += x
    position[i + 1]! += y
    position[i + 2]! += z
  }
  return { ...piece, position }
}

const exhaust: Draw = ({ size: [w, h, d] }) => {
  const x = w * S / 2
  if (h > d) {
    return [
      cellBox('metal', 0.15, 0, 0.15, 0.85, 0.8, 0.85),
      tube('metal', [[x, P * 0.5, S / 2], [x, h * P * 0.7, S / 2], [x, h * P * 0.9, S * 0.62], [x, h * P - 0.004, S * 0.95]], S * 0.2, 14),
      ball('dark', [x, h * P - 0.004, S * 0.95], [S * 0.16, S * 0.16, S * 0.05], false, 10),
    ]
  }
  return [
    cellBox('metal', 0.2, 0, 0.5, 0.8, 0.6, 0.9),
    cellBox('metal', 0.2, 0, d - 1.2, 0.8, 0.6, d - 0.8),
    rod('metal', S * 0.26, S * 0.3, d * S - S * 0.25, [x, P * 1.05, 0], 'z', 14),
    turned('metal', [[S * 0.26, 0], [S * 0.34, S * 0.2], [S * 0.36, S * 0.35], [S * 0.29, S * 0.36], [S * 0.22, S * 0.1]], [x, P * 1.05, (d - 0.4) * S], 'z', 14),
    rod('dark', S * 0.24, 0, 0.001, [x, P * 1.05, (d - 0.28) * S], 'z', 12),
  ]
}

const jet: Draw = ({ size: [w, h, d] }) => {
  const centre = [w * S / 2, P * 0.7 + (h - 0.7) * P / 2, 0] as const
  const r = (h - 0.7) * P / 2
  return [
    cellBox('body', 0.4, 0, 0.6, w - 0.4, 1, d - 0.8),
    turned('body', [[r * 0.72, S * 0.12], [r * 0.95, S * 0.3], [r, S * 0.8], [r, d * S * 0.62], [r * 0.86, d * S * 0.8]], centre, 'z', 20),
    turned('metal', [[r * 0.86, d * S * 0.78], [r * 0.74, d * S - GAP], [r * 0.66, d * S - GAP], [r * 0.72, d * S * 0.8]], centre, 'z', 20),
    turned('metal', [[0, S * 0.05], [r * 0.2, S * 0.2], [r * 0.3, S * 0.5]], centre, 'z', 14),
    rod('dark', r * 0.8, S * 0.32, S * 0.34, centre, 'z', 18),
    rod('fire', r * 0.62, d * S * 0.86, d * S * 0.88, centre, 'z', 18),
  ]
}

const scoop: Draw = ({ size: [w, h, d] }) => [
  cellBox('body', 0, 0, 0, w, 0.7, d),
  acrossPrism('body', [[S * 0.25, P * 0.6], [d * S - GAP, P * 0.6], [d * S * 0.7, h * P - P * 0.5], [S * 0.1, h * P - GAP]], S * 0.12, w * S - S * 0.12),
  taper('dark', [S * 0.3, (w - 0.3) * S, P * 1, h * P - P * 0.45, S * 0.12], [S * 0.3, (w - 0.3) * S, P * 1, h * P - P * 0.45, S * 0.24]),
]

const headlight: Draw = ({ size: [w, h, d] }) => {
  const y = h * P / 2
  const r = Math.min(S * 0.38, h * P * 0.44)
  return [
    cellBox('body', 0, 0, 0.12, w, h, d),
    turned('metal', [[r * 1.08, S * 0.14], [r * 1.08, S * 0.03], [r * 0.92, S * 0.01], [r * 0.9, S * 0.05]], [w * S / 2, y, 0], 'z', 16),
    ball('lamp', [w * S / 2, y, S * 0.06], [r * 0.92, r * 0.92, S * 0.07], false, 12),
  ]
}

const lightBar: Draw = ({ size: [w, , d] }) => {
  const pieces = [cellBox('body', 0, 0, 0.3, w, 0.6, d - 0.2)]
  for (let i = 0; i < w; i++) {
    const x = (i + 0.5) * S
    pieces.push(rod('dark', S * 0.36, S * 0.22, S * 0.62, [x, P * 1.15, 0], 'z', 14), ball('lamp', [x, P * 1.15, S * 0.22], [S * 0.31, S * 0.31, S * 0.06], false, 12))
  }
  return pieces
}

/** A wing's cross-section: round at the front, thin and turned up at the back. */
function aerofoil(z0: number, z1: number, y: number, thick: number, kick: number) {
  return [
    ...arc(z0 + thick, y + thick / 2, thick, thick / 2, Math.PI * 1.5, Math.PI / 2, 5).map(([z, v]) => [z, v] as const),
    [z1, y + kick + thick * 0.35] as const,
    [z1, y + kick] as const,
  ]
}

const spoiler: Draw = ({ size: [w, h, d], sockets }) => {
  const ends = [GAP, w * S - GAP] as const
  if (h <= 2) {
    const lift = h > 1 ? P * 0.7 : 0
    return [
      acrossPrism('body', aerofoil(GAP, d * S - GAP, lift, P * 0.85, h > 1 ? P * 0.35 : P * 0.12), ends[0], ends[1], BEVEL * 0.5),
      ...(lift > 0 ? [cellBox('dark', 0.4, 0, 0.2, 0.7, 1.1, 0.8), cellBox('dark', w - 0.7, 0, 0.2, w - 0.4, 1.1, 0.8)] : []),
      ...(h === 1 ? [0, w - 0.12].map(x => cellBox('body', x, 0, 0, x + 0.12, 1.6, d, BEVEL * 0.4)) : []),
    ]
  }
  return [
    ...sockets.map(([x]) => acrossPrism('dark', [[S * 0.1, GAP], [S * 0.8, GAP], [S * 1.15, (h - 1.6) * P], [S * 0.55, (h - 1.6) * P]], (x + 0.38) * S, (x + 0.62) * S, 0.0015)),
    acrossPrism('body', aerofoil(GAP, d * S - GAP, (h - 1.7) * P, P * 0.7, P * 0.7), ends[0] + S * 0.06, ends[1] - S * 0.06, BEVEL * 0.5),
    ...[0, w - 0.1].map(x => cellBox('body', x, h - 2.2, 0, x + 0.1, h, d, BEVEL * 0.4)),
  ]
}

const bumper: Draw = ({ size: [w, h, d] }) => [
  acrossPrism('body', [...arc(S * 0.35, h * P / 2, S * 0.35 - GAP, h * P / 2 - GAP, Math.PI * 0.5, Math.PI * 1.5, 8), [d * S - GAP, GAP], [d * S - GAP, h * P - GAP]], GAP, w * S - GAP),
  cellBox('dark', 0.5, h * 0.32, -0.005, w - 0.5, h * 0.62, 0.2, 0.001),
]

const bullBar: Draw = ({ size: [w, h] }) => {
  const r = S * 0.13
  const bar = (y: number, inset: number) => tube('metal', [[S * inset, y, S * 0.55], [S * (inset + 0.4), y, S * 0.25], [(w - inset - 0.4) * S, y, S * 0.25], [(w - inset) * S, y, S * 0.55]], r, 18)
  return [
    cellBox('dark', 0, 0, 0.4, w, 0.8, 1),
    bar(P * 1.3, 0.2),
    bar(P * 2.5, 0.35),
    bar(h * P - r, 0.8),
    ...[1, w - 1].map(x => rod('metal', r, P * 0.4, h * P - r, [x * S, 0, S * 0.27], 'y', 8)),
  ]
}

const cockpit: Draw = ({ size: [w, h, d] }) => {
  const [back, top] = [d * S - GAP, h * P - GAP]
  return [
    acrossPrism('body', [[GAP, GAP], [back, GAP], [back, P * 1.4], [d * S * 0.7, P * 1.5], [S, P * 1.8], [GAP, P * 1.6]], GAP, w * S - GAP),
    acrossPrism('glass', [[S * 1.9, P * 1.4], [back - S * 0.12, P * 1.4], [S * 2, top - P * 0.2], [S * 1.9, top - P * 0.2]], S * 0.12, w * S - S * 0.12, 0.001),
    acrossPrism('glass', [[S * 0.15, P * 1.5], [S * 1.95, P * 1.4], [S * 1.95, top - P * 0.7], [S * 0.3, top - P * 0.7]], S * 0.1, w * S - S * 0.1, 0.001),
    acrossPrism('body', [[GAP, top - P * 0.8], [S * 2 - GAP, top - P * 0.8], [S * 2 - GAP, top], [GAP, top]], GAP, w * S - GAP),
  ]
}

const seat: Draw = ({ size: [w, h, d] }) => [
  acrossPrism('body', [[S * 0.05, GAP], [d * S * 0.9, GAP], [d * S - GAP, h * P * 0.98], [d * S * 0.72, h * P * 0.98], [d * S * 0.58, P * 1.8], [S * 0.1, P * 1.9]], S * 0.2, (w - 0.2) * S, BEVEL * 1.5),
  acrossPrism('dark', [[S * 0.2, P * 1.7], [d * S * 0.6, P * 1.65], [d * S * 0.6, P * 2], [S * 0.2, P * 2.1]], S * 0.5, (w - 0.5) * S),
]

/** A little driver in overalls and a full-face helmet, arms out to the wheel. */
const driver: Draw = ({ size: [w, h] }) => {
  const x = w * S / 2
  const shoulder = P * 5.9
  const head = h * P - S * 0.52
  return [
    // Legs, body, arms, hands, neck, helmet, visor.
    ...[-0.36, 0.36].map(side => tube('dark', [[x + side * S, P * 1.4, S * 1.4], [x + side * S, P * 1.9, S * 0.7], [x + side * S, P * 0.8, S * 0.15]], S * 0.22, 10)),
    acrossPrism('body', [[S * 1.02, P * 0.6], [S * 1.72, P * 0.6], [S * 1.8, shoulder], [S * 1.18, shoulder]], x - S * 0.55, x + S * 0.55, S * 0.1),
    ...[-1, 1].map(side => tube('body', [[x + side * S * 0.62, shoulder - P * 0.5, S * 1.5], [x + side * S * 0.74, P * 3.9, S * 1.05], [x + side * S * 0.36, P * 4.1, S * 0.45]], S * 0.15, 10)),
    ...[-1, 1].map(side => ball('light', [x + side * S * 0.34, P * 4.15, S * 0.4], [S * 0.17, S * 0.17, S * 0.17], false, 8)),
    rod('dark', S * 0.24, shoulder - P * 0.2, shoulder + P * 0.6, [x, 0, S * 1.48], 'y', 10),
    ball('light', [x, head, S * 1.45], [S * 0.5, S * 0.52, S * 0.55], false, 18),
    ball('dark', [x, head + S * 0.02, S * 1.27], [S * 0.44, S * 0.2, S * 0.42], false, 14),
    turned('metal', [[S * 0.44, 0], [S * 0.52, S * 0.05], [S * 0.44, S * 0.1]], [x, head - S * 0.4, S * 1.45], 'y', 16),
  ]
}

const steering: Draw = ({ size: [w, h] }) => {
  const ring = new THREE.TorusGeometry(S * 0.42, S * 0.075, 7, 18)
  ring.rotateX(-0.6)
  ring.translate(w * S / 2, h * P - S * 0.5, S * 0.55)
  return [
    cellBox('dark', 0.2, 0, 0.1, 0.8, 0.8, 0.9),
    tube('metal', [[w * S / 2, P * 0.6, S * 0.25], [w * S / 2, h * P - S * 0.5, S * 0.55]], S * 0.08, 4),
    toPiece('dark', ring),
    ball('body', [w * S / 2, h * P - S * 0.5, S * 0.57], [S * 0.14, S * 0.14, S * 0.06], false, 8),
  ]
}

const rollCage: Draw = ({ size: [w, h, d] }) => {
  const r = S * 0.13
  const [x0, x1, z0, z1, top] = [S * 0.5, (w - 0.5) * S, S * 0.5, (d - 0.5) * S, h * P - r - GAP]
  const hoop = (z: number, lean: number) => tube('metal', [[x0, P * 0.4, z], [x0, top - S * 0.5, z + lean * 0.8], [x0 + S * 0.35, top, z + lean], [x1 - S * 0.35, top, z + lean], [x1, top - S * 0.5, z + lean * 0.8], [x1, P * 0.4, z]], r, 36)
  return [
    ...[[x0, z0], [x1, z0], [x0, z1], [x1, z1]].map(([x, z]) => cellBox('dark', x! / S - 0.32, 0, z! / S - 0.32, x! / S + 0.32, 0.8, z! / S + 0.32)),
    hoop(z0, S * 0.6),
    hoop(z1, 0),
    ...[x0 + S * 0.35, x1 - S * 0.35].map(x => rod('metal', r, z0 + S * 0.6, z1, [x, top, 0], 'z', 8)),
    tube('metal', [[x0, top - S * 0.55, z1], [x1, P * 1.6, z1]], r * 0.8, 6),
    tube('metal', [[x1, top - S * 0.55, z1], [x0, P * 1.6, z1]], r * 0.8, 6),
  ]
}

export const DETAIL_SHAPES: Partial<Record<PartShape, Draw>> = {
  axle_beam: axleBeam,
  mount,
  engine,
  exhaust,
  jet,
  scoop,
  headlight,
  tail_light: ({ size: [w, h, d] }) => [cellBox('dark', 0.06, 0, 0.04, w - 0.06, 0.4, d - 0.04), cellBox('tail', 0, 0.35, 0, w, h, d, BEVEL * 1.4)],
  light_bar: lightBar,
  spoiler,
  bumper,
  bull_bar: bullBar,
  cockpit,
  ballast: ({ size: [w, h, d] }) => [
    cellBox('body', 0, 0, 0, w, h, d),
    ...(h > 1 ? [cellBox('metal', 0.3, h * 0.25, -0.012, w - 0.3, h * 0.75, 0.05, 0.001), cellBox('metal', 0.3, h * 0.25, d - 0.05, w - 0.3, h * 0.75, d + 0.012, 0.001)] : []),
  ],
  seat,
  driver,
  steering,
  roll_cage: rollCage,
  fin: ({ size: [w, h, d] }) => [acrossPrism('body', [[S * 0.05, GAP], [d * S - GAP, GAP], [d * S - GAP, h * P - GAP], [d * S * 0.72, h * P - GAP], [S * 0.9, P * 1.6]], w * S * 0.36, w * S * 0.64), cellBox('body', 0, 0, 0.1, w, 0.7, d)],
  aerial: ({ size: [w, h] }) => [rod('dark', S * 0.3, 0, P * 0.7, [w * S / 2, 0, S / 2], 'y', 12), rod('metal', S * 0.035, 0, h * P, [w * S / 2, 0, S / 2], 'y', 6), ball('tail', [w * S / 2, h * P, S / 2], [S * 0.1, S * 0.1, S * 0.1], false, 8)],
  mirror: ({ size: [w, h] }) => [cellBox('body', 0.2, 0, 0.2, w - 0.2, 0.7, 0.8), rod('dark', S * 0.08, 0, h * P * 0.6, [w * S / 2, 0, S / 2], 'y', 8), cellBox('body', 0, 0.8, 0.2, w, h, 0.55, BEVEL * 1.5), cellBox('metal', 0.12, 0.95, 0.5, w - 0.12, h - 0.15, 0.58, 0.0005)],
}
