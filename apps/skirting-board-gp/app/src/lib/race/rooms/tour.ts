import type { Kit } from './kit'
import * as THREE from 'three'
import { PALETTE } from '../palette'
import { path, WALL_HEIGHT } from './kit'
import { plant } from './outside'

const { fill, fillLight, fillDark, accents, leaf, leafDark, terracotta } = PALETTE

/** The rooms only met on tour, furnished from the boxes in core's `tour-rooms.ts`. */
export function bathroom(kit: Kit) {
  const { solid, ghost, wall } = kit
  // The bath, see-through: the road runs under it.
  const bath = kit.one('bath')
  kit.legs('bath')
  ghost.box(bath.x0, bath.y0, bath.z0, bath.x1, bath.y1, bath.z1, fillLight)
  solid.segments([
    ...path([bath.x0, bath.y1, bath.z0], [bath.x1, bath.y1, bath.z0], [bath.x1, bath.y1, bath.z1], [bath.x0, bath.y1, bath.z1], [bath.x0, bath.y1, bath.z0]),
    ...path([bath.x0 + 0.08, bath.y1, bath.z0 + 0.08], [bath.x1 - 0.08, bath.y1, bath.z0 + 0.08], [bath.x1 - 0.08, bath.y1, bath.z1 - 0.08], [bath.x0 + 0.08, bath.y1, bath.z1 - 0.08], [bath.x0 + 0.08, bath.y1, bath.z0 + 0.08]),
  ])
  for (const z of [0.36, 0.54])
    kit.cylinder(bath.x1 - 0.04, bath.y1, z, 0.018, 0.022, 0.09, accents[3]!, solid, 8)
  // The shower, and a rail with its curtain pushed back.
  wall.segments([...path([2.4, 0.5, 0.012], [2.4, 1.4, 0.012], [2.4, 1.4, 0.3]), ...path([0.95, WALL_HEIGHT - 0.05, 0.86], [2.6, WALL_HEIGHT - 0.05, 0.86])])
  kit.cylinder(2.4, 1.36, 0.3, 0.02, 0.075, 0.03, fillLight, wall)
  wall.segments(Array.from({ length: 6 }, (_, fold) => path([1.0 + fold * 0.05, WALL_HEIGHT - 0.05, 0.86], [1.0 + fold * 0.05, 0.62, 0.86])).flat())
  const stool = kit.one('stool')
  const [sx, sz] = [(stool.x0 + stool.x1) / 2, (stool.z0 + stool.z1) / 2]
  kit.cylinder(sx, stool.y1 - 0.05, sz, 0.17, 0.17, 0.05, fillLight, solid, 18)
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const)
    kit.cylinder(sx + dx * 0.09, 0, sz + dz * 0.09, 0.014, 0.018, stool.y1 - 0.05, fill, solid, 6)
  // A folded towel on it.
  solid.box(sx - 0.09, stool.y1, sz - 0.07, sx + 0.09, stool.y1 + 0.04, sz + 0.07, accents[4]!)
  const basin = kit.one('basin')
  const [bx, bz] = [(basin.x0 + basin.x1) / 2, (basin.z0 + basin.z1) / 2]
  kit.cylinder(bx, 0, bz, 0.06, 0.09, basin.y1 - 0.14, fill)
  kit.cylinder(bx, basin.y1 - 0.14, bz, 0.175, 0.1, 0.14, fillLight, solid, 18)
  kit.cylinder(bx, basin.y1, bz, 0.14, 0.14, 0.004, PALETTE.surfaces.wet, solid, 18)
  kit.cylinder(bx, basin.y1, bz - 0.12, 0.012, 0.014, 0.1, accents[3]!, solid, 6)
  // The duck was here first.
  const duck = kit.one('duck')
  const [dx, dz] = [(duck.x0 + duck.x1) / 2, (duck.z0 + duck.z1) / 2]
  kit.ball(dx, 0.055, dz, 0.075, accents[1]!)
  kit.ball(dx + 0.05, 0.13, dz, 0.042, accents[1]!)
  solid.box(dx + 0.085, 0.118, dz - 0.014, dx + 0.115, 0.13, dz + 0.014, accents[0]!, false)
  // Splashback tiles, a mirror and a towel rail.
  wall.segments([0.2, 0.4, 0.6, 0.8].flatMap(y => path([0, y + 0.1, 0.004], [3.5, y + 0.1, 0.004])))
  kit.frame('left', 1.6, 2.2, 0.8, 1.35)
  wall.box(0.02, 0.5, 2.4, 0.04, 0.9, 2.8, accents[2]!)
}

