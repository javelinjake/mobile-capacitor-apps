import type { PartDefinition, PlacementCandidate } from '@ld/brick-car-core'
import { contactPoint, PLATE_M, STUD_M } from '@ld/brick-car-core'
import * as THREE from 'three'

/** Where a piece would hold on, in metres. */
export function contactMetres(definition: PartDefinition, candidate: PlacementCandidate): THREE.Vector3 {
  const [x, y, z] = contactPoint(definition, candidate)
  return new THREE.Vector3(x * STUD_M, y * PLATE_M, z * STUD_M)
}

export const toStuds = (point: THREE.Vector3): [number, number, number] => [point.x / STUD_M, point.y / PLATE_M, point.z / STUD_M]

/**
 * The spot nearest to a line of sight, for a finger that is beside the car rather than on it. Spots further than
 * `reach` metres from the line do not count, so a tap on empty bench means nothing.
 */
export function nearestToRay(points: readonly THREE.Vector3[], ray: THREE.Ray, reach: number): number {
  let best = -1
  let bestDistance = reach
  points.forEach((point, index) => {
    const distance = ray.distanceToPoint(point)
    if (distance < bestDistance) {
      best = index
      bestDistance = distance
    }
  })
  return best
}

/** The spot nearest on screen, in pixels, for the few big rings a wheel can go on. */
export function nearestOnScreen(points: readonly THREE.Vector3[], camera: THREE.Camera, width: number, height: number, x: number, y: number): { index: number, distance: number } {
  let index = -1
  let distance = Infinity
  points.forEach((point, i) => {
    const at = point.clone().project(camera)
    const away = Math.hypot((at.x + 1) / 2 * width - x, (1 - at.y) / 2 * height - y)
    if (away < distance) {
      index = i
      distance = away
    }
  })
  return { index, distance }
}

export type ScreenDirection = 'left' | 'right' | 'up' | 'down'

/**
 * Which way along the studs an arrow button means from where the camera is: the row of studs that runs most sideways
 * on screen answers left and right, and the other row answers up and down.
 */
export function studStep(camera: THREE.Camera, at: THREE.Vector3, direction: ScreenDirection): [number, number] {
  const origin = at.clone().project(camera)
  const along = (dx: number, dz: number) => {
    const end = new THREE.Vector3(at.x + dx * STUD_M, at.y, at.z + dz * STUD_M).project(camera)
    return { x: end.x - origin.x, y: end.y - origin.y }
  }
  const x = along(1, 0)
  const z = along(0, 1)
  const xIsSideways = Math.abs(x.x) >= Math.abs(z.x)
  const sideways = xIsSideways ? x : z
  const other = xIsSideways ? z : x
  if (direction === 'left' || direction === 'right') {
    const sign = Math.sign(sideways.x || 1) * (direction === 'right' ? 1 : -1)
    return xIsSideways ? [sign, 0] : [0, sign]
  }
  const sign = Math.sign(other.y || 1) * (direction === 'up' ? 1 : -1)
  return xIsSideways ? [0, sign] : [sign, 0]
}
