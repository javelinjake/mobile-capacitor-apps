import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Group, Mesh, ShaderMaterial } from 'three'
import { PALETTE } from './palette'

const MOST = 220
/** Where the line ends up tipping: a heap on the grass, over the hedge, or in the slide. */
export type RouteEnd = 'heap' | 'hedge' | 'slide'
const COLOURS: Record<RouteEnd, number> = { heap: PALETTE.yellow, hedge: PALETTE.white, slide: PALETTE.pink }

/** The line a thumb is drawing for the tractor: a stripe the width of the blade, with arrows running along it. */
export class Route {
  readonly group = new Group()
  private readonly geometry = new BufferGeometry()
  private readonly points = new Float32Array(MOST * 2 * 3)
  private readonly along = new Float32Array(MOST * 2 * 2)
  private readonly uniforms = { uColour: { value: new Color() }, uTime: { value: 0 }, uLong: { value: 1 }, uFade: { value: 1 } }
  private readonly material: ShaderMaterial

  constructor() {
    this.geometry.setAttribute('position', new BufferAttribute(this.points, 3).setUsage(DynamicDrawUsage))
    this.geometry.setAttribute('aAlong', new BufferAttribute(this.along, 2).setUsage(DynamicDrawUsage))
    const index: number[] = []
    for (let i = 0; i < MOST - 1; i++)
      index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
    this.geometry.setIndex(index)
    this.material = new ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: 'attribute vec2 aAlong; varying vec2 vAlong; void main() { vAlong = aAlong; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        varying vec2 vAlong;
        uniform vec3 uColour;
        uniform float uTime;
        uniform float uLong;
        uniform float uFade;
        void main() {
          float side = abs(vAlong.y);
          float arrow = fract(vAlong.x * 1.25 - uTime * 1.6 + side * 0.45);
          float chevron = smoothstep(0.02, 0.1, arrow) * (1.0 - smoothstep(0.4, 0.48, arrow)) * (1.0 - smoothstep(0.62, 0.7, side));
          float edge = smoothstep(0.84, 0.9, side) * (1.0 - smoothstep(0.98, 1.0, side));
          float ends = smoothstep(0.0, 0.35, vAlong.x) * smoothstep(0.0, 0.12, uLong - vAlong.x);
          gl_FragColor = vec4(uColour, (0.2 + chevron * 0.62 + edge * 0.8) * ends * uFade);
          #include <colorspace_fragment>
        }`,
      transparent: true,
      depthWrite: false,
    })
    const ribbon = new Mesh(this.geometry, this.material)
    ribbon.frustumCulled = false
    ribbon.renderOrder = 12
    this.group.add(ribbon)
    this.group.visible = false
  }

  /** Shows a line through these places, `wide` squares across, or nothing. */
  show(line: readonly (readonly [number, number])[], end: RouteEnd, wide: number, height: (x: number, y: number) => number, fade = 1) {
    this.group.visible = line.length > 1
    if (line.length < 2)
      return
    let far = 0
    const count = Math.min(MOST, line.length)
    for (let i = 0; i < count; i++) {
      const [x, y] = line[i]!
      const [ax, ay] = line[Math.max(0, i - 1)]!
      const [bx, by] = line[Math.min(count - 1, i + 1)]!
      const long = Math.hypot(bx - ax, by - ay) || 1
      const nx = -(by - ay) / long * wide / 2
      const ny = (bx - ax) / long * wide / 2
      if (i > 0)
        far += Math.hypot(x - line[i - 1]![0], y - line[i - 1]![1])
      const high = Math.max(0, height(x, y)) + 0.1
      this.points.set([x - nx, high, y - ny, x + nx, high, y + ny], i * 6)
      this.along.set([far, -1, far, 1], i * 4)
    }
    this.uniforms.uLong.value = far
    this.uniforms.uFade.value = fade
    this.uniforms.uColour.value.set(COLOURS[end])
    this.geometry.setDrawRange(0, (count - 1) * 6)
    this.geometry.getAttribute('position').needsUpdate = true
    this.geometry.getAttribute('aAlong').needsUpdate = true
  }

  update(now: number) {
    this.uniforms.uTime.value = now
  }

  dispose() {
    this.geometry.dispose()
    this.material.dispose()
  }
}
