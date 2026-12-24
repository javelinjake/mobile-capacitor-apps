import type { Kit } from './kit'
import * as THREE from 'three'
import { PALETTE } from '../palette'
import { path, WALL_HEIGHT } from './kit'

const { fill, fillLight, fillDark, accents, leaf, leafDark, terracotta } = PALETTE

/** A plant in a pot that fills `x, z`, as wide as `radius`. */
export function plant(kit: Kit, x: number, z: number, radius: number, kind: 'bush' | 'palm' | 'cactus') {
  const pot = radius * 0.95
  kit.cylinder(x, 0, z, radius, radius * 0.72, pot, terracotta)
  if (kind === 'bush') {
    for (const [dx, dy, dz, size] of [[0, 0.9, 0, 0.8], [-0.5, 0.6, 0.2, 0.55], [0.5, 0.65, -0.1, 0.6], [0.1, 0.6, 0.55, 0.5]] as const)
      kit.ball(x + dx * radius, pot + dy * radius, z + dz * radius, size * radius, dy > 0.8 ? leaf : leafDark)
    return
  }
  if (kind === 'cactus') {
    kit.cylinder(x, pot, z, radius * 0.42, radius * 0.45, radius * 2.6, leaf, kit.solid, 8)
    kit.cylinder(x + radius * 0.7, pot + radius * 1.1, z, radius * 0.2, radius * 0.2, radius, leaf, kit.solid, 8)
    return
  }
  kit.cylinder(x, pot, z, 0.018, 0.024, 0.5, leafDark, kit.solid, 6)
  for (let index = 0; index < 7; index++) {
    const angle = index * Math.PI * 2 / 7
    const out = 0.3
    const geometry = new THREE.BufferGeometry()
    const base = [x, pot + 0.5, z]
    const tip = [x + Math.cos(angle) * out, pot + 0.42, z + Math.sin(angle) * out]
    const side = (sign: number) => [x + Math.cos(angle + sign * 0.35) * out * 0.55, pot + 0.6, z + Math.sin(angle + sign * 0.35) * out * 0.55]
    const [left, right] = [side(-1), side(1)]
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([...base, ...left, ...tip, ...base, ...tip, ...right, ...base, ...tip, ...left, ...base, ...right, ...tip], 3))
    geometry.computeVertexNormals()
    kit.solid.add(geometry, index % 2 ? leaf : leafDark, false)
  }
}

export function garage(kit: Kit) {
  const { solid, ghost } = kit
  const bench = kit.one('bench')
  solid.box(bench.x0, bench.y1 - 0.06, 0, bench.x1, bench.y1, bench.z1, fillLight)
  for (const x of [bench.x0 + 0.02, bench.x1 - 0.1])
    solid.box(x, 0, 0.04, x + 0.08, bench.y1 - 0.06, bench.z1 - 0.04, fill)
  solid.box(bench.x0 + 0.1, 0.25, 0.04, bench.x1 - 0.1, 0.3, bench.z1 - 0.04, fill)
  for (const [x, index] of [[2.0, 0], [2.22, 2], [2.42, 3]] as const)
    kit.cylinder(x, 0.3, 0.17, 0.07, 0.07, 0.17, accents[index]!)
  // A vice, and the tool board above.
  solid.box(3.05, bench.y1, 0.12, 3.25, bench.y1 + 0.12, 0.26, fillDark)
  kit.wall.box(1.9, 1.0, 0, 3.3, 1.45, 0.012, fill)
  kit.wall.segments([
    ...path([2.05, 1.38, 0.02], [2.05, 1.12, 0.02]),
    ...path([1.98, 1.38, 0.02], [2.12, 1.38, 0.02]),
    ...path([2.35, 1.1, 0.02], [2.35, 1.3, 0.02], [2.29, 1.38, 0.02]),
    ...path([2.35, 1.3, 0.02], [2.41, 1.38, 0.02]),
    ...path([2.6, 1.15, 0.02], [2.95, 1.15, 0.02], [2.95, 1.27, 0.02], [2.6, 1.15, 0.02]),
  ])
  const tyres = kit.one('tyres')
  for (let index = 0; index < 4; index++) {
    const [x, z] = [(tyres.x0 + tyres.x1) / 2, (tyres.z0 + tyres.z1) / 2]
    kit.cylinder(x + (index % 2) * 0.02, index * 0.135, z, 0.24, 0.24, 0.125, fillDark, kit.solid, 18)
    kit.cylinder(x + (index % 2) * 0.02, index * 0.135 + 0.125, z, 0.13, 0.13, 0.004, fill, kit.solid, 14)
  }
  // The family car, see-through: its boot is towards the camera, over the start line.
  const car = kit.one('car')
  const side = new THREE.Shape([[3.3, 0.3], [3.3, 0.62], [3.0, 0.66], [2.72, 0.95], [1.95, 0.97], [1.62, 0.68], [1.1, 0.6], [1.05, 0.3]].map(([z, y]) => new THREE.Vector2(z, y)))
  const body = new THREE.ExtrudeGeometry(side, { depth: car.x1 - car.x0, bevelEnabled: false })
  body.rotateY(-Math.PI / 2)
  body.translate(car.x1, 0, 0)
  ghost.add(body, fillLight, 20)
  for (const z of [1.56, 2.49]) {
    for (const x of [car.x0 + 0.08, car.x1 - 0.08])
      kit.wheel(x, 0.21, z, 0.21, 0.16, fillDark, 'x')
  }
  const toolbox = kit.one('toolbox')
  kit.block('toolbox', accents[4]!)
  solid.segments(path([toolbox.x0 + 0.08, toolbox.y1, 2.32], [toolbox.x0 + 0.08, toolbox.y1 + 0.06, 2.32], [toolbox.x1 - 0.08, toolbox.y1 + 0.06, 2.32], [toolbox.x1 - 0.08, toolbox.y1, 2.32]))
  // The big door in the left wall, rolled half up.
  kit.wall.segments([0.15, 0.4, 0.65, 0.9, 1.15].flatMap(y => path([0.002, y + 0.25, 1.35], [0.002, y + 0.25, 3.2])))
}

