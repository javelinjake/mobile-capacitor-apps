import type { DefinitionLookup, PartDefinition, PartInstance, PlacementCandidate } from '@ld/brick-car-core'
import { absoluteBoxes, PLATE_M, STUD_M } from '@ld/brick-car-core'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { partGeometries } from './part-geometry'

/**
 * The editor's extra scene objects, apart from the car itself: the invisible boxes a tap is tested against, the
 * baseplate, the forward arrow, highlight outlines, the glowing places a part can go and the preview of the focused
 * one. Each builder makes new objects and keeps no state; `BuilderStage` decides when to add and remove them.
 */

/** Frees the geometry of every mesh under `object`. Materials are left alone, as before the split. */
export function disposeMeshGeometries(object: THREE.Object3D) {
  object.traverse((child) => {
    if (child instanceof THREE.Mesh)
      child.geometry.dispose()
  })
}

/** Invisible boxes for picking: one per solid, tagged with its part. */
export function buildPickProxies(instances: readonly PartInstance[], lookup: DefinitionLookup): THREE.Mesh[] {
  const invisible = new THREE.MeshBasicMaterial({ visible: false })
  const proxies: THREE.Mesh[] = []
  for (const instance of instances) {
    const definition = lookup(instance.defId, instance.defVersion)
    if (!definition) {
      const marker = new THREE.Mesh(new THREE.BoxGeometry(STUD_M * 1.4, STUD_M * 1.4, STUD_M * 1.4), invisible)
      marker.position.set((instance.pos[0] + 0.5) * STUD_M, (instance.pos[1] + 1.5) * PLATE_M, (instance.pos[2] + 0.5) * STUD_M)
      marker.userData.instanceId = instance.id
      proxies.push(marker)
      continue
    }
    for (const solid of absoluteBoxes(instance, definition)) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(solid.size[0] * STUD_M, solid.size[1] * PLATE_M, solid.size[2] * STUD_M), invisible)
      mesh.position.set((solid.min[0] + solid.size[0] / 2) * STUD_M, (solid.min[1] + solid.size[1] / 2) * PLATE_M, (solid.min[2] + solid.size[2] / 2) * STUD_M)
      mesh.userData.instanceId = instance.id
      proxies.push(mesh)
    }
    if (definition.wheel) {
      const box = absoluteBoxes(instance, definition)[0]!
      const radius = definition.wheel.radius
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(radius * 2, radius * 2, radius * 2), invisible)
      mesh.position.set((box.min[0] + box.size[0] / 2) * STUD_M, (box.min[1] + 0.5) * PLATE_M, (box.min[2] + box.size[2] / 2) * STUD_M)
      mesh.userData.instanceId = instance.id
      proxies.push(mesh)
    }
  }
  return proxies
}

/** The car's forward direction, as a flat arrow on the baseplate in front of it. */
export function buildForwardArrow(bounds: THREE.Box3, forward: readonly [number, number], visible: boolean): THREE.Group {
  const [fx, fz] = forward
  const centre = bounds.getCenter(new THREE.Vector3())
  const reach = Math.abs(fx) * bounds.getSize(new THREE.Vector3()).x / 2 + Math.abs(fz) * bounds.getSize(new THREE.Vector3()).z / 2
  const material = new THREE.MeshBasicMaterial({ color: '#ffd21f', transparent: true, opacity: 0.9, depthTest: false })
  const group = new THREE.Group()
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.006, 0.12), material)
  shaft.position.z = 0.06
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.1, 3), material)
  head.rotation.x = Math.PI / 2
  head.rotation.z = Math.PI
  head.position.z = 0.17
  head.scale.y = 0.15
  group.add(shaft, head)
  group.rotation.y = Math.atan2(fx, fz)
  group.position.set(centre.x + fx * (reach + 0.12), bounds.min.y - 0.155, centre.z + fz * (reach + 0.12))
  group.renderOrder = 12
  group.visible = visible
  return group
}

/** A studded blue plate under the car, sized to it. */
export function buildBaseplate(bounds: THREE.Box3): THREE.Object3D[] {
  const size = Math.max(1.6, bounds.getSize(new THREE.Vector3()).length() * 1.6)
  const centre = bounds.getCenter(new THREE.Vector3())
  const plate = new THREE.Mesh(new THREE.BoxGeometry(size, 0.01, size), new THREE.MeshStandardMaterial({ color: '#1f5fa8', roughness: 0.7 }))
  plate.position.set(centre.x, bounds.min.y - 0.17, centre.z)
  const grid = new THREE.GridHelper(size, Math.round(size / STUD_M / 4), '#3d86d4', '#2b6fb8')
  grid.position.set(centre.x, bounds.min.y - 0.164, centre.z)
  return [plate, grid]
}

