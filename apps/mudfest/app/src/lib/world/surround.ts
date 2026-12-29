import type { FieldIndex } from '@ld/mudfest-core'
import type { Group } from 'three'
import type { Materials } from './shapes'
import { GH, GW } from '@ld/mudfest-core'
import { createRng } from '@ld/utils/random/rng'
import { PALETTE } from './palette'
import { Model } from './shapes'

const { hedge, hedgeLight, trunk, farGrass, farField, white, pink, yellow, steelDark, rubber, red, blue, sky, orange, wood, woodDark, stone, steel, purple, teal } = PALETTE
const TENTS = [orange, blue, red, yellow, pink, teal, purple, sky] as const
const CARS = [red, white, blue, steel, yellow, teal, steelDark, orange] as const

/** Everything round the field that never changes: hedges, trees, the campsite, the car park, the gate and the hills. */
export function surroundings(field: FieldIndex, materials: Materials): Group {
  const rng = createRng(101 + field)
  const between = (from: number, to: number) => from + rng.next() * (to - from)
  const model = new Model()
  const flat = new Model()

  land(flat)
  hedges(model, between)

  const tree = (x: number, z: number, size: number) => {
    model.tube(0.12 * size, 0.18 * size, 1.1 * size, x, 0, z, trunk, { sides: 7 })
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 + between(0, 1)
      const out = i === 0 ? 0 : 0.52 * size
      model.ball(between(0.55, 0.78) * size, x + Math.cos(a) * out, (1.55 + between(-0.15, 0.4)) * size + (i === 0 ? 0.42 * size : 0), z + Math.sin(a) * out, i % 2 ? hedgeLight : hedge, { fine: false, sy: 0.86 })
    }
  }
  for (const [x, z, size] of [[-2.1, 1.2, 1.5], [-3.4, 5.4, 1.2], [17.2, 0.6, 1.6], [18.2, 6.6, 1.2], [-2.6, 12.6, 1.05], [17.6, 13.4, 1.3], [-3.6, 18.4, 1.4], [19.2, 18.8, 1.2], [1.4, -3.6, 1.5], [13.8, -3.4, 1.3], [6.2, -4.4, 1.2], [9.8, -5, 1.6]] as const)
    tree(x, z, size)

  for (const side of [-1, 1]) {
    for (let i = 0; i < 34; i++) {
      const far = between(1.9, 11)
      const x = side < 0 ? -far : GW + far
      const z = between(-3, 21)
      tent(model, x, z, between(0, Math.PI), rng.pick(TENTS), between(0.8, 1.15))
    }
  }
  carPark(model, between, () => rng.pick(CARS))
  // Hills with fields on them, a long way off.
  for (const [x, z, r, colour] of [[-14, -34, 17, 0x74A848], [8, -42, 22, 0x5F9440], [30, -34, 17, 0x7CB050], [-32, -20, 15, 0x86B858], [44, -16, 15, 0x6CA04A]] as const)
    flat.ball(r, x, -r * 0.62, z, colour, { sy: 0.86, sz: 0.7 })

  const group = model.build(materials)
  const { children: grounds } = flat.build(materials)
  for (const ground of [...grounds]) {
    ground.castShadow = false
    group.add(ground)
  }
  const wayIn = new Model()
  gate(wayIn)
  const arch = wayIn.build(materials)
  arch.name = 'gate'
  group.add(arch)
  return group
}

/** The fields round about. Four strips with a hole where the festival is, just under it so no seam shows. */
function land(flat: Model) {
  const slab = (x0: number, z0: number, x1: number, z1: number, colour: number) =>
    flat.box(x1 - x0, 0.4, z1 - z0, (x0 + x1) / 2, -0.415, (z0 + z1) / 2, colour, { round: 0 })
  slab(-60, -46, 75, 0.02, farGrass)
  slab(-60, 0.02, 0.02, GH - 0.02, farGrass)
  slab(GW - 0.02, 0.02, 75, GH - 0.02, farGrass)
  slab(-60, GH - 0.02, 75, 60, farGrass)
  for (const [x0, z0, x1, z1, colour] of [[-28, -9, -13, 9, farField], [30, 2, 46, 22, 0x86AC44], [-30, 12, -13, 30, 0x79A53C], [28, -20, 50, 0, farField]] as const)
    flat.box(x1 - x0, 0.03, z1 - z0, (x0 + x1) / 2, -0.012, (z0 + z1) / 2, colour, { round: 0 })
  // The track in, worn down by everybody's wheels.
  flat.box(3.4, 0.02, 14, 7.5, -0.012, GH + 7, 0x9A7A4C, { round: 0 })
}