export function garden(kit: Kit) {
  const { solid } = kit
  for (const [index, box] of kit.all('pot').entries())
    plant(kit, (box.x0 + box.x1) / 2, (box.z0 + box.z1) / 2, (box.x1 - box.x0) / 2, index === 0 ? 'bush' : 'cactus')
  // The pond, round, with stones and a lily.
  const pond = kit.one('pond')
  const [px, pz] = [(pond.x0 + pond.x1) / 2, (pond.z0 + pond.z1) / 2]
  const water = new THREE.CylinderGeometry(0.5, 0.5, 0.02, 24)
  water.scale(1, 1, 0.5)
  water.translate(px, 0.012, pz)
  solid.add(water, PALETTE.surfaces.wet, 30)
  for (let index = 0; index < 14; index++) {
    const angle = index * Math.PI * 2 / 14
    kit.ball(px + Math.cos(angle) * 0.52, 0.015, pz + Math.sin(angle) * 0.27, 0.035 + (index % 3) * 0.008, fillLight)
  }
  kit.cylinder(px - 0.15, 0.022, pz + 0.04, 0.07, 0.07, 0.006, leaf)
  kit.ball(px - 0.15, 0.045, pz + 0.04, 0.025, accents[1]!)
  const can = kit.one('watering-can')
  const [cx, cz] = [(can.x0 + can.x1) / 2, (can.z0 + can.z1) / 2]
  kit.cylinder(cx, 0, cz, 0.08, 0.09, 0.18, accents[3]!)
  solid.segments([...path([cx + 0.08, 0.05, cz], [cx + 0.15, 0.2, cz]), ...path([cx - 0.07, 0.17, cz], [cx, 0.27, cz], [cx + 0.07, 0.17, cz])])
  // The gnome sees everything.
  const gnome = kit.one('gnome')
  const [gx, gz] = [(gnome.x0 + gnome.x1) / 2, (gnome.z0 + gnome.z1) / 2]
  kit.cylinder(gx, 0, gz, 0.05, 0.075, 0.16, accents[3]!)
  kit.ball(gx, 0.2, gz, 0.05, fillLight)
  kit.cylinder(gx, 0.23, gz, 0.004, 0.055, 0.16, accents[4]!)
  // A flower bed along the back fence.
  for (let index = 0; index < 11; index++) {
    const x = 0.7 + index * 0.3
    solid.segments(path([x, 0, 0.1], [x, 0.16 + (index % 3) * 0.04, 0.1]))
    kit.ball(x, 0.19 + (index % 3) * 0.04, 0.1, 0.035, accents[index % accents.length]!, solid, false)
  }
}