export function playroom(kit: Kit) {
  const { solid, wall } = kit
  // A tower of alphabet blocks, not quite straight.
  const blocks = kit.one('blocks')
  const size = 0.165
  for (let layer = 0; layer < 3; layer++) {
    for (const [index, [dx, dz]] of ([[0, 0], [1, 0], [0, 1], [1, 1]] as const).entries()) {
      if (layer === 2 && index > 0)
        continue
      const shift = layer * 0.012
      const [x, z] = [blocks.x0 + 0.01 + dx * (size + 0.012) + shift, blocks.z0 + 0.01 + dz * (size + 0.012) + shift]
      solid.box(x, layer * size, z, x + size, (layer + 1) * size - 0.004, z + size, accents[(index + layer * 2) % accents.length]!)
    }
  }
  // The rocking horse.
  const horse = kit.one('horse')
  const [hx, hz] = [(horse.x0 + horse.x1) / 2, (horse.z0 + horse.z1) / 2]
  const rocker = (z: number) => path(...Array.from({ length: 9 }, (_, index): [number, number, number] => {
    const t = index / 4 - 1
    return [hx + t * 0.3, 0.012 + t * t * 0.09, z]
  }))
  solid.segments([...rocker(hz - 0.13), ...rocker(hz + 0.13)])
  solid.box(hx - 0.2, 0.3, hz - 0.085, hx + 0.18, 0.46, hz + 0.085, terracotta)
  for (const [dx, dz] of [[-0.16, -0.1], [0.14, -0.1], [-0.16, 0.08], [0.14, 0.08]] as const)
    solid.box(hx + dx, 0.03, hz + dz, hx + dx + 0.035, 0.31, hz + dz + 0.03, fill)
  solid.box(hx + 0.12, 0.42, hz - 0.05, hx + 0.22, 0.6, hz + 0.05, terracotta)
  solid.box(hx + 0.16, 0.52, hz - 0.045, hx + 0.31, 0.61, hz + 0.045, terracotta)
  solid.box(hx - 0.07, 0.46, hz - 0.09, hx + 0.08, 0.485, hz + 0.09, accents[4]!)
  // The dolls' house, front open.
  const house = kit.one('dolls-house')
  const roof = house.y1 - 0.28
  solid.box(house.x0, 0, house.z0, house.x1, roof, house.z1, fill)
  const gable = new THREE.Shape([[house.x0 - 0.04, roof], [house.x1 + 0.04, roof], [(house.x0 + house.x1) / 2, house.y1]].map(([x, y]) => new THREE.Vector2(x, y)))
  const tiles = new THREE.ExtrudeGeometry(gable, { depth: house.z1 - house.z0 + 0.04, bevelEnabled: false })
  tiles.translate(0, 0, house.z0 - 0.02)
  solid.add(tiles, accents[4]!, 20)
  const front = house.z1 + 0.004
  for (const x of [house.x0 + 0.08, house.x0 + 0.28, house.x0 + 0.48]) {
    for (const y of [0.1, 0.38])
      solid.box(x, y, front - 0.004, x + 0.14, y + 0.17, front, y > 0.2 || x > house.x0 + 0.1 ? accents[1]! : accents[3]!)
  }
  const drum = kit.one('drum')
  const [cx, cz] = [(drum.x0 + drum.x1) / 2, (drum.z0 + drum.z1) / 2]
  kit.cylinder(cx, 0, cz, 0.17, 0.17, drum.y1, accents[4]!, solid, 18)
  kit.cylinder(cx, drum.y1, cz, 0.165, 0.165, 0.008, PALETTE.chequer, solid, 18)
  solid.segments(Array.from({ length: 12 }, (_, index) => {
    const at = (step: number, y: number): [number, number, number] => [cx + Math.cos(step * Math.PI / 6) * 0.175, y, cz + Math.sin(step * Math.PI / 6) * 0.175]
    return path(at(index, index % 2 ? 0.01 : drum.y1), at(index + 1, index % 2 ? drum.y1 : 0.01))
  }).flat())
  // Crayon drawings, and a string of flags.
  kit.frame('left', 1.2, 1.6, 0.6, 0.9, PALETTE.chequer)
  kit.frame('left', 1.75, 2.15, 0.7, 1.0, PALETTE.chequer)
  wall.segments([...path([0.018, 0.7, 1.28], [0.018, 0.84, 1.4], [0.018, 0.7, 1.52], [0.018, 0.7, 1.28]), ...path([0.018, 0.78, 1.82], [0.018, 0.9, 1.95], [0.018, 0.8, 2.08])])
  kit.bunting([0.05, 1.5, 0.05], [2.9, 1.5, 0.05], 12)
}

