import type { WebGLRenderer } from 'three'
import { GH, GW } from '@ld/mudfest-core'
import { AddEquation, CustomBlending, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, OrthographicCamera, PlaneGeometry, ReverseSubtractEquation, Scene, ShaderMaterial, WebGLRenderTarget } from 'three'
import { FULL_SCREEN, PIXELS } from './ground-bake'

const MOST = 320

const STAMP_VERTEX = /* glsl */ `
attribute vec4 aWhere;
attribute vec4 aSort;
varying vec2 vAt;
varying vec4 vSort;
void main() {
  vAt = position.xy * 2.0;
  vSort = aSort;
  float c = cos(aWhere.z);
  float s = sin(aWhere.z);
  vec2 local = position.xy * vec2(aSort.x, aSort.y);
  vec2 field = aWhere.xy + vec2(c * local.x - s * local.y, s * local.x + c * local.y);
  gl_Position = vec4(field.x / ${GW}.0 * 2.0 - 1.0, field.y / ${GH}.0 * 2.0 - 1.0, 0.0, 1.0);
}
`

const STAMP_FRAGMENT = /* glsl */ `
varying vec2 vAt;
varying vec4 vSort;
void main() {
  float edge = 1.0 - smoothstep(0.55, 1.0, length(vAt));
  float tread = 0.65 + 0.35 * sin(vAt.x * 16.0);
  gl_FragColor = vec4(edge * vSort.z * tread, edge * vSort.w, 0.0, 0.0);
}
`

/**
 * Footprints, tyre marks and the smooth stripes a blade or a belly leaves, pressed into a picture of the field that slowly
 * fills in again. Red is how deep a print is. Green is how smooth the ground has been left.
 */
export class Tracks {
  readonly target = new WebGLRenderTarget(GW * PIXELS, GH * PIXELS, { depthBuffer: false })
  private readonly where = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(DynamicDrawUsage)
  private readonly sort = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(DynamicDrawUsage)
  private readonly stamps: InstancedBufferGeometry
  private readonly scene = new Scene()
  private readonly fading = new Scene()
  private readonly camera = new OrthographicCamera()
  private readonly fade: ShaderMaterial
  private readonly stamp: ShaderMaterial
  private count = 0
  private faded = 0
  private blank = true

  constructor() {
    this.stamps = new InstancedBufferGeometry()
    const quad = new PlaneGeometry(1, 1)
    this.stamps.index = quad.index
    this.stamps.setAttribute('position', quad.getAttribute('position'))
    this.stamps.setAttribute('aWhere', this.where)
    this.stamps.setAttribute('aSort', this.sort)
    this.stamp = new ShaderMaterial({ vertexShader: STAMP_VERTEX, fragmentShader: STAMP_FRAGMENT, transparent: true, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, depthTest: false, depthWrite: false })
    const mesh = new Mesh(this.stamps, this.stamp)
    mesh.frustumCulled = false
    this.scene.add(mesh)
    this.fade = new ShaderMaterial({
      vertexShader: FULL_SCREEN,
      fragmentShader: 'uniform vec4 uTake; void main() { gl_FragColor = uTake; }',
      uniforms: { uTake: { value: [1.01 / 255, 1.01 / 255, 0, 0] } },
      transparent: true,
      blending: CustomBlending,
      blendEquation: ReverseSubtractEquation,
      blendSrc: OneFactor,
      blendDst: OneFactor,
      depthTest: false,
      depthWrite: false,
    })
    this.fading.add(new Mesh(new PlaneGeometry(2, 2), this.fade))
  }

  /** Presses a shape into the ground: `long` by `wide` squares, turned by `angle`. */
  press(x: number, y: number, angle: number, long: number, wide: number, deep: number, smooth = 0) {
    if (this.count >= MOST)
      return
    this.where.setXYZW(this.count, x, y, angle, 0)
    this.sort.setXYZW(this.count, long, wide, deep, smooth)
    this.count++
  }

  clear() {
    this.blank = true
    this.count = 0
  }

  update(renderer: WebGLRenderer, now: number) {
    const fades = now - this.faded > 0.35
    if (this.count === 0 && !fades && !this.blank)
      return
    const before = renderer.getRenderTarget()
    const clears = renderer.autoClear
    renderer.autoClear = false
    renderer.setRenderTarget(this.target)
    if (this.blank)
      renderer.clear()
    this.blank = false
    if (fades) {
      this.faded = now
      renderer.render(this.fading, this.camera)
    }
    if (this.count > 0) {
      this.stamps.instanceCount = this.count
      this.where.needsUpdate = true
      this.sort.needsUpdate = true
      renderer.render(this.scene, this.camera)
      this.count = 0
    }
    renderer.setRenderTarget(before)
    renderer.autoClear = clears
  }

  dispose() {
    this.target.dispose()
    this.stamps.dispose()
    this.stamp.dispose()
    this.fade.dispose()
  }
}
