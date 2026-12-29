import type { Shared } from './shared'
import { createRng } from '@ld/utils/random/rng'
import { BufferAttribute, BufferGeometry, Color, LineSegments, ShaderMaterial } from 'three'
import { PALETTE } from './palette'
import { share } from './shared'

const DROPS = 900

/** Rain: streaks that fall in a box round the field, all moved by the graphics chip. */
export class Rain {
  readonly lines: LineSegments
  private readonly material: ShaderMaterial
  private readonly amount = { value: 0 }

  constructor(shared: Shared) {
    const rng = createRng(31)
    const from = new Float32Array(DROPS * 2 * 3)
    const end = new Float32Array(DROPS * 2 * 2)
    for (let i = 0; i < DROPS; i++) {
      const [x, y, z, order] = [rng.next() * 26 - 5.5, rng.next() * 13, rng.next() * 27 - 5, rng.next()]
      for (let k = 0; k < 2; k++) {
        from.set([x, y, z], (i * 2 + k) * 3)
        end.set([k, order], (i * 2 + k) * 2)
      }
    }
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(from, 3))
    geometry.setAttribute('aEnd', new BufferAttribute(end, 2))
    this.material = new ShaderMaterial({
      uniforms: {},
      vertexShader: /* glsl */ `
        attribute vec2 aEnd;
        uniform float uTime;
        uniform float uAmount;
        varying float vFade;
        void main() {
          vec3 p = position;
          float fall = mod(p.y - uTime * (15.0 + aEnd.y * 5.0), 13.0);
          p.y = fall + aEnd.x * 0.62;
          p.x -= fall * 0.09 + aEnd.x * 0.056;
          vFade = (1.0 - aEnd.x) * step(aEnd.y, uAmount) * smoothstep(0.0, 0.6, fall);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColour;
        uniform vec3 uSkyLow;
        varying float vFade;
        void main() { gl_FragColor = vec4(mix(uColour, uSkyLow, 0.35), vFade * 0.42); }`,
      transparent: true,
      depthWrite: false,
    })
    share(this.material, shared, { uAmount: this.amount, uColour: { value: new Color(PALETTE.rain) } })
    this.lines = new LineSegments(geometry, this.material)
    this.lines.frustumCulled = false
    this.lines.renderOrder = 8
  }

  set(amount: number) {
    this.amount.value = amount
    this.lines.visible = amount > 0.01
  }

  dispose() {
    this.lines.geometry.dispose()
    this.material.dispose()
  }
}