export function cellar(kit: Kit) {
  const { solid, wall, floor } = kit
  // The wine rack: bottles end on, towards the camera.
  const rack = kit.one('rack')
  solid.box(rack.x0, 0, rack.z0, rack.x1, rack.y1, rack.z0 + 0.03, fill)
  solid.box(rack.x0, 0, rack.z1 - 0.03, rack.x1, rack.y1, rack.z1, fill)
  for (let shelf = 0; shelf <= 4; shelf++) {
    const y = 0.03 + shelf * 0.195
    solid.box(rack.x0, y, rack.z0 + 0.03, rack.x1, y + 0.018, rack.z1 - 0.03, fillLight)
    for (let bottle = 0; bottle < 6; bottle++) {
      // Nothing on the top, and a few already drunk.
      if (shelf === 4 || (bottle * 5 + shelf * 3) % 7 === 0)
        continue
      const z = rack.z0 + 0.1 + bottle * 0.14
      const round = new THREE.CylinderGeometry(0.045, 0.045, 0.2, 10)
      round.rotateZ(Math.PI / 2)
      round.translate((rack.x0 + rack.x1) / 2, y + 0.064, z)
      solid.add(round, (bottle + shelf) % 3 ? leafDark : leaf, 30)
    }
  }
  const coal = kit.one('coal')
  for (const [dx, y, dz, radius] of [[0.05, 0.03, 0.05, 0.055], [0.13, 0.03, 0.1, 0.05], [0.06, 0.03, 0.15, 0.05], [0.09, 0.085, 0.1, 0.04]] as const)
    kit.ball(coal.x0 + dx, y, coal.z0 + dz, radius, fillDark)
  // Stone walls, a coal hatch with daylight in it, and a bare bulb.
  const stones: number[] = []
  for (let row = 0; row < 5; row++) {
    const y = 0.25 + row * 0.26
    stones.push(...path([0, y, 0.004], [floor.x1, y, 0.004]), ...path([0.004, y, 0], [0.004, y, floor.z1]))
    for (let x = (row % 2) * 0.3 + 0.3; x < floor.x1; x += 0.6)
      stones.push(...path([x, y, 0.004], [x, Math.min(WALL_HEIGHT, y + 0.26), 0.004]))
    for (let z = (row % 2) * 0.3 + 0.3; z < floor.z1; z += 0.6)
      stones.push(...path([0.004, y, z], [0.004, Math.min(WALL_HEIGHT, y + 0.26), z]))
  }
  wall.segments(stones)
  wall.box(1.3, 1.1, 0, 1.9, 1.4, 0.02, accents[3]!)
  solid.segments(path([1.7, WALL_HEIGHT + 0.3, 1.5], [1.7, 1.32, 1.5]))
  kit.ball(1.7, 1.27, 1.5, 0.05, accents[1]!)
  // The steps down, in the corner.
  for (let step = 0; step < 3; step++)
    wall.box(floor.x1 - 0.5, 0, 0, floor.x1, 0.2 + step * 0.2, 0.2 - step * 0.06, fill)
}

