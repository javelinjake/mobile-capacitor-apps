import type { DefinitionLookup, PartDefinition, PartInstance, PlacementCandidate } from '@ld/brick-car-core'
import { absoluteBoxes, contactPoint, PLATE_M, STUD_M } from '@ld/brick-car-core'
import * as THREE from 'three'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { buildStaticCar } from './static-car'

/**
 * The editor's extra scene objects, apart from the car itself: the invisible boxes a finger is tested against, the
 * baseplate, the forward arrow, highlight outlines, the rings on free axles and the piece being placed. Each builder
 * makes new objects and keeps no state; `BuilderStage` decides when to add and remove them.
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
  group.position.set(centre.x + fx * (reach + 0.12), bounds.min.y + 0.004, centre.z + fz * (reach + 0.12))
  group.renderOrder = 12
  group.visible = visible
  return group
}

let mat: THREE.Texture | null = null

/** A cutting mat's grid: fine lines every stud, bold ones every four. Drawn once. */
function matTexture() {
  if (mat)
    return mat
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const context = canvas.getContext('2d')!
  context.fillStyle = '#2c6f73'
  context.fillRect(0, 0, 512, 512)
  for (let i = 0; i <= 16; i++) {
    context.strokeStyle = i % 4 === 0 ? 'rgba(255,255,255,0.34)' : 'rgba(255,255,255,0.1)'
    context.lineWidth = i % 4 === 0 ? 2.5 : 1.5
    context.beginPath()
    context.moveTo(i * 32, 0)
    context.lineTo(i * 32, 512)
    context.moveTo(0, i * 32)
    context.lineTo(512, i * 32)
    context.stroke()
  }
  mat = new THREE.CanvasTexture(canvas)
  mat.colorSpace = THREE.SRGBColorSpace
  mat.wrapS = mat.wrapT = THREE.RepeatWrapping
  mat.anisotropy = 8
  return mat
}

/** The workbench mat under the car. One-sided, so from below there is nothing between you and the car's underside. */
export function buildBaseplate(bounds: THREE.Box3): THREE.Object3D[] {
  const reach = 6
  const centre = bounds.getCenter(new THREE.Vector3())
  const texture = matTexture()
  texture.repeat.set(reach * 2 / 1.6, reach * 2 / 1.6)
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(reach * 2, reach * 2), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.75 }))
  plate.rotation.x = -Math.PI / 2
  plate.position.set(Math.round(centre.x / STUD_M) * STUD_M, bounds.min.y - 0.004, Math.round(centre.z / STUD_M) * STUD_M)
  plate.receiveShadow = true
  return [plate]
}

/** One outline drawn over every part named, in one colour, or null when none of them can be drawn. */
export function buildHighlightLines(ids: readonly string[], byId: ReadonlyMap<string, PartInstance>, lookup: DefinitionLookup, colour: string): LineSegments2 | null {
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
  const edges = mergeGeometries(parts, false)
  const geometry = new LineSegmentsGeometry()
  geometry.setPositions(edges.getAttribute('position').array as Float32Array)
  for (const part of [...parts, edges])
    part.dispose()
  // Lines with a real width: a plain line is one pixel wide, a hair on a phone's sharp screen.
  const lines = new LineSegments2(geometry, new LineMaterial({ color: colour, linewidth: 2.5, depthTest: false, transparent: true }))
  lines.renderOrder = 10
  return lines
}

/** The middle of a wheel's hub once placed there, in metres. */
function hubOf(definition: PartDefinition, candidate: PlacementCandidate) {
  const [x, y, z] = contactPoint(definition, candidate)
  return new THREE.Vector3(x * STUD_M, y * PLATE_M, z * STUD_M)
}

/** A big ring at every free axle end: there are only ever a few, so they can be big enough for a thumb. */
export function buildAxleRings(definition: PartDefinition, candidates: readonly PlacementCandidate[], chosen: ReadonlyArray<PlacementCandidate | undefined>): THREE.Group {
  const group = new THREE.Group()
  for (const candidate of candidates) {
    const isChosen = chosen.some(spot => spot && spot.pos.every((value, axis) => value === candidate.pos[axis]))
    const material = new THREE.MeshBasicMaterial({ color: isChosen ? '#5cff9a' : '#ffffff', transparent: true, opacity: isChosen ? 1 : 0.75, depthTest: false })
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.011, 8, 28), material)
    ring.position.copy(hubOf(definition, candidate))
    if (candidate.yaw % 2 === 0)
      ring.rotation.y = Math.PI / 2
    ring.renderOrder = 11
    group.add(ring)
  }
  return group
}

/**
 * The piece itself, in its own colour, where letting go would put it, with a bright outline so it stands out from the
 * car.
 */
export function buildGhost(definition: PartDefinition, candidate: PlacementCandidate, colour: string, lookup: DefinitionLookup): { group: THREE.Group, dispose: () => void } {
  const instance: PartInstance = { id: 'ghost', defId: definition.id, defVersion: definition.version, pos: candidate.pos, yaw: candidate.yaw, colour, config: {} }
  const car = buildStaticCar([instance], lookup)
  // A wheel already has its ring.
  const outline = definition.wheel ? null : buildHighlightLines([instance.id], new Map([[instance.id, instance]]), lookup, '#5cff9a')
  if (outline)
    car.group.add(outline)
  return {
    group: car.group,
    dispose: () => {
      car.dispose()
      outline?.geometry.dispose()
    },
  }
}
