import type { Scene } from 'three'
import type { Shared } from './shared'
import { Color, DirectionalLight, Fog, HemisphereLight, MathUtils, Vector3 } from 'three'
import { DAYLIGHT, RAINLIGHT } from './palette'

/** The light, from two in the afternoon until eleven at night, with whatever the weather is doing to it. */
export class Sky {
  readonly sun = new DirectionalLight()
  private readonly shade = new HemisphereLight()
  readonly fog = new Fog(0, 50, 160)
  private readonly a = new Color()
  private readonly b = new Color()
  private shadowAt = new Vector3()

  constructor(scene: Scene, private readonly shared: Shared) {
    scene.add(this.sun, this.sun.target, this.shade)
    scene.fog = this.fog
    scene.background = shared.uSkyLow.value
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(1024, 1024)
    const { camera } = this.sun.shadow
    Object.assign(camera, { left: -13, right: 13, top: 14, bottom: -14, near: 1, far: 70 })
    this.sun.shadow.bias = -0.0006
    this.sun.shadow.normalBias = 0.03
    this.sun.target.position.set(7.5, 0, 9)
  }

  /** Returns whether the shadows have moved enough to be worth drawing again. */
  update(t: number, rain: number, far: number): boolean {
    // Clear as far as the hedge whatever the camera is doing, and hazy after that, sooner in the rain.
    this.fog.near = far + 12 - rain * 4
    this.fog.far = far + 105 - rain * 45
    let i = 0
    while (i < DAYLIGHT.length - 2 && t > DAYLIGHT[i + 1]!.t)
      i++
    const from = DAYLIGHT[i]!
    const to = DAYLIGHT[i + 1]!
    const mix = MathUtils.smoothstep(t, from.t, to.t)
    const blend = (key: 'top' | 'low' | 'sun' | 'shade' | 'floor') => this.a.set(from[key]).lerp(this.b.set(to[key]), mix)
    const number = (key: 'power' | 'ambient' | 'height' | 'turn') => MathUtils.lerp(from[key], to[key], mix)
    const night = MathUtils.smoothstep(t, 112, 156)
    const grey = rain * (1 - night * 0.72)

    this.shared.uNight.value = night
    this.shared.uSkyTop.value.copy(blend('top')).lerp(this.b.set(RAINLIGHT.top), grey * 0.85).multiplyScalar(1 - rain * 0.16)
    this.shared.uSkyLow.value.copy(blend('low')).lerp(this.b.set(RAINLIGHT.low), grey * 0.8).multiplyScalar(1 - rain * 0.12)
    this.fog.color.copy(this.shared.uSkyLow.value)
    this.sun.color.copy(blend('sun')).lerp(this.b.set(RAINLIGHT.sun), grey)
    this.sun.intensity = number('power') * (1 - rain * 0.42)
    this.shade.color.copy(blend('shade'))
    this.shade.groundColor.copy(blend('floor'))
    this.shade.intensity = number('ambient') * (1.1 + rain * 0.42)

    const up = MathUtils.degToRad(number('height'))
    const round = MathUtils.degToRad(number('turn'))
    const sun = this.shared.uSun.value.set(Math.cos(up) * Math.sin(round), Math.sin(up), Math.cos(up) * Math.cos(round) * 0.55).normalize()
    this.sun.position.copy(this.sun.target.position).addScaledVector(sun, 34)
    if (sun.angleTo(this.shadowAt) < 0.02)
      return false
    this.shadowAt.copy(sun)
    return true
  }
}