export function utility(kit: Kit) {
  const { solid, wall } = kit
  for (const [index, id] of (['washer', 'dryer'] as const).entries()) {
    const box = kit.one(id)
    kit.block(id, index ? fill : fillLight)
    const [x, y, z] = [(box.x0 + box.x1) / 2, 0.4, box.z1]
    const ring = new THREE.CylinderGeometry(0.2, 0.2, 0.03, 20)
    ring.rotateX(Math.PI / 2)
    ring.translate(x, y, z + 0.012)
    solid.add(ring, fill, 30)
    const glass = new THREE.CylinderGeometry(0.145, 0.145, 0.03, 20)
    glass.rotateX(Math.PI / 2)
    glass.translate(x, y, z + 0.02)
    solid.add(glass, index ? accents[0]! : PALETTE.surfaces.wet, 30)
    solid.box(box.x0 + 0.05, box.y1 - 0.14, z, box.x1 - 0.05, box.y1 - 0.05, z + 0.006, fillDark)
    solid.box(box.x1 - 0.14, box.y1 - 0.115, z + 0.006, box.x1 - 0.09, box.y1 - 0.07, z + 0.02, accents[1]!, false)
  }
  // Powder and pegs on top.
  solid.box(0.18, 0.85, 0.14, 0.36, 1.1, 0.24, accents[4]!)
  kit.cylinder(1.08, 0.85, 0.24, 0.075, 0.06, 0.13, accents[2]!)
  const basket = kit.one('basket')
  solid.box(basket.x0, 0, basket.z0, basket.x1, basket.y1 - 0.06, basket.z1, fill)
  for (const [dx, dz, colour] of [[0.12, 0.12, fillLight], [0.28, 0.24, accents[3]!], [0.38, 0.14, accents[4]!]] as const)
    kit.ball(basket.x0 + dx, basket.y1 - 0.06, basket.z0 + dz, 0.09, colour)
  // An iron, standing on its plate. Off, probably.
  const iron = kit.one('iron')
  const mid = (iron.x0 + iron.x1) / 2
  const plate = new THREE.Shape([[-0.09, 0], [0.09, 0], [0.09, 0.26], [0, 0.42], [-0.09, 0.26]].map(([x, y]) => new THREE.Vector2(x, y)))
  const sole = new THREE.ExtrudeGeometry(plate, { depth: 0.035, bevelEnabled: false })
  sole.rotateX(-Math.PI / 2)
  sole.translate(mid, 0, iron.z1 - 0.03)
  solid.add(sole, fillLight, 20)
  solid.box(mid - 0.055, 0.035, iron.z0 + 0.16, mid + 0.055, 0.1, iron.z1 - 0.06, accents[3]!)
  solid.segments(path([mid, 0.1, iron.z1 - 0.08], [mid, 0.17, iron.z1 - 0.08], [mid, 0.17, iron.z0 + 0.18], [mid, 0.1, iron.z0 + 0.18]))
  // Washing on a line across the room.
  const line = (t: number): [number, number, number] => [0.02 + t * 3.1, WALL_HEIGHT - 0.03 - 0.1 * 4 * t * (1 - t), 0.75]
  wall.segments(path(...Array.from({ length: 13 }, (_, index) => line(index / 12))))
  for (const [t, wide, long, colour] of [[0.52, 0.2, 0.3, fillLight], [0.64, 0.1, 0.2, accents[4]!], [0.7, 0.1, 0.2, accents[4]!], [0.82, 0.24, 0.26, accents[2]!]] as const) {
    const [x, y, z] = line(t)
    wall.box(x - wide / 2, y - long, z - 0.004, x + wide / 2, y, z + 0.004, colour)
  }
  wall.box(1.6, 0.9, 0, 2.9, 0.93, 0.18, fillLight)
  for (const [x, colour] of [[1.72, accents[0]!], [1.92, accents[3]!], [2.6, accents[2]!]] as const)
    kit.cylinder(x, 0.93, 0.09, 0.05, 0.06, 0.18, colour, wall)
}