function hedges(model: Model, between: (from: number, to: number) => number) {
  const bush = (x: number, z: number) => {
    const r = between(0.34, 0.5)
    model.ball(r, x + between(-0.08, 0.08), r * 0.72, z + between(-0.08, 0.08), between(0, 1) > 0.55 ? hedgeLight : hedge, { fine: false, sy: 1.15, ry: between(0, 3) })
  }
  for (let z = 3.4; z < GH + 0.3; z += 0.43) {
    bush(-0.42, z)
    bush(GW + 0.42, z)
  }
  for (let x = -0.4; x < GW + 0.6; x += 0.43) {
    if (Math.abs(x - 7.5) > 2)
      bush(x, GH + 0.42)
    if (x < 2.7 || x > 12.3)
      bush(x, -0.35)
  }
  for (let z = 0; z < 3.4; z += 0.43) {
    bush(-0.42, z)
    bush(GW + 0.42, z)
  }
}

function tent(model: Model, x: number, z: number, turn: number, colour: number, size: number) {
  if (Math.sin(turn * 9) > 0) {
    // A dome, with its door open.
    model.ball(0.5 * size, x, 0, z, colour, { sy: 0.86 })
    model.ball(0.24 * size, x + Math.sin(turn) * 0.33 * size, 0.02, z + Math.cos(turn) * 0.33 * size, 0x2A2220, { sy: 1.1 })
    return
  }
  // A ridge tent: a three-sided prism on its side.
  model.put(new Model().tube(0.52 * size, 0.52 * size, 1.05 * size, 0, 0, 0, colour, { sides: 3 }).geometry(), x, 0.24 * size, z, colour, { rx: Math.PI / 2, ry: turn, sx: 1.05 })
}

/** Rows of cars past the gate, parked by somebody in a tabard who gave up at about half past nine. */
function carPark(model: Model, between: (from: number, to: number) => number, paint: () => number) {
  for (const row of [22.2, 23.9, 25.8]) {
    for (let x = -6; x < 21; x += 1.12) {
      if (Math.abs(x - 7.5) < 2.4 || between(0, 1) < 0.16)
        continue
      const colour = paint()
      const z = row + between(-0.12, 0.12)
      const turn = between(-0.09, 0.09)
      model.box(0.62, 0.22, 1.18, x, 0.12, z, colour, { ry: turn, round: 0.07 })
      model.box(0.54, 0.2, 0.62, x, 0.31, z + 0.04, 0x2C3238, { ry: turn, round: 0.07 })
      model.box(0.5, 0.05, 0.5, x, 0.48, z + 0.04, colour, { ry: turn, round: 0.02 })
      for (const [dx, dz] of [[-0.3, -0.36], [0.3, -0.36], [-0.3, 0.36], [0.3, 0.36]] as const)
        model.tube(0.12, 0.12, 0.08, x + dx, 0.08, z + dz, rubber, { rz: Math.PI / 2, sides: 8 })
    }
  }
}

/** The way in: two towers with a board across the top, and bunting to the hedge on both sides. */
function gate(model: Model) {
  for (const side of [-1, 1]) {
    const x = 7.5 + side * 1.95
    model.box(0.42, 1.9, 0.42, x, 0, GH + 0.45, woodDark, { round: 0.03 })
    model.box(0.34, 0.24, 0.02, x, 1.2, GH + 0.68, yellow, { round: 0 })
    model.cone(0.42, 0.42, x, 1.9, GH + 0.45, pink, { sides: 4, ry: Math.PI / 4 })
    model.box(0.5, 0.7, 0.36, 7.5 + side * 2.7, 0, GH + 0.2, stone, { round: 0.05 })
    model.box(0.56, 0.06, 0.42, 7.5 + side * 2.7, 0.68, GH + 0.2, wood, { round: 0.02 })
    for (let i = 0; i < 12; i++) {
      const t = i / 11
      const bx = 7.5 + side * (2.2 + t * 5)
      const by = 1.62 - t * 0.6 - Math.sin(t * Math.PI) * 0.34
      model.cone(0.1, 0.2, bx, by - 0.2, GH + 0.45, PALETTE.bunting[i % 5]!, { rx: Math.PI, sides: 3, sz: 0.2 })
    }
  }
  model.box(4.3, 0.66, 0.16, 7.5, 1.66, GH + 0.45, pink, { round: 0.05 })
  model.box(4.12, 0.5, 0.18, 7.5, 1.74, GH + 0.45, PALETTE.ink, { round: 0.03 })
}
