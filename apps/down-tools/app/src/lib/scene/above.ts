import type { SiteId } from '@ld/down-tools-core'
import type { Models } from './models'
import * as THREE from 'three'
import { PALETTE } from './palette'

/** Above this far down, what is on top can still be seen. */
const SEEN_TO = -11

/** What is at the top: two back gardens, or a bit of the Moon with home hanging over it. And the sky. */
export class Above {
  readonly group = new THREE.Group()
  private readonly garden = new THREE.Group()
  private readonly moon = new THREE.Group()
  private readonly home: THREE.Mesh
  private readonly sky: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
  private readonly stars: THREE.Points

  constructor(models: Models, material: THREE.Material) {
    const part = (name: string) => {
      const mesh = new THREE.Mesh(models.get('above', name), material)
      mesh.receiveShadow = true
      return mesh
    }
    this.garden.add(part('garden'), part('houses'))
    this.home = part('far_away')
    this.home.scale.setScalar(1.5)
    this.home.position.set(1.9, 3.5, -9)
    this.moon.add(part('moon'), this.home)
    this.sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { uHigh: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uFrom: { value: 0.3 } },
      vertexShader: 'varying vec2 vAt; void main() { vAt = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }',
      fragmentShader: `varying vec2 vAt; uniform vec3 uHigh; uniform vec3 uLow; uniform float uFrom;
        void main() { gl_FragColor = vec4(mix(uLow, uHigh, smoothstep(uFrom, 1.0, vAt.y)), 1.0);
        #include <colorspace_fragment>
        }`,
    }))
    this.sky.frustumCulled = false
    this.sky.renderOrder = -10
    const dots: number[] = []
    for (let n = 0; n < 160; n++) {
      // Spread by the golden angle: even, but never in rows.
      dots.push((((n * 0.618034) % 1) - 0.5) * 26 + 1, 1 + ((n * 0.754878) % 1) * 11, -13)
    }
    const sprinkle = new THREE.BufferGeometry()
    sprinkle.setAttribute('position', new THREE.Float32BufferAttribute(dots, 3))
    this.stars = new THREE.Points(sprinkle, new THREE.PointsMaterial({ color: PALETTE.skyLight, size: 2, sizeAttenuation: false }))
    this.moon.add(this.stars)
    this.group.add(this.garden, this.moon, this.sky, part('winch'))
  }

  /** `under` is the other side: what shows below the last course. */
  show(site: SiteId, eyeY: number, under: boolean, seconds: number) {
    const near = eyeY > SEEN_TO
    this.group.visible = true
    for (const child of this.group.children)
      child.visible = child === this.sky || near
    this.garden.visible = near && site === 'garden'
    this.moon.visible = near && site === 'moon'
    this.home.rotation.y += seconds * 0.06
    const { uHigh, uLow, uFrom } = this.sky.material.uniforms as Record<'uHigh' | 'uLow' | 'uFrom', THREE.IUniform>
    const { high, low } = under ? (site === 'garden' ? PALETTE.sea : PALETTE.space) : PALETTE[site]
    uHigh.value.set(high)
    uLow.value.set(low)
    uFrom.value = under ? 0 : 0.45
  }

  dispose() {
    this.sky.geometry.dispose()
    this.sky.material.dispose()
    this.stars.geometry.dispose();
    (this.stars.material as THREE.Material).dispose()
  }
}
