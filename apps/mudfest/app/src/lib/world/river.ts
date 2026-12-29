import type { FieldIndex } from '@ld/mudfest-core'
import type { Materials } from './shapes'
import type { Shared } from './shared'
import { FIELDS } from '@ld/mudfest-core'
import { Color, Group, Mesh, PlaneGeometry, ShaderMaterial } from 'three'
import { PALETTE } from './palette'
import { Model } from './shapes'
import { share, STAGE_LIGHT } from './shared'

/** The river across the meadow, with a plank bridge at each place there is a way over. Null in a field without one. */
export function createRiver(field: FieldIndex, shared: Shared, materials: Materials): Group | null {
  const { river, bridges } = FIELDS[field]
  if (river === null)
    return null
  const group = new Group()
  const water = new PlaneGeometry(120, 1.06).rotateX(-Math.PI / 2)
  const material = new ShaderMaterial({
    uniforms: {},
    vertexShader: 'varying vec3 vField; void main() { vField = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      varying vec3 vField;
      uniform sampler2D uNoise;
      uniform float uTime;
      uniform vec3 uSkyTop;
      uniform vec3 uSkyLow;
      uniform vec3 uWater;
      ${STAGE_LIGHT}
      void main() {
        vec2 at = vField.xz * vec2(0.32, 0.7) - vec2(uTime * 0.09, 0.0);
        vec2 wave = vec2(texture2D(uNoise, at).g, texture2D(uNoise, at * 1.7 + vec2(uTime * -0.05, 0.4)).b) - 0.5;
        vec3 facing = normalize(vec3(wave.x * 0.5, 1.0, wave.y * 0.5));
        vec3 toEye = normalize(cameraPosition - vField);
        float graze = pow(1.0 - max(0.0, dot(facing, toEye)), 2.5);
        vec3 sky = mix(uSkyLow, uSkyTop, clamp(reflect(-toEye, facing).y, 0.0, 1.0));
        float foam = smoothstep(0.17, 0.24, wave.x) * 0.5;
        float light = dot(uSkyLow, vec3(0.33));
        gl_FragColor = vec4(mix(uWater * (0.35 + light), sky, 0.25 + graze * 0.6) + foam * light + stageWash(vField, facing) * 0.4, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  share(material, shared, { uWater: { value: new Color(PALETTE.water) } })
  const mesh = new Mesh(water, material)
  mesh.position.set(7.5, 0.012, river + 0.5)
  group.add(mesh)

  const model = new Model()
  for (const x of bridges) {
    for (let i = 0; i < 6; i++)
      model.box(0.98, 0.07, 0.19, x + 0.5, 0.05, river - 0.02 + i * 0.208, i % 2 ? PALETTE.wood : 0xB07C44, { round: 0.015 })
  }
  for (const x of [bridges[0]!, bridges[1]! + 1, bridges[2]!, bridges[3]! + 1]) {
    model.box(0.07, 0.42, 0.07, x, 0.05, river + 0.05, PALETTE.woodDark)
    model.box(0.07, 0.42, 0.07, x, 0.05, river + 0.95, PALETTE.woodDark)
    model.box(0.06, 0.06, 1.1, x, 0.42, river + 0.5, PALETTE.white)
  }
  // Reeds and stones along the banks.
  for (let i = 0; i < 40; i++) {
    const x = (i * 0.731 * 5.3) % 15
    const bank = i % 2 ? river - 0.04 : river + 1.04
    if (bridges.some(bridge => Math.abs(bridge + 0.5 - x) < 0.75))
      continue
    if (i % 3)
      model.cone(0.03, 0.34, x, 0, bank, PALETTE.hedgeLight, { sides: 4 })
    else
      model.ball(0.1, x, 0.02, bank, PALETTE.stone, { fine: false, sy: 0.6 })
  }
  group.add(...model.build(materials).children.slice())
  return group
}