export function shed(kit: Kit) {
  const { solid, wall, floor } = kit
  const seeds = kit.one('seeds')
  kit.block('seeds', fill)
  for (let tray = 0; tray < 3; tray++) {
    const x = seeds.x0 + 0.04 + tray * 0.185
    solid.box(x, seeds.y1, seeds.z0 + 0.08, x + 0.16, seeds.y1 + 0.04, seeds.z1 - 0.06, terracotta)
    for (let plant = 0; plant < 4; plant++)
      kit.ball(x + 0.045 + (plant % 2) * 0.07, seeds.y1 + 0.065, seeds.z0 + 0.15 + Math.floor(plant / 2) * 0.13, 0.03, plant % 3 ? leaf : leafDark, solid, false)
  }
  // Two sacks, one leaning on the other.
  const sack = kit.one('sack')
  solid.box(sack.x0, 0, sack.z0 + 0.04, sack.x0 + 0.27, sack.y1 - 0.02, sack.z1 - 0.02, terracotta)
  solid.box(sack.x0 + 0.28, 0, sack.z0 + 0.02, sack.x1, sack.y1 - 0.08, sack.z1 - 0.03, fillLight)
  solid.box(sack.x0 + 0.05, sack.y1 - 0.02, sack.z0 + 0.12, sack.x0 + 0.22, sack.y1 + 0.03, sack.z1 - 0.1, terracotta)
  // The mower, with its handle folded.
  const mower = kit.one('mower')
  solid.box(mower.x0 + 0.03, 0.06, mower.z0 + 0.04, mower.x1 - 0.03, 0.2, mower.z1 - 0.04, accents[4]!)
  kit.cylinder((mower.x0 + mower.x1) / 2, 0.2, (mower.z0 + mower.z1) / 2, 0.09, 0.11, 0.11, fillDark)
  for (const x of [mower.x0 + 0.07, mower.x1 - 0.07]) {
    for (const z of [mower.z0 + 0.02, mower.z1 - 0.02])
      kit.wheel(x, 0.06, z, 0.06, 0.03, fillDark, 'z')
  }
  solid.segments([mower.z0 + 0.08, mower.z1 - 0.08].flatMap(z => path([mower.x0 + 0.05, 0.18, z], [mower.x1 - 0.02, 0.46, z])))
  solid.segments(path([mower.x1 - 0.02, 0.46, mower.z0 + 0.08], [mower.x1 - 0.02, 0.46, mower.z1 - 0.08]))
  // Flower pots, stacked.
  const pots = kit.one('pots')
  const [px, pz] = [(pots.x0 + pots.x1) / 2, (pots.z0 + pots.z1) / 2]
  for (let index = 0; index < 3; index++)
    kit.cylinder(px, index * 0.09, pz, 0.12 - index * 0.008, 0.085, 0.15, terracotta)
  // Board walls, tools on their hooks and a cobwebbed window.
  wall.segments(Array.from({ length: 5 }, (_, index) => 0.25 + index * 0.28).flatMap(y => [...path([0, y, 0.004], [floor.x1, y, 0.004]), ...path([0.004, y, 0], [0.004, y, floor.z1])]))
  wall.segments([
    ...path([2.7, 1.35, 0.02], [2.7, 0.55, 0.02]),
    ...path([2.6, 0.55, 0.02], [2.8, 0.55, 0.02], [2.8, 0.38, 0.02], [2.6, 0.38, 0.02], [2.6, 0.55, 0.02]),
    ...path([3.0, 1.35, 0.02], [3.0, 0.5, 0.02]),
    ...[2.9, 2.95, 3.0, 3.05, 3.1].flatMap(x => path([x, 0.5, 0.02], [x, 0.36, 0.02])),
    ...path([2.9, 0.5, 0.02], [3.1, 0.5, 0.02]),
    ...path([3.35, 1.3, 0.02], [3.35, 0.7, 0.02], [3.55, 0.62, 0.02], [3.42, 0.58, 0.02], [3.3, 0.64, 0.02]),
  ])
  kit.frame('left', 0.9, 1.7, 0.75, 1.3, accents[3]!)
  wall.segments([...path([0.02, 1.02, 0.9], [0.02, 1.02, 1.7]), ...path([0.02, 0.75, 1.3], [0.02, 1.3, 1.3]), ...path([0.02, 1.3, 1.1], [0.02, 1.18, 0.9])])
}