export function loft(kit: Kit) {
  const { solid, ghost, floor } = kit
  const tank = kit.one('tank')
  kit.cylinder((tank.x0 + tank.x1) / 2, 0.06, (tank.z0 + tank.z1) / 2, 0.33, 0.33, tank.y1 - 0.06, fill, solid, 20)
  solid.segments(path([0.5, tank.y1 * 0.7, 0.8], [0.5, 0.2, 0.86], [0.02, 0.2, 0.95]))
  for (const [index, box] of kit.all('box').entries()) {
    solid.box(box.x0, 0, box.z0, box.x1, box.y1, box.z1, index ? fill : fillLight)
    // Parcel tape over the top and down the front.
    const mid = (box.x0 + box.x1) / 2
    solid.box(mid - 0.025, box.y1, box.z0, mid + 0.025, box.y1 + 0.003, box.z1, accents[0]!, false)
    solid.box(mid - 0.025, box.y1 - 0.12, box.z1, mid + 0.025, box.y1, box.z1 + 0.003, accents[0]!, false)
  }
  const trunk = kit.one('trunk')
  kit.block('trunk', fill)
  for (const x of [trunk.x0 + 0.14, trunk.x1 - 0.18])
    solid.box(x, 0, trunk.z1, x + 0.05, trunk.y1, trunk.z1 + 0.008, fillLight, false)
  kit.block('tunnel-side', fillLight)
  const tunnel = kit.one('tunnel')
  ghost.box(tunnel.x0, tunnel.y0, tunnel.z0, tunnel.x1, tunnel.y1, tunnel.z1, accents[0]!)
  // Rafters, leaning in from the walls.
  const rafters: number[] = []
  for (let x = 0; x <= floor.x1 + 0.01; x += floor.x1 / 5)
    rafters.push(...path([x, 0, 0], [x, WALL_HEIGHT, 0.0], [x, WALL_HEIGHT + 0.35, 0.45]))
  rafters.push(...path([0, WALL_HEIGHT + 0.35, 0.45], [floor.x1, WALL_HEIGHT + 0.35, 0.45]))
  kit.wall.segments(rafters)
  // A round window in the gable, and last year's tree.
  const window: [number, number, number][] = Array.from({ length: 25 }, (_, index) => [0.003, 1.05 + Math.sin(index * Math.PI / 12) * 0.25, 1.9 + Math.cos(index * Math.PI / 12) * 0.25])
  kit.wall.segments([...path(...window), ...path([0.003, 0.8, 1.9], [0.003, 1.3, 1.9]), ...path([0.003, 1.05, 1.65], [0.003, 1.05, 2.15])])
  for (const [index, size] of [0.19, 0.15, 0.1].entries())
    kit.cylinder(3.38, 0.08 + index * 0.17, 0.2, 0.01, size, 0.22, index % 2 ? leaf : leafDark, solid, 9)
}

export function conservatory(kit: Kit) {
  const { solid } = kit
  const chair = kit.one('wicker')
  kit.legs('wicker')
  solid.box(chair.x0, chair.y0, chair.z0, chair.x1, chair.y1, chair.z1, fillLight)
  solid.box(chair.x0, chair.y1, chair.z0, chair.x0 + 0.05, chair.y1 + 0.42, chair.z1, fill)
  for (const z of [chair.z0, chair.z1 - 0.05])
    solid.box(chair.x0, chair.y1, z, chair.x1, chair.y1 + 0.16, z + 0.05, fill)
  const palm = kit.one('palm')
  plant(kit, (palm.x0 + palm.x1) / 2, (palm.z0 + palm.z1) / 2, 0.11, 'palm')
  for (const box of kit.all('cactus'))
    plant(kit, (box.x0 + box.x1) / 2, (box.z0 + box.z1) / 2, 0.055, 'cactus')
  plant(kit, 0.14, 0.14, 0.1, 'bush')
  plant(kit, 3.36, 0.14, 0.1, 'bush')
  // A sun catcher in the window.
  solid.segments(path([1.75, WALL_HEIGHT, 0.02], [1.75, 1.25, 0.02]))
  kit.ball(1.75, 1.2, 0.03, 0.06, accents[1]!)
}

