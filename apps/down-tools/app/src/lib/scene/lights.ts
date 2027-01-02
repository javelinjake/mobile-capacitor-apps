import type { SiteId } from '@ld/down-tools-core'
import type { Mood } from './materials'
import * as THREE from 'three'
import { PALETTE } from './palette'

/** Daylight is gone this far down. */
const DARK_BY = 4.5

/** Sun and sky at the top; lanterns, and the lamp on his hat, further down. It is never too dark to see him. */
export class Lights {
  readonly group = new THREE.Group()
  private readonly sun = new THREE.DirectionalLight(PALETTE.sun, 3)
  private readonly sky = new THREE.HemisphereLight(PALETTE.skyLight, PALETTE.groundLight, 1.4)
  private readonly lamp = new THREE.PointLight(PALETTE.lampLight, 0, 5, 1.6)
  private readonly day = { sun: new THREE.Color(PALETTE.sun), sky: new THREE.Color(PALETTE.skyLight), ground: new THREE.Color(PALETTE.groundLight) }
  private readonly deep = { sun: new THREE.Color(PALETTE.lampLight), sky: new THREE.Color(PALETTE.lampAbove), ground: new THREE.Color(PALETTE.lampBelow) }

  constructor(private readonly scene: THREE.Scene, private readonly mood: Mood) {
    const { sun } = this
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    Object.assign(sun.shadow.camera, { left: -2.9, right: 2.9, top: 3, bottom: -2.4, near: 1, far: 14 })
    sun.shadow.bias = -0.0012
    sun.shadow.normalBias = 0.03
    sun.shadow.intensity = 0.85
    this.group.add(sun, sun.target, this.sky, this.lamp)
  }

  /** How much daylight there is at a depth, from 1 to 0. */
  static dayAt(floorY: number): number {
    return 1 - THREE.MathUtils.smoothstep(-floorY, 0.4, DARK_BY)
  }

  update(site: SiteId, floorY: number, head: THREE.Vector3, heat: number) {
    const day = Lights.dayAt(floorY)
    const { sun, sky, lamp } = this
    // Snapped to whole steps, or the edges of the shadows crawl as it comes down.
    const y = Math.round(floorY * 8) / 8
    sun.target.position.set(0.4, y, -1)
    sun.position.set(-2.2, y + 6.2, 4.4)
    sun.color.lerpColors(this.deep.sun, this.day.sun, day)
    sun.intensity = THREE.MathUtils.lerp(2.5, site === 'moon' ? 2.8 : 2.5, day)
    sky.color.lerpColors(this.deep.sky, this.day.sky, day)
    sky.groundColor.lerpColors(this.deep.ground, this.day.ground, day)
    sky.intensity = THREE.MathUtils.lerp(1.15, site === 'moon' ? 0.9 : 1.5, day) + heat * 0.3
    lamp.position.set(head.x, head.y + 0.1, head.z + 0.9)
    lamp.intensity = (1 - day) * 2.4
    this.scene.environmentIntensity = THREE.MathUtils.lerp(0.34, 0.5, day)
    this.mood.uGlow.value = THREE.MathUtils.lerp(2.1, 0.9, day)
    this.mood.uRim.value.copy(sky.color).multiplyScalar(THREE.MathUtils.lerp(0.55, 0.8, day))
  }

  dispose() {
    this.sun.shadow.map?.dispose()
  }
}
