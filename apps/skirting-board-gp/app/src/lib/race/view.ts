import type * as THREE from 'three'

/** The view of a circuit: its middle in view space, and how many world units one CSS pixel covers. */
export interface Fit {
  midX: number
  midY: number
  unitsPerPx: number
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const clamp01 = (value: number) => Math.min(1, Math.max(0, value))
const ease = (t: number) => t * t * (3 - 2 * t)

/** What the reveal of a new circuit shows at fraction `t` of its time. */
export interface RevealMix {
  /** How much of the new route's blueprint line is drawn. */
  trace: number
  /** Whether the new track has been laid over the line yet. */
  laid: boolean
  /** Camera blend from the old circuit to the new, eased. */
  blend: number
}

/**
 * The old track is lifted, the new route draws itself as one line, and the track is laid on it. Parts are shown or
 * hidden, never faded: changing a material while racing makes the phone rebuild its shaders at the worst moment.
 */
export function revealMix(t: number): RevealMix {
  const at = clamp01(t)
  return { trace: clamp01(at / 0.75), laid: at >= 0.8, blend: ease(clamp01(at / 0.75)) }
}

export function blendFit(from: Fit, to: Fit, t: number): Fit {
  return { midX: lerp(from.midX, to.midX, t), midY: lerp(from.midY, to.midY, t), unitsPerPx: lerp(from.unitsPerPx, to.unitsPerPx, t) }
}

/** Points an orthographic camera at `fit`, with the circuit's middle on the pixel row `anchorY`. */
export function frame(camera: THREE.OrthographicCamera, fit: Fit, size: { width: number, height: number }, anchorY: number) {
  camera.left = fit.midX - (size.width / 2) * fit.unitsPerPx
  camera.right = fit.midX + (size.width / 2) * fit.unitsPerPx
  camera.top = fit.midY + anchorY * fit.unitsPerPx
  camera.bottom = fit.midY - (size.height - anchorY) * fit.unitsPerPx
  camera.updateProjectionMatrix()
}

/** How high above the road a car is `ms` after it was bought: dropped on from above, with one small bounce. */
export function dropHeight(ms: number): number {
  const t = ms / 420
  if (t >= 1)
    return 0
  if (t < 0.6)
    return 0.6 * (1 - (t / 0.6) ** 2)
  const bounce = (t - 0.6) / 0.4
  return 0.09 * 4 * bounce * (1 - bounce)
}