/** One outline drawn over every part named, in one colour, or null when none of them can be drawn. */
export function buildHighlightLines(ids: readonly string[], byId: ReadonlyMap<string, PartInstance>, lookup: DefinitionLookup, colour: string): THREE.LineSegments | null {
  if (ids.length === 0)
    return null
  const parts: THREE.BufferGeometry[] = []
  for (const id of ids) {
    const instance = byId.get(id)
    const definition = instance && lookup(instance.defId, instance.defVersion)
    if (!instance || !definition)
      continue
    for (const solid of absoluteBoxes(instance, definition)) {
      const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(solid.size[0] * STUD_M + 0.006, solid.size[1] * PLATE_M + 0.006, solid.size[2] * STUD_M + 0.006))
      edges.translate((solid.min[0] + solid.size[0] / 2) * STUD_M, (solid.min[1] + solid.size[1] / 2) * PLATE_M, (solid.min[2] + solid.size[2] / 2) * STUD_M)
      parts.push(edges)
    }
    if (definition.wheel) {
      const box = absoluteBoxes(instance, definition)[0]!
      const r = definition.wheel.radius
      const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(r * 2, r * 2, r * 2))
      edges.translate((box.min[0] + box.size[0] / 2) * STUD_M, (box.min[1] + 0.5) * PLATE_M, (box.min[2] + box.size[2] / 2) * STUD_M)
      parts.push(edges)
    }
  }
  if (parts.length === 0)
    return null
  const lines = new THREE.LineSegments(mergeGeometries(parts, false), new THREE.LineBasicMaterial({ color: colour, depthTest: false, transparent: true }))
  lines.renderOrder = 10
  lines.userData.highlight = true
  return lines
}

/** Where a placing marker sits: just above the top of the part as it would be placed there. */
function candidateCentre(definition: PartDefinition, candidate: PlacementCandidate) {
  const probe: PartInstance = { id: 'g', defId: definition.id, defVersion: definition.version, pos: candidate.pos, yaw: candidate.yaw, colour: 'white', config: {} }
  const box = new THREE.Box3()
  for (const solid of absoluteBoxes(probe, definition)) {
    box.expandByPoint(new THREE.Vector3(solid.min[0] * STUD_M, solid.min[1] * PLATE_M, solid.min[2] * STUD_M))
    box.expandByPoint(new THREE.Vector3((solid.min[0] + solid.size[0]) * STUD_M, (solid.min[1] + solid.size[1]) * PLATE_M, (solid.min[2] + solid.size[2]) * STUD_M))
  }
  const centre = box.getCenter(new THREE.Vector3())
  centre.y = box.max.y + 0.02
  return centre
}

/** One glowing dot per place the part can go, all in one instanced mesh. */
export function buildPlacementMarkers(definition: PartDefinition, candidates: readonly PlacementCandidate[]): THREE.InstancedMesh {
  const material = new THREE.MeshBasicMaterial({ color: '#5cff9a', transparent: true, opacity: 0.85, depthTest: false })
  const markers = new THREE.InstancedMesh(new THREE.SphereGeometry(0.014, 12, 8), material, Math.max(1, candidates.length))
  markers.renderOrder = 11
  const matrix = new THREE.Matrix4()
  candidates.forEach((candidate, index) => {
    const centre = candidateCentre(definition, candidate)
    matrix.makeTranslation(centre.x, centre.y, centre.z)
    markers.setMatrixAt(index, matrix)
  })
  markers.count = candidates.length
  markers.instanceMatrix.needsUpdate = true
  markers.computeBoundingSphere()
  return markers
}

/** An exact see-through preview of the part where the focused marker would put it. */
export function buildGhost(definition: PartDefinition, candidate: PlacementCandidate, colour: string, lookup: DefinitionLookup): THREE.Group {
  const instance: PartInstance = { id: 'ghost', defId: definition.id, defVersion: definition.version, pos: candidate.pos, yaw: candidate.yaw, colour, config: {} }
  const group = new THREE.Group()
  const material = new THREE.MeshBasicMaterial({ color: '#5cff9a', transparent: true, opacity: 0.55, depthTest: false })
  const geometries = partGeometries(instance, lookup, new Set())
  if (geometries.length > 0) {
    const mesh = new THREE.Mesh(mergeGeometries(geometries, false), material)
    mesh.renderOrder = 9
    group.add(mesh)
    geometries.forEach(geometry => geometry.dispose())
  }
  else if (definition.wheel) {
    const box = absoluteBoxes(instance, definition)[0]!
    const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(definition.wheel.radius, definition.wheel.radius, definition.wheel.width, 20), material)
    const axleX = box.size[0] >= box.size[2] || definition.wheel.width <= STUD_M
    cylinder.rotation.z = Math.PI / 2
    if (!axleX)
      cylinder.rotation.y = Math.PI / 2
    cylinder.position.set((box.min[0] + box.size[0] / 2) * STUD_M, (box.min[1] + 0.5) * PLATE_M, (box.min[2] + box.size[2] / 2) * STUD_M)
    cylinder.renderOrder = 9
    group.add(cylinder)
  }
  return group
}
