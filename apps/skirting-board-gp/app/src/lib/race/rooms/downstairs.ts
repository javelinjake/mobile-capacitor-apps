import type { Box } from '@ld/skirting-board-gp-core'
import type { Kit } from './kit'
import * as THREE from 'three'
import { PALETTE } from '../palette'
import { path } from './kit'

const { fill, fillLight, fillDark, accents } = PALETTE

/** Book spines side by side along `x`, standing on `y`. */
function books(kit: Kit, x0: number, x1: number, y: number, z0: number, z1: number, tall: number) {
  let x = x0
  for (let index = 0; x < x1 - 0.03; index++) {
    const width = 0.035 + (index * 7 % 4) * 0.012
    const height = tall * (0.72 + (index * 5 % 4) * 0.09)
    kit.solid.box(x, y, z0, Math.min(x1, x + width), y + height, z1, index % 4 === 1 ? accents[index % accents.length]! : fillLight)
    x += width + 0.004
  }
}

/** Books lying flat in an untidy pile that fills `box`. */
function pile(kit: Kit, box: Box) {
  const count = Math.max(2, Math.round((box.y1 - box.y0) / 0.05))
  const thick = (box.y1 - box.y0) / count
  for (let index = 0; index < count; index++) {
    const inset = (index * 5 % 3) * 0.012
    kit.solid.box(box.x0 + inset, index * thick, box.z0 + 0.024 - inset, box.x1 - 0.024 + inset, (index + 1) * thick, box.z1 - inset, index % 3 === 1 ? accents[index % accents.length]! : index % 2 ? fill : fillLight)
  }
}

/** An armchair or a sofa: a raised seat with a back along one side and arms at the ends. */
function seat(kit: Kit, id: string, back: 'back' | 'left' | 'right', cushions: number, sketch = kit.solid) {
  const box = kit.one(id)
  kit.legs(id)
  sketch.box(box.x0, box.y0, box.z0, box.x1, box.y1, box.z1, fill)
  const arm = 0.11
  const high = box.y1 + 0.34
  if (back === 'back') {
    sketch.box(box.x0, box.y1, box.z0, box.x1, high, box.z0 + 0.16, fill)
    for (const x of [box.x0, box.x1 - arm])
      sketch.box(x, box.y1, box.z0 + 0.16, x + arm, box.y1 + 0.16, box.z1, fill)
    const wide = (box.x1 - box.x0 - 2 * arm) / cushions
    for (let index = 0; index < cushions; index++)
      sketch.box(box.x0 + arm + index * wide + 0.01, box.y1, box.z0 + 0.17, box.x0 + arm + (index + 1) * wide - 0.01, box.y1 + 0.07, box.z1 - 0.01, fillLight)
    return
  }
  const [x0, x1] = back === 'left' ? [box.x0, box.x0 + 0.16] : [box.x1 - 0.16, box.x1]
  sketch.box(x0, box.y1, box.z0, x1, high, box.z1, fill)
  for (const z of [box.z0, box.z1 - arm])
    sketch.box(box.x0, box.y1, z, box.x1, box.y1 + 0.16, z + arm, fill)
  sketch.box(back === 'left' ? x1 : box.x0, box.y1, box.z0 + arm, back === 'left' ? box.x1 : x0, box.y1 + 0.07, box.z1 - arm, fillLight)
}

