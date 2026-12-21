import type { DefinitionLookup, PartInstance } from '@ld/brick-car-core'
import { absoluteBoxes, getDefinition, PLATE_M, rotateAxle, STUD_M } from '@ld/brick-car-core'
import * as THREE from 'three'
import { carBodyGeometry, carMaterial } from './part-geometry'
import { buildWheel } from './wheel-mesh'

export interface StaticCar {
  group: THREE.Group
  /** The centre and size of everything, in metres, for framing a camera. */
  bounds: THREE.Box3
  dispose: () => void
}

/** The car as it sits in the editor, thumbnails and replays: lattice metres, no physics, wheels at rest. */
export function buildStaticCar(instances: readonly PartInstance[], lookup: DefinitionLookup = getDefinition): StaticCar {
  const group = new THREE.Group()
  const material = carMaterial()
  const body = carBodyGeometry(instances, lookup)
  const disposables: Array<{ dispose: () => void }> = [material]
  if (body) {
    disposables.push(body)
    const mesh = new THREE.Mesh(body, material)
    mesh.castShadow = true
    group.add(mesh)
  }

  // A part this version does not know stays in the car as a marked placeholder, so nothing is silently lost.
  for (const instance of instances) {
    if (lookup(instance.defId, instance.defVersion))
      continue
    const size = STUD_M * 1.4
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(size, size, size),
      new THREE.MeshBasicMaterial({ color: '#ff2fd0', transparent: true, opacity: 0.45, wireframe: false }),
    )
    box.position.set((instance.pos[0] + 0.5) * STUD_M, (instance.pos[1] + 1.5) * PLATE_M, (instance.pos[2] + 0.5) * STUD_M)
    box.userData.placeholder = instance.id
    group.add(box)
    disposables.push(box.geometry, box.material as THREE.Material)
  }

  for (const instance of instances) {
    const definition = lookup(instance.defId, instance.defVersion)
    if (!definition?.wheel)
      continue
    const box = absoluteBoxes(instance, definition)[0]!
    const wheel = buildWheel(definition.wheel, instance.colour)
    // Axle along x by default; a wheel on a front-to-back axle is turned a quarter.
    const [dx] = rotateAxle(definition.axlePeg?.dir ?? 'nx', instance.yaw)
    if (dx === 0)
      wheel.steer.rotation.y = Math.PI / 2
    wheel.steer.position.set((box.min[0] + box.size[0] / 2) * STUD_M, (box.min[1] + 0.5) * PLATE_M, (box.min[2] + box.size[2] / 2) * STUD_M)
    wheel.steer.traverse((object) => {
      object.castShadow = true
    })
    group.add(wheel.steer)
  }

  const bounds = new THREE.Box3()
  for (const instance of instances) {
    const definition = lookup(instance.defId, instance.defVersion)
    if (!definition)
      continue
    for (const box of absoluteBoxes(instance, definition)) {
      bounds.expandByPoint(new THREE.Vector3(box.min[0] * STUD_M, box.min[1] * PLATE_M, box.min[2] * STUD_M))
      bounds.expandByPoint(new THREE.Vector3((box.min[0] + box.size[0]) * STUD_M, (box.min[1] + box.size[1]) * PLATE_M, (box.min[2] + box.size[2]) * STUD_M))
    }
    if (definition.wheel) {
      const box = absoluteBoxes(instance, definition)[0]!
      const centre = new THREE.Vector3((box.min[0] + box.size[0] / 2) * STUD_M, (box.min[1] + 0.5) * PLATE_M, (box.min[2] + box.size[2] / 2) * STUD_M)
      bounds.expandByPoint(centre.clone().addScalar(definition.wheel.radius))
      bounds.expandByPoint(centre.clone().addScalar(-definition.wheel.radius))
    }
  }
  if (bounds.isEmpty())
    bounds.set(new THREE.Vector3(-0.2, 0, -0.2), new THREE.Vector3(0.2, 0.2, 0.2))

  return {
    group,
    bounds,
    dispose: () => {
      for (const item of disposables)
        item.dispose()
      group.traverse((object) => {
        if (object instanceof THREE.Mesh)
          object.geometry.dispose()
      })
    },
  }
}
