import type { StallType } from '@ld/mudfest-core'
import { PALETTE } from './palette'
import { Model } from './shapes'

const { ink, pink, yellow, white, red, wood, woodDark, steel, steelDark, sky, chip, rubber, orange, blue, purple } = PALETTE

/** Each stall drawn round the middle of its own ground, its front facing down the field (towards +z). */
export const STALLS: Record<Exclude<StallType, 'slide'>, () => Model> = { bar, loos, chips }

/** A stripy cloth roof over a counter, with barrels at the back and a pint on the top you can see from the gate. */
function bar(): Model {
  const model = new Model()
  model.box(1.9, 0.5, 0.42, 0, 0, 0.24, wood)
  for (let i = 0; i < 7; i++)
    model.box(0.24, 0.46, 0.04, -0.81 + i * 0.27, 0.02, 0.46, i % 2 ? woodDark : wood, { round: 0.01 })
  model.box(2, 0.07, 0.56, 0, 0.5, 0.26, woodDark)
  for (const x of [-0.92, 0.92]) {
    model.box(0.09, 1.32, 0.09, x, 0, 0.44, white)
    model.box(0.09, 1.5, 0.09, x, 0, -0.42, white)
  }
  model.box(1.9, 0.95, 0.06, 0, 0, -0.42, pink)
  stripes(model, 8, 2.12, pink, white)
  // Taps, glasses and the barrels.
  for (const [i, x] of [-0.4, -0.15, 0.1].entries()) {
    model.tube(0.03, 0.03, 0.2, x, 0.56, 0.16, steel, { sides: 6 })
    model.box(0.05, 0.13, 0.05, x, 0.74, 0.19, [red, yellow, blue][i]!)
  }
  for (const x of [0.4, 0.55, 0.72]) {
    model.tube(0.05, 0.042, 0.13, x, 0.57, 0.36, chip, { sides: 8 })
    model.tube(0.052, 0.052, 0.035, x, 0.69, 0.36, white, { sides: 8 })
  }
  for (const x of [-0.6, 0, 0.6]) {
    model.tube(0.2, 0.2, 0.42, x, 0.02, -0.2, steel, { sides: 14 })
    model.ring(0.2, 0.02, x, 0.14, -0.2, steelDark, { rx: Math.PI / 2 })
    model.ring(0.2, 0.02, x, 0.32, -0.2, steelDark, { rx: Math.PI / 2 })
  }
  // The pint.
  model.tube(0.26, 0.2, 0.56, 0, 1.62, -0.08, chip, { sides: 14 })
  model.tube(0.275, 0.275, 0.1, 0, 2.16, -0.08, white, { sides: 14 })
  model.ball(0.13, -0.12, 2.26, -0.05, white)
  model.ball(0.15, 0.09, 2.27, -0.1, white)
  model.ring(0.15, 0.04, 0.3, 1.9, -0.08, chip)
  lamps(model, 1.02, 0.66)
  return model
}

/** Cloth over the top in broad stripes, sloping to the front, with a scalloped edge. */
function stripes(model: Model, count: number, wide: number, a: number, b: number) {
  const each = wide / count
  for (let i = 0; i < count; i++) {
    const x = -wide / 2 + each * (i + 0.5)
    const colour = i % 2 ? a : b
    model.box(each, 0.05, 1.22, x, 1.4, 0.04, colour, { rx: 0.2, round: 0 })
    model.put(roundEdge(each), x, 1.26, 0.64, colour, { rx: 0 })
  }
}

function roundEdge(each: number) {
  const edge = new Model().tube(each / 2, each / 2, 0.035, 0, 0, 0, 0, { rx: Math.PI / 2, sides: 12 }).geometry()
  edge.deleteAttribute('color')
  return edge
}

function lamps(model: Model, half: number, z: number) {
  for (let i = 0; i <= 8; i++) {
    const x = -half + i * half / 4
    model.ball(0.035, x, 1.2 - Math.sin(i / 8 * Math.PI) * 0.09, z + 0.03, i % 2 ? yellow : white, { lit: true, fine: false })
  }
}

/** Four cubicles in a row with doors in four colours, white roofs, and a vent each. */
function loos(): Model {
  const model = new Model()
  const doors = [sky, yellow, pink, sky]
  for (let i = 0; i < 4; i++) {
    const x = -0.735 + i * 0.49
    model.box(0.47, 1.18, 0.62, x, 0.05, 0, i % 2 ? 0x2D8FB8 : 0x37A3CC, { round: 0.04 })
    model.box(0.36, 0.95, 0.05, x, 0.1, 0.31, doors[i]!, { round: 0.03 })
    model.box(0.2, 0.05, 0.03, x, 0.86, 0.345, ink, { round: 0 })
    model.ball(0.028, x + 0.12, 0.56, 0.35, white, { fine: false })
    model.box(0.5, 0.1, 0.68, x, 1.2, 0, white, { round: 0.045 })
    model.tube(0.03, 0.03, 0.24, x + 0.13, 1.26, -0.2, steel, { sides: 6 })
  }
  model.box(1.98, 0.06, 0.8, 0, 0, 0.02, steelDark)
  // A loo roll the size of a person, so there is no doubt.
  model.tube(0.2, 0.2, 0.34, 0, 1.42, 0, white, { rz: Math.PI / 2, sides: 16 })
  model.tube(0.075, 0.075, 0.36, 0, 1.42, 0, woodDark, { rz: Math.PI / 2, sides: 10 })
  model.box(0.3, 0.3, 0.02, 0, 1.32, 0.2, white, { round: 0 })
  return model
}

