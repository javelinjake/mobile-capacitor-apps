import type { House, LayoutId, Route, TrackDimensions } from '@ld/skirting-board-gp-core'
import type { PitLane } from './field'
import { buildRoute, floorsFor, LAYOUTS, offsetPoint, pointAt } from '@ld/skirting-board-gp-core'
import * as THREE from 'three'
import { pitLaneFor } from './field'
import { PALETTE } from './palette'
import { fader } from './sketch'
import { drawTrack } from './track-mesh'

/** Where the sign for rooms not yet built hangs: on the hallway's back wall. */
export const SIGN_SPOT = new THREE.Vector3(-0.68, 0.42, 0.02)

export interface LayoutParts {
  id: LayoutId
  route: Route
  mesh: THREE.Group
  pit: PitLane
  /** Points round the outside of the track, low and high, that the room view keeps on screen. */
  outline: THREE.Vector3[]
  fade: (alpha: number) => void
  /** The route's centreline as a blueprint line, drawn in progressively when the layout is revealed. */
  trace: THREE.Line
}

function outlineOf(id: LayoutId, route: Route, track: TrackDimensions, pit: PitLane): THREE.Vector3[] {
  const reach = track.halfWidth + track.rail.width + 0.04
  const points: THREE.Vector3[] = []
  for (let s = 0; s < route.length; s += 0.08) {
    const point = pointAt(route, s)
    for (const side of [-reach, reach]) {
      const edge = offsetPoint(point, side)
      points.push(new THREE.Vector3(edge.x, 0, edge.z), new THREE.Vector3(edge.x, point.y + 0.12, edge.z))
    }
  }
  // The gantry, and the cars queued in the pit lane.
  const start = pointAt(route, 0)
  points.push(new THREE.Vector3(start.x, 0.34, start.z))
  for (let queued = 1; queued <= 4; queued++) {
    const spot = offsetPoint(pointAt(route, -queued * pit.spacing), pit.offset)
    points.push(new THREE.Vector3(spot.x, 0, spot.z))
  }
  if (id === 'hallway')
    points.push(SIGN_SPOT.clone().setY(SIGN_SPOT.y + 0.12))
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
  const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: PALETTE.edge, transparent: true, depthTest: false }))
  line.renderOrder = 10
  line.visible = false
  return line
}

/** Builds a layout's track, pit lane and framing points. Built once per layout, the first time it is shown. */
export function buildLayout(id: LayoutId, house: House, track: TrackDimensions): LayoutParts {
  const route = buildRoute(LAYOUTS[id])
  const mesh = drawTrack(route, track)
  const pit = pitLaneFor(route, floorsFor(id, house), track)
  return { id, route, mesh, pit, outline: outlineOf(id, route, track, pit), fade: fader(mesh), trace: traceOf(route) }
}

/** Shows the first `fraction` of a trace line, and fades it once complete. */
export function drawTrace(trace: THREE.Line, fraction: number, opacity: number) {
  const count = trace.geometry.attributes.position!.count
  trace.geometry.setDrawRange(0, Math.max(0, Math.round(count * Math.min(1, fraction))))
  ;(trace.material as THREE.LineBasicMaterial).opacity = opacity
  trace.visible = fraction > 0 && opacity > 0
}

/** A sign on the hallway wall for rooms this build does not draw yet. */
export function signSprite(text: string): THREE.Sprite {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  const context = canvas.getContext('2d')!
  context.strokeStyle = PALETTE.edge
  context.lineWidth = 4
  context.setLineDash([14, 10])
  context.strokeRect(6, 6, 500, 116)
  context.fillStyle = PALETTE.edge
  context.font = '600 44px "IBM Plex Mono", ui-monospace, monospace'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText(text, 256, 66, 480)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true }))
  sprite.scale.set(0.8, 0.2, 1)
  sprite.position.copy(SIGN_SPOT)
  return sprite
}
