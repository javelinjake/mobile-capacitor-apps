import type { DefinitionLookup, PartInstance } from '@ld/brick-car-core'
import type { Finish } from './materials'
import type { Piece } from './shapes'
import { absoluteConnectors, deriveConnections, PLATE_M, STUD_M } from '@ld/brick-car-core'
import * as THREE from 'three'
import { CAR_MATERIALS, FINISHES, surfaceOf } from './materials'
import { shapeOf, STUD_PIECE } from './shapes'

/** Studs with something sitting on them are not drawn: it saves vertices and hides nothing. */
export function coveredStuds(instances: readonly PartInstance[], lookup: DefinitionLookup) {
  const covered = new Set<string>()
  for (const connection of deriveConnections(instances, lookup)) {
    if (connection.type !== 'stud')
      continue
    for (const end of [connection.a, connection.b]) {
      if (end.connectorId.startsWith('stud:'))
        covered.add(`${end.instanceId}|${end.connectorId}`)
    }
  }
  return covered
}

interface Placed {
  piece: Piece
  colour: THREE.Color
  /** Quarter turns about up, then a move: exactly what the lattice does to the part's cells. */
  yaw: number
  x: number
  y: number
  z: number
}

/** Turned about the origin a quarter at a time: (x, z) to (-z, x). */
const TURN = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const

function assemble(list: readonly Placed[]): THREE.BufferGeometry {
  const length = list.reduce((sum, item) => sum + item.piece.position.length, 0)
  const position = new Float32Array(length)
  const normal = new Float32Array(length)
  const colour = new Float32Array(length)
  let at = 0
  for (const item of list) {
    const [cos, sin] = TURN[item.yaw]!
    const { position: p, normal: n } = item.piece
    for (let i = 0; i < p.length; i += 3, at += 3) {
      position[at] = p[i]! * cos - p[i + 2]! * sin + item.x
      position[at + 1] = p[i + 1]! + item.y
      position[at + 2] = p[i]! * sin + p[i + 2]! * cos + item.z
      normal[at] = n[i]! * cos - n[i + 2]! * sin
      normal[at + 1] = n[i + 1]!
      normal[at + 2] = n[i]! * sin + n[i + 2]! * cos
      colour[at] = item.colour.r
      colour[at + 1] = item.colour.g
      colour[at + 2] = item.colour.b
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3))
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3))
  return geometry
}

/**
 * Every piece of a car body as at most four geometries in lattice metres, one for each finish, so a car is a handful of
 * draw calls however many bricks it has. Wheels are drawn separately, because they turn.
 */
export function carGeometries(instances: readonly PartInstance[], lookup: DefinitionLookup): Array<{ finish: Finish, geometry: THREE.BufferGeometry }> {
  const covered = coveredStuds(instances, lookup)
  const buckets = new Map<Finish, Placed[]>(FINISHES.map(finish => [finish, []]))
  for (const instance of instances) {
    const definition = lookup(instance.defId, instance.defVersion)
    if (!definition || definition.wheel)
      continue
    // The turn is about the part's corner, so it is followed by the shift that puts its footprint back on its spot.
    const [w, , d] = definition.size
    const shift = [[0, 0], [d, 0], [w, d], [0, w]][instance.yaw]!
    const place = { yaw: instance.yaw, x: (instance.pos[0] + shift[0]!) * STUD_M, y: instance.pos[1] * PLATE_M, z: (instance.pos[2] + shift[1]!) * STUD_M }
    for (const piece of shapeOf(definition)) {
      const { finish, colour } = surfaceOf(piece.slot, instance.colour)
      buckets.get(finish)!.push({ piece, colour, ...place })
    }
    const body = surfaceOf('body', instance.colour)
    for (const connector of absoluteConnectors(instance, definition)) {
      if (connector.kind !== 'stud' || covered.has(`${instance.id}|${connector.id}`))
        continue
      buckets.get(body.finish)!.push({
        piece: STUD_PIECE,
        colour: body.colour,
        yaw: 0,
        x: (connector.cell[0] + 0.5) * STUD_M,
        y: connector.cell[1] * PLATE_M - 0.0005,
        z: (connector.cell[2] + 0.5) * STUD_M,
      })
    }
  }
  return FINISHES.flatMap((finish) => {
    const list = buckets.get(finish)!
    return list.length === 0 ? [] : [{ finish, geometry: assemble(list) }]
  })
}

/** The same as meshes in one group, ready to add to a scene. `dispose` frees the geometry; the materials are shared. */
export function carBody(instances: readonly PartInstance[], lookup: DefinitionLookup): { group: THREE.Group, dispose: () => void } {
  const group = new THREE.Group()
  const parts = carGeometries(instances, lookup)
  for (const { finish, geometry } of parts) {
    const mesh = new THREE.Mesh(geometry, CAR_MATERIALS[finish])
    mesh.castShadow = finish !== 'glass'
    mesh.receiveShadow = finish !== 'glass'
    mesh.renderOrder = finish === 'glass' ? 1 : 0
    group.add(mesh)
  }
  return { group, dispose: () => parts.forEach(({ geometry }) => geometry.dispose()) }
}
