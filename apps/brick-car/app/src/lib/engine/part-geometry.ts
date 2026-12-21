import type { DefinitionLookup, PartInstance } from '@ld/brick-car-core'
import { absoluteBoxes, absoluteConnectors, colourHex, deriveConnections, PLATE_M, STUD_M } from '@ld/brick-car-core'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const STUD_RADIUS = STUD_M * 0.3
const STUD_HEIGHT = STUD_M * 0.2
const GAP = 0.0006

function paint(geometry: THREE.BufferGeometry, hex: string) {
  const colour = new THREE.Color(hex)
  const count = geometry.getAttribute('position').count
  const colours = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    colours[i * 3] = colour.r
    colours[i * 3 + 1] = colour.g
    colours[i * 3 + 2] = colour.b
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3))
  return geometry
}

/** One part's solids and its uncovered studs, in lattice metres. Wheels are drawn separately, so they are skipped. */
export function partGeometries(instance: PartInstance, lookup: DefinitionLookup, covered: ReadonlySet<string>): THREE.BufferGeometry[] {
  const definition = lookup(instance.defId, instance.defVersion)
  if (!definition || definition.wheel)
    return []
  const hex = colourHex(instance.colour)
  const geometries: THREE.BufferGeometry[] = []
  for (const solid of absoluteBoxes(instance, definition)) {
    const box = new THREE.BoxGeometry(solid.size[0] * STUD_M - GAP, solid.size[1] * PLATE_M - GAP, solid.size[2] * STUD_M - GAP)
    box.translate((solid.min[0] + solid.size[0] / 2) * STUD_M, (solid.min[1] + solid.size[1] / 2) * PLATE_M, (solid.min[2] + solid.size[2] / 2) * STUD_M)
    geometries.push(paint(box.toNonIndexed(), hex))
    box.dispose()
  }
  for (const connector of absoluteConnectors(instance, definition)) {
    if (connector.kind !== 'stud' || covered.has(`${instance.id}|${connector.id}`))
      continue
    const stud = new THREE.CylinderGeometry(STUD_RADIUS, STUD_RADIUS, STUD_HEIGHT, 10)
    stud.translate((connector.cell[0] + 0.5) * STUD_M, connector.cell[1] * PLATE_M + STUD_HEIGHT / 2, (connector.cell[2] + 0.5) * STUD_M)
    geometries.push(paint(stud.toNonIndexed(), hex))
    stud.dispose()
  }
  return geometries
}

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

/** The whole car body as one merged geometry in lattice metres: one draw call however many bricks. */
export function carBodyGeometry(instances: readonly PartInstance[], lookup: DefinitionLookup): THREE.BufferGeometry | null {
  const covered = coveredStuds(instances, lookup)
  const all = instances.flatMap(instance => partGeometries(instance, lookup, covered))
  if (all.length === 0)
    return null
  const merged = mergeGeometries(all, false)
  for (const geometry of all)
    geometry.dispose()
  return merged
}

export const carMaterial = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.02 })
