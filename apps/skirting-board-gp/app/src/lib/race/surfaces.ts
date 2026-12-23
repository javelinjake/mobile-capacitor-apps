import type { Patch, Route, TrackDimensions } from '@ld/skirting-board-gp-core'
import { offsetPoint, pointAt } from '@ld/skirting-board-gp-core'
import * as THREE from 'three'
import { PALETTE } from './palette'
import { Sketch } from './sketch'

const STEP = 0.02
/** Above the road and its dashes, below the start line's squares. */
const LIFT = 0.0055

/** Draws what is on the road: each stretch in its own colour with its own marks, and cones where there is a slalom. */
export function drawPatches(route: Route, track: TrackDimensions, patches: readonly Patch[]): THREE.Group {
  const sketch = new Sketch()
  const edge = track.halfWidth * 0.96
  const at = (s: number, across: number, up = 0): [number, number, number] => {
    const point = pointAt(route, s)
    const place = offsetPoint(point, across)
    return [place.x, point.y + LIFT + up, place.z]
  }
  const quad = (s0: number, s1: number, a0: number, a1: number, up: number): number[] => {
    const [p0, p1, q0, q1] = [at(s0, a0, up), at(s0, a1, up), at(s1, a0, up), at(s1, a1, up)]
    return [...p0, ...q1, ...q0, ...p0, ...p1, ...q1]
  }
  const fill = (positions: number[], colour: string) => {
    if (positions.length === 0)
      return
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geometry.computeVertexNormals()
    sketch.add(geometry, colour, false)
  }

  for (const { surface, from, to } of patches) {
    const [start, end] = [from * route.length, to * route.length]
    if (surface === 'cones') {
      let left = true
      for (let s = start; s < end; s += 0.17) {
        const [x, y, z] = at(s, (left ? -1 : 1) * (track.halfWidth - 0.017))
        const cone = new THREE.CylinderGeometry(0.003, 0.014, 0.05, 8)
        cone.translate(x, y + 0.025, z)
        sketch.add(cone, PALETTE.cone, false)
        left = !left
      }
      continue
    }
    const road: number[] = []
    for (let s = start; s < end; s += STEP)
      road.push(...quad(s, Math.min(end, s + STEP), -edge, edge, 0))
    fill(road, PALETTE.surfaces[surface])
    const marks: number[] = []
    let index = 0
    if (surface === 'sun') {
      // Light through the bars: broad stripes across the road.
      for (let s = start + 0.06; s < end - 0.1; s += 0.22)
        marks.push(...quad(s, s + 0.11, -edge, edge, 0.0005))
    }
    else if (surface === 'rug') {
      for (const across of [-0.13, -0.045, 0.045, 0.13]) {
        for (let s = start + 0.02; s < end - 0.03; s += 0.07)
          marks.push(...quad(s, s + 0.035, across - 0.006, across + 0.006, 0.0005))
      }
    }
    else {
      // Ripples, stones and dust: short dashes scattered by arithmetic, the same every time.
      for (let s = start + 0.03; s < end - 0.05; s += 0.045, index++) {
        const across = ((index * 47) % 29) / 29 * 0.28 - 0.14
        const length = surface === 'gravel' ? 0.014 : 0.03 + (index % 3) * 0.012
        const wide = surface === 'gravel' ? 0.007 : 0.003
        marks.push(...quad(s, s + length, across - wide, across + wide, 0.0005))
      }
    }
    fill(marks, PALETTE.marks[surface])
  }
  return sketch.build(
    new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
    new THREE.LineBasicMaterial({ color: PALETTE.edge }),
  )
}
