import type { SurfaceId } from '@ld/brick-car-core'
import * as THREE from 'three'

const MAX = 180

const COLOURS: Partial<Record<SurfaceId, string>> = {
  mud: '#6b4a2b',
  grass: '#9cc46a',
  plank: '#d9b98a',
  tile: '#ffffff',
  plastic: '#ffffff',
  wood: '#e6d3b8',
  concrete: '#cfcbc2',
  tarmac: '#c9ccd2',
}

const vertex = `
attribute float size;
attribute float alpha;
attribute vec3 tint;
varying float vAlpha;
varying vec3 vTint;
void main() {
  vAlpha = alpha;
  vTint = tint;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = size * (300.0 / -mv.z);
  gl_Position = projectionMatrix * mv;
}`

const fragment = `
varying float vAlpha;
varying vec3 vTint;
void main() {
  float d = length(gl_PointCoord - vec2(0.5));
  if (d > 0.5) discard;
  gl_FragColor = vec4(vTint, vAlpha * (1.0 - d * 2.0));
}`

/**
 * Dust, mud and tyre smoke: a small fixed pool of soft dots thrown up by the wheels. It only has to read as "dirt flew",
 * so it is cheap, never allocates while playing, and can be switched off for reduced effects.
 */
export class Dust {
  readonly points: THREE.Points
  private readonly positions = new Float32Array(MAX * 3)
  private readonly velocities = new Float32Array(MAX * 3)
  private readonly sizes = new Float32Array(MAX)
  private readonly alphas = new Float32Array(MAX)
  private readonly tints = new Float32Array(MAX * 3)
  private readonly age = new Float32Array(MAX).fill(99)
  private readonly life = new Float32Array(MAX).fill(1)
  private next = 0
  private carry = 0
  enabled = true
  private readonly colour = new THREE.Color()

  constructor() {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3))
    geometry.setAttribute('size', new THREE.BufferAttribute(this.sizes, 1))
    geometry.setAttribute('alpha', new THREE.BufferAttribute(this.alphas, 1))
    geometry.setAttribute('tint', new THREE.BufferAttribute(this.tints, 3))
    this.points = new THREE.Points(geometry, new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false }))
    this.points.frustumCulled = false
  }

  /** Throw some up from a wheel. `rate` is particles a second. */
  emit(position: readonly number[], carVelocity: readonly number[], surface: SurfaceId | null, rate: number, dt: number) {
    if (!this.enabled || !surface)
      return
    const colour = COLOURS[surface]
    if (!colour)
      return
    this.carry += rate * dt
    while (this.carry >= 1) {
      this.carry -= 1
      const i = this.next
      this.next = (this.next + 1) % MAX
      this.positions.set([position[0]!, position[1]! - 0.05, position[2]!], i * 3)
      this.velocities.set([
        -carVelocity[0]! * 0.15 + (Math.random() - 0.5) * 0.5,
        0.3 + Math.random() * 0.5,
        -carVelocity[2]! * 0.15 + (Math.random() - 0.5) * 0.5,
      ], i * 3)
      this.colour.set(colour)
      this.tints.set([this.colour.r, this.colour.g, this.colour.b], i * 3)
      this.sizes[i] = 0.05 + Math.random() * 0.05
      this.life[i] = 0.45 + Math.random() * 0.4
      this.age[i] = 0
    }
  }

  update(dt: number) {
    for (let i = 0; i < MAX; i++) {
      this.age[i]! += dt
      const t = this.age[i]! / this.life[i]!
      if (t >= 1) {
        this.alphas[i] = 0
        continue
      }
      this.velocities[i * 3 + 1]! -= 1.2 * dt
      for (let axis = 0; axis < 3; axis++)
        this.positions[i * 3 + axis]! += this.velocities[i * 3 + axis]! * dt
      this.alphas[i] = (1 - t) * 0.7
      this.sizes[i]! += dt * 0.05
    }
    this.points.geometry.getAttribute('position').needsUpdate = true
    this.points.geometry.getAttribute('alpha').needsUpdate = true
    this.points.geometry.getAttribute('size').needsUpdate = true
    this.points.geometry.getAttribute('tint').needsUpdate = true
  }

  dispose() {
    this.points.geometry.dispose();
    (this.points.material as THREE.Material).dispose()
  }
}