export function club(kit: Kit) {
  const { solid, floor } = kit
  const stage = kit.one('stage')
  kit.block('stage', fill)
  for (let index = 0; index < 9; index++) {
    const x = stage.x0 + index * (stage.x1 - stage.x0) / 9
    kit.cylinder(x + 0.09, stage.y1, 0.06, 0.07, 0.085, WALL_HEIGHT - stage.y1, index % 2 ? accents[4]! : terracotta, kit.wall, 6)
  }
  // A microphone nobody will turn off.
  kit.cylinder(2.1, stage.y1, 0.36, 0.006, 0.006, 0.42, fillLight, solid, 6)
  kit.ball(2.1, stage.y1 + 0.44, 0.36, 0.025, fillLight)
  const chairs = kit.one('chairs')
  for (let index = 0; index < 4; index++) {
    const y = 0.22 + index * 0.075
    solid.box(chairs.x0 + 0.03, y, chairs.z0 + 0.02, chairs.x0 + 0.29, y + 0.03, chairs.z1 - 0.02, index % 2 ? fill : fillLight)
    solid.box(chairs.x1 - 0.29, y, chairs.z0 + 0.02, chairs.x1 - 0.03, y + 0.03, chairs.z1 - 0.02, index % 2 ? fillLight : fill)
  }
  for (const x of [chairs.x0 + 0.04, chairs.x0 + 0.26, chairs.x1 - 0.28, chairs.x1 - 0.06])
    solid.box(x, 0, chairs.z0 + 0.03, x + 0.02, 0.22, chairs.z0 + 0.05, fill)
  // The tea urn.
  const urn = kit.one('urn')
  const [ux, uz] = [(urn.x0 + urn.x1) / 2, (urn.z0 + urn.z1) / 2]
  kit.cylinder(ux, 0, uz, 0.09, 0.1, 0.27, fillLight)
  kit.cylinder(ux, 0.27, uz, 0.02, 0.09, 0.05, fill)
  // The scoreboard, and bunting from wall to wall.
  kit.frame('left', 1.1, 2.3, 0.75, 1.35, fillDark)
  kit.wall.segments([0.9, 1.05, 1.2].flatMap(y => path([0.018, y, 1.18], [0.018, y, 2.22])))
  kit.bunting([0.05, 1.5, 0.6], [1.25, 1.52, 0.06], 7)
  kit.bunting([2.95, 1.52, 0.06], [floor.x1, 1.5, 0.06], 7)
}

export function cup(kit: Kit) {
  const { solid, floor } = kit
  const dresser = kit.one('dresser')
  solid.box(dresser.x0, 0, 0, dresser.x1, 0.62, dresser.z1, fill)
  solid.box(dresser.x0, 0.62, 0, dresser.x1, dresser.y1, 0.06, fillDark)
  for (const y of [0.84, 1.1]) {
    solid.box(dresser.x0, y, 0.06, dresser.x1, y + 0.02, 0.2, fill)
    for (let x = dresser.x0 + 0.14; x < dresser.x1 - 0.05; x += 0.24) {
      const plate = new THREE.CylinderGeometry(0.085, 0.085, 0.012, 16)
      plate.rotateX(Math.PI / 2.2)
      plate.translate(x, y + 0.11, 0.1)
      solid.add(plate, fillLight, 30)
    }
  }
  // The podium, and the cup itself on top.
  const podium = kit.one('podium')
  const wide = (podium.x1 - podium.x0) / 3
  for (const [index, height] of [0.2, podium.y1, 0.13].entries())
    solid.box(podium.x0 + index * wide, 0, podium.z0, podium.x0 + (index + 1) * wide, height, podium.z1, index === 1 ? fillLight : fill)
  const [cx, cz] = [podium.x0 + wide * 1.5, (podium.z0 + podium.z1) / 2]
  kit.cylinder(cx, podium.y1, cz, 0.05, 0.06, 0.03, fillDark)
  kit.cylinder(cx, podium.y1 + 0.03, cz, 0.014, 0.014, 0.07, accents[1]!)
  kit.cylinder(cx, podium.y1 + 0.1, cz, 0.08, 0.03, 0.12, accents[1]!)
  kit.legs('dining-table')
  kit.block('dining-table', fillLight, kit.ghost)
  // The grandstand, full.
  const stand = kit.one('grandstand')
  for (let row = 0; row < 3; row++) {
    const z0 = stand.z1 - (row + 1) * (stand.z1 - stand.z0) / 3
    solid.box(stand.x0, 0, z0, stand.x1, 0.08 + row * 0.08, z0 + (stand.z1 - stand.z0) / 3, row % 2 ? fillLight : fill)
    for (let seat = 0; seat < 14; seat++) {
      if ((seat * 7 + row * 3) % 5 !== 0)
        kit.ball(stand.x0 + 0.09 + seat * 0.156, 0.11 + row * 0.08, z0 + 0.035, 0.028, accents[(seat + row) % accents.length]!, solid, false)
    }
  }
  kit.frame('back', 1.8, 3.4, 0.85, 1.4)
  kit.bunting([0.05, 1.52, 2.4], [0.05, 1.52, 0.05], 10)
  kit.bunting([0.05, 1.52, 0.05], [floor.x1, 1.5, 0.05], 16)
}