export function landing(kit: Kit) {
  const { solid } = kit
  const rail = kit.one('banister')
  const mid = (rail.z0 + rail.z1) / 2
  solid.box(rail.x0, rail.y1 - 0.05, rail.z0, rail.x1, rail.y1, rail.z1, fillLight)
  for (let x = rail.x0 + 0.12; x < rail.x1 - 0.06; x += 0.12)
    solid.box(x - 0.012, 0, mid - 0.012, x + 0.012, rail.y1 - 0.05, mid + 0.012, fill)
  for (const x of [rail.x0 + 0.03, rail.x1 - 0.03]) {
    solid.box(x - 0.03, 0, rail.z0, x + 0.03, rail.y1 + 0.06, rail.z1, fill)
    kit.ball(x, rail.y1 + 0.1, mid, 0.045, fillLight)
  }
  // The stairs going down from the landing, as a drawing on the floor.
  const stairs: number[] = []
  for (let step = 0; step <= 6; step++)
    stairs.push(1.05 + step * 0.25, 0.002, 1.38, 1.05 + step * 0.25, 0.002, 1.78)
  stairs.push(1.05, 0.002, 1.38, 2.55, 0.002, 1.38, 1.05, 0.002, 1.78, 2.55, 0.002, 1.78)
  solid.segments(stairs)
  const linen = kit.one('linen')
  kit.block('linen', fill)
  solid.box(linen.x0 - 0.01, linen.y1, linen.z0 - 0.01, linen.x1 + 0.01, linen.y1 + 0.03, linen.z1 + 0.01, fillLight)
  // A washing basket, with a sock over the side.
  const basket = kit.one('basket')
  const [bx, bz] = [(basket.x0 + basket.x1) / 2, (basket.z0 + basket.z1) / 2]
  kit.cylinder(bx, 0, bz, 0.2, 0.15, 0.3, fill)
  for (const [dx, dz, colour] of [[-0.06, 0.02, fillLight], [0.07, -0.04, accents[0]!], [0.02, 0.09, accents[3]!]] as const)
    kit.ball(bx + dx, 0.31, bz + dz, 0.09, colour)
  kit.frame('back', 0.6, 1.0, 0.85, 1.3)
  kit.frame('back', 1.15, 1.45, 0.95, 1.25)
  kit.frame('back', 2.3, 2.95, 0.8, 1.3)
  // A door in the left wall.
  kit.wall.segments(path([0.002, 0, 0.9], [0.002, 1.45, 0.9], [0.002, 1.45, 1.6], [0.002, 0, 1.6]))
  kit.ball(0.03, 0.68, 1.5, 0.025, fillLight)
}

export function study(kit: Kit) {
  const { solid } = kit
  const shelf = kit.one('bookcase')
  solid.box(shelf.x0, 0, 0, shelf.x1, shelf.y1, 0.02, fillDark)
  for (const x of [shelf.x0, shelf.x1 - 0.03])
    solid.box(x, 0, 0, x + 0.03, shelf.y1, shelf.z1, fill)
  for (let level = 0; level < 5; level++) {
    const y = level * (shelf.y1 - 0.03) / 4
    solid.box(shelf.x0, y, 0.02, shelf.x1, y + 0.03, shelf.z1, fill)
    if (level < 4)
      books(kit, shelf.x0 + 0.05, shelf.x1 - (level % 2 ? 0.3 : 0.06), y + 0.03, 0.05, shelf.z1 - 0.03, 0.28)
  }
  const globe = kit.one('globe')
  const [gx, gz] = [(globe.x0 + globe.x1) / 2, (globe.z0 + globe.z1) / 2]
  kit.cylinder(gx, 0, gz, 0.12, 0.15, 0.03, fill)
  kit.cylinder(gx, 0.03, gz, 0.018, 0.018, 0.25, fillLight)
  kit.ball(gx, 0.44, gz, 0.17, fillLight)
  seat(kit, 'armchair', 'left', 1)
  for (const box of kit.all('books'))
    pile(kit, box)
  // A map of the house, with a pin in it.
  kit.frame('back', 1.9, 2.9, 0.75, 1.4)
  kit.wall.segments([
    ...path([2.0, 0.85, 0.02], [2.35, 1.0, 0.02], [2.5, 0.9, 0.02], [2.8, 1.25, 0.02]),
    ...path([2.05, 1.3, 0.02], [2.3, 1.2, 0.02], [2.45, 1.32, 0.02]),
  ])
  kit.ball(2.5, 0.9, 0.03, 0.022, accents[0]!, kit.solid, false)
}