export function terrace(kit: Kit) {
  const { solid, wall, floor } = kit
  // The skylight, lit from the room below.
  const sky = kit.one('skylight')
  solid.box(sky.x0, 0, sky.z0, sky.x1, sky.y1 - 0.06, sky.z1, fill)
  const glass = new THREE.CylinderGeometry(0.001, Math.SQRT1_2, 0.1, 4, 1)
  glass.rotateY(Math.PI / 4)
  glass.scale(sky.x1 - sky.x0, 1, sky.z1 - sky.z0)
  glass.translate((sky.x0 + sky.x1) / 2, sky.y1 - 0.01, (sky.z0 + sky.z1) / 2)
  solid.add(glass, accents[1]!, 10)
  const table = kit.one('table')
  kit.legs('table')
  solid.box(table.x0, table.y0, table.z0, table.x1, table.y1, table.z1, fillLight)
  kit.cylinder(table.x0 + 0.18, table.y1, table.z0 + 0.2, 0.035, 0.025, 0.1, accents[4]!)
  kit.cylinder(table.x1 - 0.2, table.y1, table.z1 - 0.2, 0.05, 0.05, 0.015, fill)
  // A parasol, shut, through the middle of the table.
  const [tx, tz] = [(table.x0 + table.x1) / 2, (table.z0 + table.z1) / 2]
  kit.cylinder(tx, table.y1, tz, 0.012, 0.012, 0.9, fillLight, solid, 6)
  kit.cylinder(tx, table.y1 + 0.35, tz, 0.012, 0.075, 0.55, accents[4]!, solid, 8)
  // Lavender in a trough.
  const trough = kit.one('lavender')
  solid.box(trough.x0, 0, trough.z0, trough.x1, 0.14, trough.z1, terracotta)
  for (let stem = 0; stem < 10; stem++) {
    const [x, z] = [trough.x0 + 0.05 + stem * 0.06, trough.z0 + 0.07 + (stem % 3) * 0.05]
    solid.segments(path([x, 0.14, z], [x + (stem % 2 ? 0.01 : -0.01), 0.24, z]))
    kit.ball(x + (stem % 2 ? 0.01 : -0.01), 0.265, z, 0.022, PALETTE.paints.plum, solid, false)
  }
  // The gull, who is not leaving.
  const gull = kit.one('gull')
  const [gx, gz] = [(gull.x0 + gull.x1) / 2, (gull.z0 + gull.z1) / 2]
  solid.segments([...path([gx, 0, gz - 0.02], [gx, 0.1, gz - 0.02]), ...path([gx, 0, gz + 0.02], [gx, 0.1, gz + 0.02])])
  kit.ball(gx, 0.15, gz, 0.07, PALETTE.chequer)
  kit.ball(gx + 0.05, 0.245, gz, 0.04, PALETTE.chequer)
  solid.box(gx + 0.08, 0.235, gz - 0.008, gx + 0.12, 0.248, gz + 0.008, accents[0]!, false)
  // Lights along the fence, a chimney with a pot, and plants in the corner.
  const lights: number[] = []
  for (let x = 0.2; x < floor.x1; x += 0.4) {
    lights.push(...path([x, 1.1, 0], [x + 0.2, 1.03, 0], [x + 0.4, 1.1, 0]))
    kit.ball(x + 0.2, 1.0, 0, 0.025, accents[1]!, wall, false)
  }
  solid.segments(lights)
  plant(kit, floor.x1 - 0.16, 0.16, 0.1, 'palm')
  plant(kit, 0.16, floor.z1 - 0.18, 0.1, 'bush')
}