/** A van with its side open, and a cone of chips on the roof. */
function chips(): Model {
  const model = new Model()
  model.box(1.94, 0.92, 0.8, 0, 0.16, -0.02, red, { round: 0.12 })
  model.box(1.96, 0.2, 0.82, 0, 0.42, -0.02, white, { round: 0.06 })
  model.box(1.9, 0.1, 0.78, 0, 1.03, -0.02, white, { round: 0.05 })
  for (const [x, z] of [[-0.62, 0.38], [0.62, 0.38], [-0.62, -0.4], [0.62, -0.4]] as const) {
    model.tube(0.16, 0.16, 0.12, x, 0.1, z, rubber, { rx: Math.PI / 2, sides: 14 })
    model.tube(0.075, 0.075, 0.13, x, 0.095, z, steel, { rx: Math.PI / 2, sides: 10 })
  }
  // The hatch: a dark opening with a warm light in it, a shelf, and a flap held up.
  model.box(1.24, 0.42, 0.06, 0.1, 0.56, 0.37, 0x3A1A12, { round: 0.02 })
  model.box(1.1, 0.05, 0.05, 0.1, 0.92, 0.38, chip, { lit: true, round: 0 })
  model.box(1.32, 0.05, 0.24, 0.1, 0.52, 0.48, steel)
  for (let i = 0; i < 6; i++)
    model.box(0.225, 0.04, 0.46, -0.465 + i * 0.225, 1.06, 0.6, i % 2 ? yellow : red, { rx: 0.28, round: 0 })
  model.tube(0.05, 0.04, 0.12, -0.35, 0.57, 0.5, red, { sides: 8 })
  model.tube(0.05, 0.04, 0.12, 0.55, 0.57, 0.5, yellow, { sides: 8 })
  // The cone.
  model.cone(0.32, 0.6, -0.1, 1.12, -0.05, white, { rx: Math.PI, sides: 14 })
  model.cone(0.325, 0.3, -0.1, 1.42, -0.05, red, { rx: Math.PI, sides: 14 })
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4
    const r = 0.05 + (i % 4) * 0.065
    model.box(0.085, 0.46 + (i % 3) * 0.09, 0.085, -0.1 + Math.cos(a) * r, 1.6, -0.05 + Math.sin(a) * r, i % 3 ? chip : 0xF2B02E, { rx: Math.sin(a) * 0.4, rz: -Math.cos(a) * 0.4, round: 0.012 })
  }
  model.box(0.26, 0.4, 0.02, -0.72, 0.5, 0.39, yellow, { round: 0.02 })
  return model
}

/** The slide without its mud: two lanes of blown-up plastic from a platform at the back to a splash at the front. */
export function slide(): Model {
  const model = new Model()
  const lane = (x: number) => {
    // A tube down each side, in lengths, the way they are sewn.
    for (let i = 0; i < 7; i++) {
      const [y0, z0] = slideAt(i / 7)
      const [y1, z1] = slideAt((i + 1) / 7)
      model.put(tubeBetween(y0, z0, y1, z1), x, (y0 + y1) / 2 + 0.17, (z0 + z1) / 2, i % 2 ? pink : yellow, { rx: Math.atan2(z1 - z0, y1 - y0) })
    }
  }
  lane(-0.96)
  lane(0)
  lane(0.96)
  // The tower you climb, with steps up the back.
  model.box(2.06, 1.5, 0.5, 0, 0, -1.24, purple, { round: 0.16 })
  for (let i = 0; i < 4; i++)
    model.box(2.1, 0.12, 0.54, 0, 0.18 + i * 0.36, -1.24, i % 2 ? orange : yellow, { round: 0.06 })
  for (const x of [-0.98, 0.98]) {
    model.pill(0.15, 0.6, x, 1.9, -1.2, pink)
    model.ball(0.19, x, 2.35, -1.2, yellow)
  }
  model.pill(0.11, 1.75, 0, 2.3, -1.2, pink, { rz: Math.PI / 2 })
  // The wall of the splash at the bottom.
  model.pill(0.15, 1.8, 0, 0.13, 1.46, yellow, { rz: Math.PI / 2 })
  model.pill(0.15, 0.7, -1, 0.13, 1.08, pink, { rx: Math.PI / 2 })
  model.pill(0.15, 0.7, 1, 0.13, 1.08, pink, { rx: Math.PI / 2 })
  return model
}

function tubeBetween(y0: number, z0: number, y1: number, z1: number) {
  const tube = new Model().pill(0.135, Math.hypot(y1 - y0, z1 - z0) - 0.06, 0, 0, 0, 0).geometry()
  tube.deleteAttribute('color')
  return tube
}

/** How high and how far down the slide a rider is, 0 at the top and 1 at the bottom: [height, distance from the middle]. */
export function slideAt(t: number): [number, number] {
  const u = Math.min(1, Math.max(0, t))
  // Steep, then flat, with a bump in the middle.
  const drop = 1.42 * (1 - u) ** 1.55
  return [drop + Math.exp(-((u - 0.6) ** 2) / 0.008) * 0.1 + 0.03, -1.05 + u * 2.35]
}