export function kitchen(kit: Kit) {
  const { solid, ghost } = kit
  const units = kit.one('units')
  solid.box(units.x0, 0, 0, units.x1, 0.06, units.z1 - 0.05, fillDark)
  solid.box(units.x0, 0.06, 0, units.x1, units.y1 - 0.04, units.z1 - 0.02, fill)
  solid.box(units.x0, units.y1 - 0.04, 0, units.x1, units.y1, units.z1, fillLight)
  const front = units.z1 - 0.017
  const doors = 5
  const wide = (units.x1 - units.x0) / doors
  for (let index = 0; index < doors; index++) {
    const x = units.x0 + index * wide
    solid.segments(path([x + 0.03, 0.1, front], [x + 0.03, 0.8, front], [x + wide - 0.03, 0.8, front], [x + wide - 0.03, 0.1, front], [x + 0.03, 0.1, front]))
    solid.segments(path([x + wide - 0.08, 0.6, front + 0.01], [x + wide - 0.08, 0.72, front + 0.01]))
  }
  // A hob, a sink with its tap, and a kettle.
  for (const [dx, dz] of [[0, 0], [0.22, 0], [0, 0.2], [0.22, 0.2]] as const)
    kit.cylinder(0.5 + dx, units.y1, 0.17 + dz, 0.075, 0.075, 0.008, fillDark)
  solid.box(1.5, units.y1, 0.12, 2.0, units.y1 + 0.006, 0.45, fillDark)
  kit.cylinder(1.75, units.y1, 0.08, 0.012, 0.014, 0.2, fillLight)
  solid.segments(path([1.75, units.y1 + 0.2, 0.08], [1.75, units.y1 + 0.2, 0.22], [1.75, units.y1 + 0.15, 0.22]))
  kit.cylinder(2.4, units.y1, 0.28, 0.06, 0.09, 0.16, accents[0]!)
  const fridge = kit.one('fridge')
  kit.block('fridge', fillLight)
  solid.segments([
    ...path([fridge.x0, 0.95, fridge.z1 + 0.002], [fridge.x1, 0.95, fridge.z1 + 0.002]),
    ...path([fridge.x0 + 0.05, 1.05, fridge.z1 + 0.015], [fridge.x0 + 0.05, 1.3, fridge.z1 + 0.015]),
    ...path([fridge.x0 + 0.05, 0.6, fridge.z1 + 0.015], [fridge.x0 + 0.05, 0.85, fridge.z1 + 0.015]),
  ])
  for (const [x, y, index] of [[3.1, 1.25, 1], [3.24, 1.12, 2], [3.05, 1.08, 4]] as const)
    solid.box(x, y, fridge.z1, x + 0.05, y + 0.05, fridge.z1 + 0.01, accents[index]!, false)
  kit.legs('table')
  const table = kit.one('table')
  ghost.box(table.x0, table.y0, table.z0, table.x1, table.y1, table.z1, fillLight)
  const stool = kit.one('stool')
  const [sx, sz] = [(stool.x0 + stool.x1) / 2, (stool.z0 + stool.z1) / 2]
  kit.cylinder(sx, stool.y1 - 0.05, sz, 0.17, 0.17, 0.05, fillLight)
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const)
    solid.box(sx + dx * 0.11 - 0.015, 0, sz + dz * 0.11 - 0.015, sx + dx * 0.11 + 0.015, stool.y1 - 0.05, sz + dz * 0.11 + 0.015, fill)
  // The glass that made the puddle.
  const glass = new THREE.CylinderGeometry(0.045, 0.035, 0.13, 12, 1, true)
  glass.rotateZ(Math.PI / 2.2)
  glass.translate(1.78, 0.05, 2.38)
  solid.add(glass, fillLight, 30)
  kit.frame('left', 1.2, 1.8, 0.8, 1.3)
}

