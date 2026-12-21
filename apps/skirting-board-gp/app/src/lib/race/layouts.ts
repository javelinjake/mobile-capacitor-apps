import type { LayoutId, Route, TrackDimensions } from '@ld/skirting-board-gp-core'
import { buildRoute, LAYOUTS, offsetPoint, pointAt } from '@ld/skirting-board-gp-core'
import * as THREE from 'three'
import { PALETTE } from './palette'
import { drawTrack } from './track-mesh'

export interface LayoutParts {
  id: LayoutId
  route: Route
  mesh: THREE.Group
  /** Points round the outside of the track, low and high, that the camera keeps on screen. */
  outline: THREE.Vector3[]
  /** The route's centreline as a blueprint line, drawn in when the circuit is revealed. */
  trace: THREE.Line
}

function outlineOf(route: Route, track: TrackDimensions): THREE.Vector3[] {
  const reach = track.halfWidth + track.rail.width + 0.04
  const points: THREE.Vector3[] = []
  for (let s = 0; s < route.length; s += 0.08) {
    const point = pointAt(route, s)
    for (const side of [-reach, reach]) {
      const edge = offsetPoint(point, side)
      points.push(new THREE.Vector3(edge.x, 0, edge.z), new THREE.Vector3(edge.x, point.y + 0.12, edge.z))
    }
  }
  // The gantry.
  const start = pointAt(route, 0)
  points.push(new THREE.Vector3(start.x, 0.34, start.z))
  return points
}

function traceOf(route: Route): THREE.Line {
  const points: number[] = []
  for (let s = 0; s <= route.length; s += 0.02) {
    const point = pointAt(route, s)
    points.push(point.x, point.y + 0.02, point.z)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: PALETTE.rail, depthTest: false }))
  line.renderOrder = 10
  line.visible = false
  // Its drawn length changes every frame; the bounds worked out once would cull it.
  line.frustumCulled = false
  return line
}

/** Builds a circuit's track, outline and reveal line, hidden. Built once each. */
export function buildLayout(id: LayoutId, track: TrackDimensions): LayoutParts {
  const route = buildRoute(LAYOUTS[id])
  const mesh = drawTrack(route, track)
  mesh.visible = false
  return { id, route, mesh, outline: outlineOf(route, track), trace: traceOf(route) }
}

/** Shows the first `fraction` of a reveal line; 0 hides it. */
export function drawTrace(trace: THREE.Line, fraction: number) {
  const count = trace.geometry.attributes.position!.count
  trace.geometry.setDrawRange(0, Math.round(count * Math.min(1, Math.max(0, fraction))))
  trace.visible = fraction > 0
}