export function lounge(kit: Kit) {
  const { solid } = kit
  seat(kit, 'sofa', 'back', 3, kit.ghost)
  const table = kit.one('coffee-table')
  kit.legs('coffee-table')
  kit.block('coffee-table', fillLight)
  // The remote, a mug and a magazine.
  solid.box(1.1, table.y1, 1.45, 1.17, table.y1 + 0.02, 1.68, fillDark)
  kit.cylinder(1.72, table.y1, 1.5, 0.04, 0.035, 0.08, accents[0]!)
  solid.box(1.32, table.y1, 1.52, 1.55, table.y1 + 0.012, 1.74, accents[3]!)
  seat(kit, 'armchair', 'right', 1)
  // A television on the left wall.
  kit.wall.box(0, 0.62, 1.05, 0.03, 1.32, 2.3, fillDark)
  kit.wall.segments(path([0.032, 0.68, 1.1], [0.032, 1.27, 1.1], [0.032, 1.27, 2.25], [0.032, 0.68, 2.25], [0.032, 0.68, 1.1]))
  kit.frame('back', 1.2, 1.7, 0.95, 1.35)
  kit.frame('back', 1.95, 2.6, 0.9, 1.4)
  // A standard lamp behind the sofa's end.
  kit.cylinder(3.6, 0, 0.14, 0.09, 0.1, 0.02, fill)
  kit.cylinder(3.6, 0.02, 0.14, 0.012, 0.012, 1.1, fillLight)
  kit.cylinder(3.6, 1.12, 0.14, 0.08, 0.14, 0.2, accents[1]!)
}

export function hall(kit: Kit) {
  const { solid } = kit
  const radiator = kit.one('radiator')
  for (let x = radiator.x0; x < radiator.x1 - 0.05; x += 0.1)
    solid.box(x, radiator.y0, radiator.z0, x + 0.07, radiator.y1, radiator.z1, fillLight)
  // Three pairs of shoes, toes to the wall.
  const shoes = kit.one('shoes')
  for (let index = 0; index < 5; index++) {
    const x = shoes.x0 + 0.02 + index * 0.135
    const colour = index < 2 ? accents[0]! : index < 4 ? fillLight : accents[4]!
    solid.box(x, 0, shoes.z0 + 0.02, x + 0.09, 0.05, shoes.z1 - 0.02, colour)
    solid.box(x + 0.005, 0.05, shoes.z0 + 0.15, x + 0.085, shoes.y1, shoes.z1 - 0.03, colour)
  }
  const stand = kit.one('umbrellas')
  const [ux, uz] = [(stand.x0 + stand.x1) / 2, (stand.z0 + stand.z1) / 2]
  kit.cylinder(ux, 0, uz, 0.09, 0.08, 0.32, fill)
  for (const [dx, dz, index] of [[-0.03, 0.02, 0], [0.035, -0.02, 3]] as const) {
    kit.cylinder(ux + dx, 0.05, uz + dz, 0.022, 0.01, 0.42, accents[index]!)
    kit.cylinder(ux + dx, 0.47, uz + dz, 0.006, 0.006, 0.12, fillLight)
  }
  // Coats on their hooks, over the radiator's end.
  kit.wall.box(3.2, 1.28, 0, 4.4, 1.36, 0.03, fillLight)
  for (const [index, x] of [3.4, 3.72, 4.08].entries()) {
    const coat = new THREE.CylinderGeometry(0.06, 0.15, 0.62, 7)
    coat.scale(1, 1, 0.45)
    coat.translate(x, 0.97, 0.08)
    kit.wall.add(coat, index === 1 ? accents[3]! : fillLight, 20)
  }
  // The front door, its letterbox, and the post on the mat.
  kit.wall.box(0, 0, 0.5, 0.02, 1.48, 1.4, fill)
  kit.wall.segments([
    ...path([0.022, 0.72, 0.85], [0.022, 0.72, 1.05], [0.022, 0.78, 1.05], [0.022, 0.78, 0.85], [0.022, 0.72, 0.85]),
    ...path([0.022, 0.95, 0.6], [0.022, 1.38, 0.6], [0.022, 1.38, 1.3], [0.022, 0.95, 1.3], [0.022, 0.95, 0.6]),
  ])
  kit.frame('back', 0.6, 1.2, 0.85, 1.35)
}
